-- Lô 30: mua chung nguyên liệu.
--   Nhiều nguyên liệu chỉ bán gói lớn (500 g, 1 kg) mà một công thức cần vài chục gam. Một thành viên đứng ra rủ mua
--   chung một gói từ cửa hàng trong danh bạ, những người cùng tỉnh đăng ký phần mình, chia tiền gói và phí gửi theo gam.
--   * group_buys: người tổ chức ghi nguyên liệu, cửa hàng (tuỳ chọn, phải đã duyệt), giá gói, khối lượng gói, phí gửi,
--     phần giữ lại cho mình, phần tối thiểu mỗi người, hạn chốt, tỉnh nhận hàng. Giá và khối lượng không sửa được sau khi
--     đăng để người tham gia không bị đổi giá. Tối đa 5 đợt mỗi người mỗi ngày.
--   * group_buy_joins: mỗi thành viên một dòng (số gam, cách liên hệ chỉ người tổ chức thấy). Không vượt quá phần còn lại
--     của gói. Rút được khi chưa đặt hàng. Người tổ chức đánh dấu đã nhận tiền.
--   * Trạng thái: open → full (tự động khi đủ gói) → ordered (đã đặt hàng) → done (đã chia xong); cancelled bất kỳ lúc
--     nào trước done; hidden do điều hành viên. Mỗi lần đổi đều báo người tham gia.
--   * group_buy_totals: số gam đã đăng ký và số người, công khai.

create table public.group_buys (
  id              bigint generated always as identity primary key,
  user_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id   text not null references public.ingredients (id) on delete cascade,
  supplier_id     bigint references public.suppliers (id) on delete set null,
  pack_g          numeric(10,2) not null check (pack_g >= 10 and pack_g <= 100000),
  pack_price_vnd  int not null check (pack_price_vnd between 1000 and 100000000),
  shipping_vnd    int not null default 0 check (shipping_vnd between 0 and 10000000),
  organizer_g     numeric(10,2) not null default 0 check (organizer_g >= 0),
  min_join_g      numeric(10,2) not null default 10 check (min_join_g > 0),
  province        text not null references public.vn_provinces (code),
  area            text check (area is null or char_length(area) <= 80),
  deadline        date not null,
  note            text check (note is null or char_length(note) <= 800),
  status          text not null default 'open' check (status in ('open', 'full', 'ordered', 'done', 'cancelled', 'hidden')),
  hidden_reason   text check (hidden_reason is null or char_length(hidden_reason) <= 300),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (organizer_g < pack_g),
  check (min_join_g <= pack_g - organizer_g)
);
create index group_buys_open_idx on public.group_buys (province, ingredient_id) where status in ('open', 'full');
create index group_buys_ing_idx on public.group_buys (ingredient_id);
create index group_buys_supplier_idx on public.group_buys (supplier_id);
create index group_buys_user_idx on public.group_buys (user_id, created_at desc);

