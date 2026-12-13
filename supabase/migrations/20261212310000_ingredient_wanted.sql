-- Lô 31: tin cần nguyên liệu.
--   Ngược với tin chia lẻ: thành viên cần một lượng nhỏ nguyên liệu thì đăng "cần", người ở cùng tỉnh có sẵn trong tủ
--   được báo và trả lời. Tủ nguyên liệu vẫn riêng tư: người đăng chỉ biết đã báo cho bao nhiêu người, không biết là ai.
--   * member_areas.wanted_alerts: nhận báo khi có người cùng tỉnh cần nguyên liệu mình có (mặc định bật, tắt được).
--   * ingredient_wanted: nguyên liệu, số gam, giá tối đa (tuỳ chọn), tỉnh, ghi chú; tự hết hạn sau 30 ngày.
--     Khi đăng, báo tối đa 30 thành viên cùng tỉnh có nguyên liệu đó trong tủ (còn hạn, đủ lượng hoặc chưa ghi lượng).
--     Tối đa 5 tin mỗi người mỗi ngày.
--   * wanted_replies: người có nguyên liệu trả lời (lời nhắn, cách liên hệ chỉ người đăng thấy, có thể gắn tin chia lẻ
--     của chính mình). Người đăng chọn một trả lời thì tin chuyển "đã tìm được" và báo người được chọn.

alter table public.member_areas add column wanted_alerts boolean not null default true;
grant insert (wanted_alerts), update (wanted_alerts) on public.member_areas to authenticated;

