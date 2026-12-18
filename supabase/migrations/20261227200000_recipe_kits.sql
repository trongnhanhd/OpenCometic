-- Bộ kit nguyên liệu bán kèm công thức.
--   * recipe_kits: thành viên gói Pro đăng bán (hoặc tặng, giá 0) bộ nguyên liệu đã cân sẵn để làm một công thức đã xuất bản
--     (công thức mở hoặc công thức Pro; không áp dụng cho công thức độc quyền). Một công thức có nhiều bộ kit của nhiều người.
--     Bộ kit chỉ hiện công khai khi người bán còn gói Pro; hết hạn thì tự ẩn, người bán vẫn xem, tạm dừng, xoá được.
--     Người bán ghi rõ nguyên liệu không có trong bộ (người mua tự chuẩn bị), có kèm dụng cụ, bao bì hay không.
--   * kit_requests: người mua gửi yêu cầu đặt (số bộ, lời nhắn, cách liên hệ chỉ người bán thấy); người bán đồng ý / từ chối.
--     Thanh toán và giao hàng do hai bên tự thoả thuận; sau khi đồng ý, hai bên đánh giá nhau (exchange_feedback kind 'kit').
--   * Điều hành viên ẩn bộ kit vi phạm (cần lý do, người bán nhận thông báo).