create table public.group_buy_joins (
  group_buy_id  bigint not null references public.group_buys (id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  amount_g      numeric(10,2) not null check (amount_g > 0),
  contact       text check (contact is null or char_length(contact) <= 120),
  paid          boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (group_buy_id, user_id)
);
create index group_buy_joins_user_idx on public.group_buy_joins (user_id, created_at desc);

-- Hàm phụ (security definer) để chính sách RLS không gọi vòng giữa hai bảng
create or replace function public.group_buy_organizer(p_id bigint)
returns uuid language sql stable security definer set search_path = '' as $fn$
  select user_id from public.group_buys where id = p_id
$fn$;
create or replace function public.group_buy_status(p_id bigint)
returns text language sql stable security definer set search_path = '' as $fn$
  select status from public.group_buys where id = p_id
$fn$;
revoke execute on function public.group_buy_organizer(bigint) from public, anon;
revoke execute on function public.group_buy_status(bigint) from public, anon;
grant execute on function public.group_buy_organizer(bigint) to authenticated;
grant execute on function public.group_buy_status(bigint) to authenticated;

-- Báo mọi người tham gia (trừ người đang thao tác, hàm notify tự bỏ qua)
create or replace function public.group_buy_notify_members(p_id bigint, p_title text, p_body text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r record;
begin
  for r in select user_id from public.group_buy_joins where group_buy_id = p_id loop
    perform public.notify(r.user_id, 'group_buy', p_title, p_body, '/group-buys/' || p_id);
  end loop;
end $fn$;
revoke execute on function public.group_buy_notify_members(bigint, text, text) from public, anon, authenticated;

create or replace function public.group_buys_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  ing text;
begin
  new.note := nullif(btrim(new.note), '');
  new.area := nullif(btrim(new.area), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'open';
    new.hidden_reason := null;
    if not exists (select 1 from public.ingredients where id = new.ingredient_id and status = 'approved') then
      raise exception 'Chỉ mua chung nguyên liệu đã được duyệt';
    end if;
    if new.supplier_id is not null and not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
      raise exception 'Cửa hàng chưa được duyệt';
    end if;
    if new.deadline < current_date or new.deadline > current_date + 60 then
      raise exception 'Hạn chốt phải từ hôm nay đến 60 ngày tới';
    end if;
    if not public.is_staff() and (select count(*) from public.group_buys
        where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
      raise exception 'Bạn đã mở 5 đợt mua chung trong 24 giờ, hãy thử lại sau';
    end if;
    return new;
  end if;

  select name_vi into ing from public.ingredients where id = old.ingredient_id;
  -- Không ai đổi chủ, nguyên liệu, giá hay khối lượng sau khi đăng
  new.user_id := old.user_id;
  new.ingredient_id := old.ingredient_id;
  new.supplier_id := old.supplier_id;
  new.pack_g := old.pack_g;
  new.pack_price_vnd := old.pack_price_vnd;
  new.shipping_vnd := old.shipping_vnd;
  new.organizer_g := old.organizer_g;
  new.min_join_g := old.min_join_g;

  if new.status is distinct from old.status then
    if public.is_staff() and auth.uid() is distinct from old.user_id and (new.status = 'hidden' or old.status = 'hidden') then
      if new.status = 'hidden' then
        if coalesce(btrim(new.hidden_reason), '') = '' then
          raise exception 'Cần ghi lý do khi ẩn đợt mua chung';
        end if;
        perform public.notify(old.user_id, 'moderation', 'Đợt mua chung của bạn đã bị ẩn', new.hidden_reason, '/group-buys/' || old.id);
      else
        new.hidden_reason := null;
      end if;
    elsif auth.uid() is not null and auth.uid() = old.user_id then
      -- Người tổ chức: open/full → ordered → done; huỷ trước khi xong. Không tự đặt "đủ" hay gỡ ẩn.
      if old.status = 'hidden'
         or not ((old.status in ('open', 'full') and new.status in ('ordered', 'cancelled'))
              or (old.status = 'ordered' and new.status in ('done', 'cancelled'))
              or (old.status = 'cancelled' and new.status = 'open' and old.deadline >= current_date)) then
        raise exception 'Không chuyển được từ “%” sang “%”', old.status, new.status;
      end if;
      if new.status = 'open' and public.group_buy_joined_g(old.id) >= old.pack_g then
        new.status := 'full';
      end if;
      if new.status = 'ordered' then
        perform public.group_buy_notify_members(old.id, format('Đã đặt mua chung %s', ing),
          'Người tổ chức đã đặt hàng. Hãy chuẩn bị phần tiền của bạn và chờ hẹn nhận.');
      elsif new.status = 'done' then
        perform public.group_buy_notify_members(old.id, format('Mua chung %s đã chia xong', ing), null);
      elsif new.status = 'cancelled' then
        perform public.group_buy_notify_members(old.id, format('Đợt mua chung %s đã huỷ', ing), new.note);
      end if;
    elsif auth.uid() is not null then
      -- Trạng thái open ↔ full do trigger của bảng tham gia đặt (auth.uid() là người tham gia)
      if not (old.status in ('open', 'full') and new.status in ('open', 'full') and pg_trigger_depth() > 1) then
        new.status := old.status;
      end if;
    end if;
  end if;
  if not public.is_staff() or auth.uid() = old.user_id then
    new.hidden_reason := old.hidden_reason;
  end if;
  return new;
end $fn$;
create trigger group_buys_guard before insert or update on public.group_buys
  for each row execute function public.group_buys_guard();

alter table public.group_buys enable row level security;
create policy group_buys_read on public.group_buys for select
  using (status <> 'hidden' or user_id = auth.uid() or public.is_staff());
create policy group_buys_insert on public.group_buys for insert to authenticated with check (user_id = auth.uid());
create policy group_buys_update on public.group_buys for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy group_buys_delete on public.group_buys for delete to authenticated
  using ((user_id = auth.uid() and not exists (select 1 from public.group_buy_joins j where j.group_buy_id = group_buys.id)) or public.is_admin());
revoke all on public.group_buys from anon, authenticated;
grant select on public.group_buys to anon, authenticated;
grant insert (ingredient_id, supplier_id, pack_g, pack_price_vnd, shipping_vnd, organizer_g, min_join_g, province, area, deadline, note)
  on public.group_buys to authenticated;
grant update (area, deadline, note, status, hidden_reason) on public.group_buys to authenticated;
grant delete on public.group_buys to authenticated;

-- Tổng đã đăng ký (gồm phần của người tổ chức)
create or replace function public.group_buy_joined_g(p_id bigint)
returns numeric language sql stable security definer set search_path = '' as $fn$
  select coalesce((select sum(amount_g) from public.group_buy_joins where group_buy_id = p_id), 0)
       + coalesce((select organizer_g from public.group_buys where id = p_id), 0)
$fn$;
revoke execute on function public.group_buy_joined_g(bigint) from public;
grant execute on function public.group_buy_joined_g(bigint) to anon, authenticated;

create or replace function public.group_buy_joins_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  g public.group_buys;
  ing text;
  others numeric;
begin
  select * into g from public.group_buys where id = coalesce(new.group_buy_id, old.group_buy_id) for update;
  select name_vi into ing from public.ingredients where id = g.ingredient_id;
  if tg_op = 'DELETE' then
    if auth.uid() is not null and not public.is_staff() and g.status not in ('open', 'full') then
      raise exception 'Đã đặt hàng, không rút được. Hãy nhắn người tổ chức.';
    end if;
    return old;
  end if;

  new.contact := nullif(btrim(new.contact), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.paid := false;
    if g.status <> 'open' then
      raise exception 'Đợt mua chung này không còn nhận đăng ký';
    end if;
    if g.deadline < current_date then
      raise exception 'Đã quá hạn chốt';
    end if;
    if g.user_id = auth.uid() then
      raise exception 'Bạn là người tổ chức, phần của bạn đã tính sẵn';
    end if;
    if (select count(*) from public.group_buy_joins where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Bạn đã tham gia 20 đợt trong 24 giờ, hãy thử lại sau';
    end if;
  elsif auth.uid() = g.user_id and auth.uid() is distinct from old.user_id then
    -- Người tổ chức chỉ đánh dấu đã nhận tiền
    new.amount_g := old.amount_g;
    new.contact := old.contact;
    new.group_buy_id := old.group_buy_id;
    new.user_id := old.user_id;
    return new;
  elsif auth.uid() = old.user_id then
    new.paid := old.paid;
    new.group_buy_id := old.group_buy_id;
    new.user_id := old.user_id;
    if new.amount_g <> old.amount_g and g.status not in ('open', 'full') then
      raise exception 'Đã đặt hàng, không đổi phần được';
    end if;
  elsif not public.is_staff() then
    raise exception 'Không có quyền sửa đăng ký này';
  end if;

  if new.amount_g < g.min_join_g then
    raise exception 'Mỗi phần tối thiểu % g', trim(to_char(g.min_join_g, 'FM999999990.##'));
  end if;
  select coalesce(sum(amount_g), 0) into others from public.group_buy_joins
    where group_buy_id = g.id and user_id <> new.user_id;
  if others + g.organizer_g + new.amount_g > g.pack_g then
    raise exception 'Gói chỉ còn % g', trim(to_char(g.pack_g - g.organizer_g - others, 'FM999999990.##'));
  end if;
  if tg_op = 'INSERT' then
    perform public.notify(g.user_id, 'group_buy', format('Có người tham gia mua chung %s', ing),
      format('Đăng ký %s g', trim(to_char(new.amount_g, 'FM999999990.##'))), '/group-buys/' || g.id);
  end if;
  return new;
end $fn$;
create trigger group_buy_joins_guard before insert or update or delete on public.group_buy_joins
  for each row execute function public.group_buy_joins_guard();

-- Đủ gói thì chuyển "đủ" và báo mọi người; có người rút thì mở lại
create or replace function public.group_buy_joins_after()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  g public.group_buys;
  total numeric;
  ing text;
begin
  select * into g from public.group_buys where id = coalesce(new.group_buy_id, old.group_buy_id);
  if not found or g.status not in ('open', 'full') then
    return null;
  end if;
  total := public.group_buy_joined_g(g.id);
  if total >= g.pack_g and g.status = 'open' then
    update public.group_buys set status = 'full' where id = g.id;
    select name_vi into ing from public.ingredients where id = g.ingredient_id;
    perform public.notify(g.user_id, 'group_buy', format('Mua chung %s đã đủ gói', ing), 'Bạn có thể đặt hàng và hẹn chia.', '/group-buys/' || g.id);
    perform public.group_buy_notify_members(g.id, format('Mua chung %s đã đủ gói', ing), 'Người tổ chức sẽ đặt hàng và hẹn chia.');
  elsif total < g.pack_g and g.status = 'full' then
    update public.group_buys set status = 'open' where id = g.id;
  end if;
  return null;
end $fn$;
create trigger group_buy_joins_after after insert or update of amount_g or delete on public.group_buy_joins
  for each row execute function public.group_buy_joins_after();

alter table public.group_buy_joins enable row level security;
create policy group_buy_joins_read on public.group_buy_joins for select to authenticated
  using (user_id = auth.uid() or public.group_buy_organizer(group_buy_id) = auth.uid() or public.is_staff());
create policy group_buy_joins_insert on public.group_buy_joins for insert to authenticated with check (user_id = auth.uid());
create policy group_buy_joins_update on public.group_buy_joins for update to authenticated
  using (user_id = auth.uid() or public.group_buy_organizer(group_buy_id) = auth.uid())
  with check (user_id = auth.uid() or public.group_buy_organizer(group_buy_id) = auth.uid());
create policy group_buy_joins_delete on public.group_buy_joins for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());
revoke all on public.group_buy_joins from anon, authenticated;
grant select, delete on public.group_buy_joins to authenticated;
grant insert (group_buy_id, amount_g, contact), update (amount_g, contact, paid) on public.group_buy_joins to authenticated;

-- Số gam và số người đã đăng ký, công khai, không lộ ai tham gia
create or replace view public.group_buy_totals with (security_invoker = false) as
  select g.id as group_buy_id,
         (g.organizer_g + coalesce(sum(j.amount_g), 0))::numeric as joined_g,
         count(j.user_id)::int as members
  from public.group_buys g
  left join public.group_buy_joins j on j.group_buy_id = g.id
  where g.status <> 'hidden'
  group by g.id;
grant select on public.group_buy_totals to anon, authenticated;

-- Loại thông báo mới
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing', 'group_buy'));