create table public.ingredient_wanted (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  amount_g       numeric(9,2) not null check (amount_g > 0 and amount_g <= 10000),
  max_price_vnd  int check (max_price_vnd is null or (max_price_vnd >= 0 and max_price_vnd <= 10000000)),
  province       text not null references public.vn_provinces (code),
  area           text check (area is null or char_length(area) <= 80),
  note           text check (note is null or char_length(note) <= 500),
  status         text not null default 'open' check (status in ('open', 'found', 'closed', 'hidden')),
  hidden_reason  text check (hidden_reason is null or char_length(hidden_reason) <= 300),
  alerted        int not null default 0,
  expires_on     date not null default (current_date + 30),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index ingredient_wanted_open_idx on public.ingredient_wanted (province, ingredient_id) where status = 'open';
create index ingredient_wanted_user_idx on public.ingredient_wanted (user_id, created_at desc);

create or replace function public.ingredient_wanted_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.note := nullif(btrim(new.note), '');
  new.area := nullif(btrim(new.area), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'open';
    new.hidden_reason := null;
    new.alerted := 0;
    new.expires_on := current_date + 30;
    if not exists (select 1 from public.ingredients where id = new.ingredient_id and status = 'approved') then
      raise exception 'Chỉ đăng tin cần cho nguyên liệu đã được duyệt';
    end if;
    if not public.is_staff() and (select count(*) from public.ingredient_wanted
        where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
      raise exception 'Bạn đã đăng 5 tin cần trong 24 giờ, hãy thử lại sau';
    end if;
  else
    new.user_id := old.user_id;
    new.ingredient_id := old.ingredient_id;
    if pg_trigger_depth() <= 1 then
      new.alerted := old.alerted;   -- chỉ trigger báo tin được ghi số người đã báo
    end if;
    new.expires_on := old.expires_on;
    if not public.is_staff() or auth.uid() = old.user_id then
      -- Chủ tin không tự gỡ trạng thái ẩn
      if old.status = 'hidden' or new.status = 'hidden' then
        new.status := old.status;
      end if;
      new.hidden_reason := old.hidden_reason;
    elsif new.status = 'hidden' and old.status <> 'hidden' then
      if coalesce(btrim(new.hidden_reason), '') = '' then
        raise exception 'Cần ghi lý do khi ẩn tin';
      end if;
      perform public.notify(old.user_id, 'moderation', 'Tin cần nguyên liệu của bạn đã bị ẩn', new.hidden_reason, '/sharing/wanted/' || old.id);
    end if;
  end if;
  return new;
end $fn$;
create trigger ingredient_wanted_guard before insert or update on public.ingredient_wanted
  for each row execute function public.ingredient_wanted_guard();

-- Báo thành viên cùng tỉnh có nguyên liệu trong tủ (không lộ cho người đăng)
create or replace function public.ingredient_wanted_alert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r record;
  n int := 0;
  ing text;
  prov text;
begin
  select name_vi into ing from public.ingredients where id = new.ingredient_id;
  select name_vi into prov from public.vn_provinces where code = new.province;
  for r in
    select p.user_id
    from public.my_pantry p
    join public.member_areas a on a.user_id = p.user_id and a.province = new.province and a.wanted_alerts
    where p.ingredient_id = new.ingredient_id
      and p.user_id <> new.user_id
      and (p.amount_g is null or p.amount_g >= least(new.amount_g, 10))
      and (p.expires_on is null or p.expires_on >= current_date)
    order by p.amount_g desc nulls last, p.updated_at desc
    limit 30
  loop
    perform public.notify(r.user_id, 'sharing',
      format('Có người ở %s cần %s g %s', prov, trim(to_char(new.amount_g, 'FM999990.##')), ing),
      'Tủ nguyên liệu của bạn có nguyên liệu này. Trả lời nếu bạn muốn chia lẻ hoặc tặng.',
      '/sharing/wanted/' || new.id);
    n := n + 1;
  end loop;
  update public.ingredient_wanted set alerted = n where id = new.id;
  return null;
end $fn$;
create trigger ingredient_wanted_alert after insert on public.ingredient_wanted
  for each row execute function public.ingredient_wanted_alert();

alter table public.ingredient_wanted enable row level security;
create policy ingredient_wanted_read on public.ingredient_wanted for select
  using (status in ('open', 'found') or user_id = auth.uid() or public.is_staff());
create policy ingredient_wanted_insert on public.ingredient_wanted for insert to authenticated with check (user_id = auth.uid());
create policy ingredient_wanted_update on public.ingredient_wanted for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy ingredient_wanted_delete on public.ingredient_wanted for delete to authenticated using (user_id = auth.uid() or public.is_staff());
revoke all on public.ingredient_wanted from anon, authenticated;
grant select on public.ingredient_wanted to anon, authenticated;
grant insert (ingredient_id, amount_g, max_price_vnd, province, area, note) on public.ingredient_wanted to authenticated;
grant update (amount_g, max_price_vnd, area, note, status, hidden_reason) on public.ingredient_wanted to authenticated;
grant delete on public.ingredient_wanted to authenticated;

-- Trả lời
create table public.wanted_replies (
  id          bigint generated always as identity primary key,
  wanted_id   bigint not null references public.ingredient_wanted (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message     text not null check (char_length(message) between 1 and 500),
  contact     text check (contact is null or char_length(contact) <= 120),
  offer_id    bigint references public.ingredient_offers (id) on delete set null,
  status      text not null default 'pending' check (status in ('pending', 'chosen', 'declined')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (wanted_id, user_id)
);
create index wanted_replies_user_idx on public.wanted_replies (user_id, created_at desc);

create or replace function public.wanted_owner(p_id bigint)
returns uuid language sql stable security definer set search_path = '' as $fn$
  select user_id from public.ingredient_wanted where id = p_id
$fn$;
revoke execute on function public.wanted_owner(bigint) from public, anon;
grant execute on function public.wanted_owner(bigint) to authenticated;

create or replace function public.wanted_replies_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  w public.ingredient_wanted;
  ing text;
begin
  select * into w from public.ingredient_wanted where id = coalesce(new.wanted_id, old.wanted_id);
  select name_vi into ing from public.ingredients where id = w.ingredient_id;
  new.message := btrim(new.message);
  new.contact := nullif(btrim(new.contact), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'pending';
    if w.status <> 'open' or w.expires_on < current_date then
      raise exception 'Tin này không còn nhận trả lời';
    end if;
    if w.user_id = auth.uid() then
      raise exception 'Không trả lời tin của chính bạn';
    end if;
    if new.offer_id is not null and not exists (select 1 from public.ingredient_offers
        where id = new.offer_id and user_id = auth.uid() and ingredient_id = w.ingredient_id and status in ('open', 'reserved')) then
      raise exception 'Chỉ gắn tin chia lẻ đang mở của bạn, cùng nguyên liệu';
    end if;
    if (select count(*) from public.wanted_replies where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Bạn đã trả lời 20 tin trong 24 giờ, hãy thử lại sau';
    end if;
    perform public.notify(w.user_id, 'sharing', format('Có người có %s bạn cần', ing), left(new.message, 500), '/sharing/wanted/' || w.id);
  else
    new.wanted_id := old.wanted_id;
    new.user_id := old.user_id;
    if auth.uid() = old.user_id and auth.uid() is distinct from w.user_id then
      -- Người trả lời chỉ sửa lời nhắn / liên hệ khi chưa được chọn
      new.status := old.status;
      new.offer_id := old.offer_id;
      if old.status <> 'pending' then
        new.message := old.message;
        new.contact := old.contact;
      end if;
    elsif auth.uid() = w.user_id then
      -- Người đăng chỉ chọn / không chọn
      new.message := old.message;
      new.contact := old.contact;
      new.offer_id := old.offer_id;
      if new.status is distinct from old.status and new.status = 'chosen' then
        update public.ingredient_wanted set status = 'found' where id = w.id and status = 'open';
        perform public.notify(old.user_id, 'sharing', format('Bạn được chọn để chia %s', ing),
          'Người cần đã chọn bạn. Hãy liên hệ để hẹn giao nhận.', '/sharing/wanted/' || w.id);
      end if;
    elsif not public.is_staff() then
      raise exception 'Không có quyền sửa trả lời này';
    end if;
  end if;
  return new;
end $fn$;
create trigger wanted_replies_guard before insert or update on public.wanted_replies
  for each row execute function public.wanted_replies_guard();

alter table public.wanted_replies enable row level security;
create policy wanted_replies_read on public.wanted_replies for select to authenticated
  using (user_id = auth.uid() or public.wanted_owner(wanted_id) = auth.uid() or public.is_staff());
create policy wanted_replies_insert on public.wanted_replies for insert to authenticated with check (user_id = auth.uid());
create policy wanted_replies_update on public.wanted_replies for update to authenticated
  using (user_id = auth.uid() or public.wanted_owner(wanted_id) = auth.uid())
  with check (user_id = auth.uid() or public.wanted_owner(wanted_id) = auth.uid());
create policy wanted_replies_delete on public.wanted_replies for delete to authenticated using (user_id = auth.uid());
revoke all on public.wanted_replies from anon, authenticated;
grant select, delete on public.wanted_replies to authenticated;
grant insert (wanted_id, message, contact, offer_id), update (message, contact, status) on public.wanted_replies to authenticated;

-- Số trả lời mỗi tin (công khai, không lộ người trả lời)
create or replace view public.wanted_reply_counts with (security_invoker = false) as
  select r.wanted_id, count(*)::int as replies
  from public.wanted_replies r
  join public.ingredient_wanted w on w.id = r.wanted_id and w.status in ('open', 'found')
  group by r.wanted_id;
grant select on public.wanted_reply_counts to anon, authenticated;