-- Thành viên bất kỳ còn gói Pro không (dùng cho RLS hiển thị kit; không lộ ngày hết hạn)
create or replace function public.user_has_pro(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce((select role in ('moderator', 'admin') or coalesce(premium_until > now(), false)
                   from public.profiles where id = p_user), false)
$fn$;
revoke execute on function public.user_has_pro(uuid) from public;
grant execute on function public.user_has_pro(uuid) to anon, authenticated;

create table public.recipe_kits (
  id               bigint generated always as identity primary key,
  recipe_id        text not null references public.recipes (id) on delete cascade,
  seller_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title            text not null check (char_length(title) between 3 and 120),
  description      text check (description is null or char_length(description) <= 2000),
  batch_g          numeric(9,2) not null check (batch_g > 0 and batch_g <= 100000),
  price_vnd        int not null check (price_vnd >= 0 and price_vnd <= 100000000),
  excluded_ids     text[] not null default '{}' check (cardinality(excluded_ids) <= 60),
  includes_equipment boolean not null default false,
  includes_packaging boolean not null default false,
  province         text not null references public.vn_provinces (code),
  ships_nationwide boolean not null default true,
  status           text not null default 'open' check (status in ('open', 'sold_out', 'paused', 'hidden')),
  hidden_reason    text check (hidden_reason is null or char_length(hidden_reason) <= 300),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index recipe_kits_recipe_idx on public.recipe_kits (recipe_id, price_vnd) where status in ('open', 'sold_out');
create index recipe_kits_seller_idx on public.recipe_kits (seller_id, created_at desc);

create or replace function public.recipe_kits_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  rc public.recipes;
begin
  new.title := btrim(new.title);
  new.description := nullif(btrim(new.description), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.seller_id := auth.uid();
    new.status := 'open';
    new.hidden_reason := null;
    if not public.is_premium() then
      raise exception 'Chỉ thành viên gói Pro mới đăng bán được bộ kit';
    end if;
    select * into rc from public.recipes where id = new.recipe_id;
    if rc.id is null or rc.status <> 'published' or rc.visibility not in ('public', 'premium') then
      raise exception 'Chỉ đăng bộ kit cho công thức mở hoặc công thức Pro đã xuất bản';
    end if;
    if not public.is_staff() and (select count(*) from public.recipe_kits
        where seller_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Bạn đã đăng 10 bộ kit trong 24 giờ, hãy thử lại sau';
    end if;
    if (select count(*) from public.recipe_kits
        where seller_id = auth.uid() and recipe_id = new.recipe_id and status <> 'hidden') >= 5 then
      raise exception 'Mỗi người đăng tối đa 5 bộ kit cho một công thức';
    end if;
  else
    new.recipe_id := old.recipe_id;
    new.seller_id := old.seller_id;
    new.created_at := old.created_at;
    if not public.is_staff() then
      -- Người bán không tự gỡ trạng thái ẩn
      if old.status = 'hidden' or new.status = 'hidden' then
        new.status := old.status;
      end if;
      new.hidden_reason := old.hidden_reason;
      -- Hết gói Pro: chỉ tạm dừng / báo hết hàng, không mở bán lại
      if new.status = 'open' and not public.is_premium() then
        raise exception 'Gói Pro của bạn đã hết hạn. Gia hạn để tiếp tục bán bộ kit';
      end if;
    elsif new.status = 'hidden' and old.status <> 'hidden' then
      if coalesce(btrim(new.hidden_reason), '') = '' then
        raise exception 'Cần ghi lý do khi ẩn bộ kit';
      end if;
      perform public.notify(old.seller_id, 'moderation', 'Bộ kit của bạn đã bị ẩn', new.hidden_reason, '/kits/' || old.id);
    elsif new.status <> 'hidden' then
      new.hidden_reason := null;
    end if;
  end if;
  return new;
end $fn$;
create trigger recipe_kits_guard before insert or update on public.recipe_kits
  for each row execute function public.recipe_kits_guard();

alter table public.recipe_kits enable row level security;
create policy recipe_kits_read on public.recipe_kits for select
  using ((status in ('open', 'sold_out') and public.user_has_pro(seller_id)) or seller_id = auth.uid() or public.is_staff());
create policy recipe_kits_insert on public.recipe_kits for insert to authenticated
  with check (seller_id = auth.uid() and public.is_premium());
create policy recipe_kits_update on public.recipe_kits for update to authenticated
  using (seller_id = auth.uid() or public.is_staff()) with check (seller_id = auth.uid() or public.is_staff());
create policy recipe_kits_delete on public.recipe_kits for delete to authenticated using (seller_id = auth.uid() or public.is_staff());
revoke all on public.recipe_kits from anon, authenticated;
grant select on public.recipe_kits to anon, authenticated;
grant insert (recipe_id, title, description, batch_g, price_vnd, excluded_ids, includes_equipment, includes_packaging, province, ships_nationwide)
  on public.recipe_kits to authenticated;
grant update (title, description, batch_g, price_vnd, excluded_ids, includes_equipment, includes_packaging, province, ships_nationwide, status, hidden_reason)
  on public.recipe_kits to authenticated;
grant delete on public.recipe_kits to authenticated;

-- Yêu cầu đặt mua bộ kit
create table public.kit_requests (
  id          bigint generated always as identity primary key,
  kit_id      bigint not null references public.recipe_kits (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  quantity    int not null default 1 check (quantity between 1 and 20),
  message     text not null check (char_length(message) between 1 and 500),
  contact     text check (contact is null or char_length(contact) <= 120),
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  seller_reply text check (seller_reply is null or char_length(seller_reply) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (kit_id, user_id)
);
create index kit_requests_user_idx on public.kit_requests (user_id, created_at desc);

create or replace function public.kit_seller(p_kit bigint)
returns uuid language sql stable security definer set search_path = '' as $fn$
  select seller_id from public.recipe_kits where id = p_kit
$fn$;
revoke execute on function public.kit_seller(bigint) from public, anon;
grant execute on function public.kit_seller(bigint) to authenticated;

create or replace function public.kit_requests_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  k public.recipe_kits;
begin
  select * into k from public.recipe_kits where id = coalesce(new.kit_id, old.kit_id);
  new.message := btrim(new.message);
  new.contact := nullif(btrim(new.contact), '');
  new.seller_reply := nullif(btrim(new.seller_reply), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'pending';
    new.seller_reply := null;
    if k.status <> 'open' or not public.user_has_pro(k.seller_id) then
      raise exception 'Bộ kit này không còn nhận đặt';
    end if;
    if k.seller_id = auth.uid() then
      raise exception 'Không đặt bộ kit của chính bạn';
    end if;
    if (select count(*) from public.kit_requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Bạn đã gửi 20 yêu cầu đặt trong 24 giờ, hãy thử lại sau';
    end if;
    perform public.notify(k.seller_id, 'sharing', format('Có người muốn đặt %s bộ kit "%s"', new.quantity, k.title), left(new.message, 500), '/kits/' || k.id);
  else
    new.kit_id := old.kit_id;
    new.user_id := old.user_id;
    if auth.uid() = old.user_id and auth.uid() is distinct from k.seller_id then
      -- Người đặt chỉ sửa khi còn chờ, hoặc rút yêu cầu
      new.seller_reply := old.seller_reply;
      if new.status not in (old.status, 'withdrawn') or old.status <> 'pending' then
        new.status := old.status;
      end if;
      if old.status <> 'pending' then
        new.message := old.message;
        new.contact := old.contact;
        new.quantity := old.quantity;
      end if;
    elsif auth.uid() = k.seller_id then
      -- Người bán chỉ đổi trạng thái và lời trả lời
      new.message := old.message;
      new.contact := old.contact;
      new.quantity := old.quantity;
      if new.status not in ('pending', 'accepted', 'declined') or old.status = 'withdrawn' then
        new.status := old.status;
      end if;
      if new.status is distinct from old.status and new.status in ('accepted', 'declined') then
        perform public.notify(old.user_id, 'sharing',
          case when new.status = 'accepted' then format('Người bán đã nhận đơn bộ kit "%s"', k.title)
               else format('Đơn bộ kit "%s" chưa được nhận', k.title) end,
          new.seller_reply, '/kits/' || k.id);
      end if;
    elsif not public.is_staff() then
      raise exception 'Không có quyền sửa yêu cầu này';
    end if;
  end if;
  return new;
end $fn$;
create trigger kit_requests_guard before insert or update on public.kit_requests
  for each row execute function public.kit_requests_guard();

alter table public.kit_requests enable row level security;
create policy kit_requests_read on public.kit_requests for select to authenticated
  using (user_id = auth.uid() or public.kit_seller(kit_id) = auth.uid() or public.is_staff());
create policy kit_requests_insert on public.kit_requests for insert to authenticated with check (user_id = auth.uid());
create policy kit_requests_update on public.kit_requests for update to authenticated
  using (user_id = auth.uid() or public.kit_seller(kit_id) = auth.uid())
  with check (user_id = auth.uid() or public.kit_seller(kit_id) = auth.uid());
create policy kit_requests_delete on public.kit_requests for delete to authenticated using (user_id = auth.uid());
revoke all on public.kit_requests from anon, authenticated;
grant select, delete on public.kit_requests to authenticated;
grant insert (kit_id, quantity, message, contact), update (quantity, message, contact, status, seller_reply) on public.kit_requests to authenticated;

-- Số đơn đã nhận của mỗi bộ kit (công khai, không lộ người đặt)
create or replace view public.kit_request_counts with (security_invoker = false) as
  select r.kit_id, count(*) filter (where r.status = 'accepted')::int as accepted
  from public.kit_requests r
  join public.recipe_kits k on k.id = r.kit_id and k.status in ('open', 'sold_out')
  group by r.kit_id;
grant select on public.kit_request_counts to anon, authenticated;

-- Đánh giá sau giao dịch bộ kit
alter table public.exchange_feedback drop constraint exchange_feedback_kind_check;
alter table public.exchange_feedback add constraint exchange_feedback_kind_check
  check (kind in ('offer', 'group_buy', 'wanted', 'kit'));

create or replace function public.exchange_partners(p_kind text, p_ref bigint, a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select case p_kind
    when 'offer' then exists (
      select 1 from public.offer_requests r join public.ingredient_offers o on o.id = r.offer_id
      where o.id = p_ref and r.status = 'accepted'
        and ((o.user_id = a and r.user_id = b) or (o.user_id = b and r.user_id = a)))
    when 'group_buy' then exists (
      select 1 from public.group_buy_joins j join public.group_buys g on g.id = j.group_buy_id
      where g.id = p_ref and g.status = 'done'
        and ((g.user_id = a and j.user_id = b) or (g.user_id = b and j.user_id = a)))
    when 'wanted' then exists (
      select 1 from public.wanted_replies r join public.ingredient_wanted w on w.id = r.wanted_id
      where w.id = p_ref and r.status = 'chosen'
        and ((w.user_id = a and r.user_id = b) or (w.user_id = b and r.user_id = a)))
    when 'kit' then exists (
      select 1 from public.kit_requests r join public.recipe_kits k on k.id = r.kit_id
      where k.id = p_ref and r.status = 'accepted'
        and ((k.seller_id = a and r.user_id = b) or (k.seller_id = b and r.user_id = a)))
    else false
  end
$fn$;

create or replace function public.exchange_feedback_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  link text;
  who text;
begin
  new.comment := nullif(btrim(new.comment), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.from_user := auth.uid();
    new.status := 'visible';
    new.hidden_reason := null;
    if not public.exchange_partners(new.kind, new.ref_id, new.from_user, new.to_user) then
      raise exception 'Chỉ đánh giá người đã trao đổi xong với bạn';
    end if;
    link := case new.kind when 'offer' then '/sharing/' when 'group_buy' then '/group-buys/' when 'kit' then '/kits/' else '/sharing/wanted/' end || new.ref_id;
    select display_name into who from public.profiles where id = new.from_user;
    perform public.notify(new.to_user, 'sharing',
      format('%s đánh giá lần trao đổi với bạn: %s', coalesce(who, 'Một thành viên'), case when new.positive then 'tốt' else 'chưa tốt' end),
      new.comment, link);
    return new;
  end if;

  new.kind := old.kind;
  new.ref_id := old.ref_id;
  new.from_user := old.from_user;
  new.to_user := old.to_user;
  new.created_at := old.created_at;
  if public.is_staff() and auth.uid() is distinct from old.from_user then
    new.positive := old.positive;
    new.comment := old.comment;
    if new.status = 'hidden' and old.status <> 'hidden' and coalesce(btrim(new.hidden_reason), '') = '' then
      raise exception 'Cần ghi lý do khi ẩn đánh giá';
    end if;
    if new.status = 'visible' then
      new.hidden_reason := null;
    end if;
  else
    new.status := old.status;
    new.hidden_reason := old.hidden_reason;
    if old.status = 'hidden' then
      raise exception 'Đánh giá đã bị ẩn, không sửa được';
    end if;
    if old.created_at < now() - interval '30 days' then
      raise exception 'Chỉ sửa đánh giá trong 30 ngày';
    end if;
  end if;
  return new;
end $fn$;

-- Hàm trigger không gọi trực tiếp qua API
revoke execute on function public.recipe_kits_guard() from public, anon, authenticated;
revoke execute on function public.kit_requests_guard() from public, anon, authenticated;
