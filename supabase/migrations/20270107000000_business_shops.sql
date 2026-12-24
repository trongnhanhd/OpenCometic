-- Gói Business cho cửa hàng: khuyến mãi của cửa hàng và tiếp thị liên kết.
--   * premium_plans.tier: 'pro' hoặc 'business'. Gói Business gồm mọi quyền lợi Pro; hạn riêng ở profiles.business_until.
--     Hai gói Business tạo sẵn nhưng chưa bán, quản trị viên bật ở /admin/premium.
--   * shop_promos: khuyến mãi do cửa hàng tạo. Kênh 'kits' tự trừ vào đơn bộ kit; kênh 'store' chỉ giới thiệu mã dùng ở website cửa hàng.
--   * shop_programs, shop_affiliates: mức hoa hồng cửa hàng trả và những người tham gia, mỗi người một mã liên kết.
--   * shop_commissions: hoa hồng cửa hàng nợ người tiếp thị. OpenCosmetic chỉ ghi sổ: cửa hàng tự chuyển khoản rồi đánh dấu,
--     người tiếp thị xác nhận đã nhận.
-- Mức giảm và hoa hồng chốt vào đơn lúc đặt. Hết gói Business thì khuyến mãi và liên kết ngừng, hoa hồng đã ghi vẫn phải trả.

alter table public.premium_plans add column tier text not null default 'pro' check (tier in ('pro', 'business'));
insert into public.premium_plans (id, name_vi, months, price_vnd, position, active, tier) values
  ('business_1', 'Business 1 tháng', 1, 199000, 3, false, 'business'),
  ('business_12', 'Business 12 tháng', 12, 1990000, 4, false, 'business');

alter table public.profiles add column business_until timestamptz;

create or replace function public.profiles_guard_premium()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if (new.premium_until, new.business_until) is distinct from (old.premium_until, old.business_until)
     and coalesce(current_setting('opencosmetic.premium_grant', true), '') <> 'on'
     and coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    raise exception 'Thời hạn gói Pro và Business chỉ thay đổi qua thanh toán được xác nhận';
  end if;
  return new;
end $fn$;

-- Đơn được xác nhận (bằng tay hoặc SePay) đã cộng hạn Pro; gói Business cộng thêm hạn Business
create or replace function public.premium_orders_business()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_until timestamptz;
begin
  if not exists (select 1 from public.premium_plans where id = new.plan_id and tier = 'business') then
    return null;
  end if;
  perform set_config('opencosmetic.premium_grant', 'on', true);
  update public.profiles set business_until = greatest(coalesce(business_until, now()), now()) + make_interval(months => new.months)
   where id = new.member_id returning business_until into v_until;
  perform set_config('opencosmetic.premium_grant', 'off', true);
  perform public.notify(new.member_id, 'payment', 'Gói Business đã bật',
    'Còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '. Tạo khuyến mãi và mở tiếp thị liên kết cho cửa hàng.', '/my/cua-hang');
  return null;
end $fn$;
revoke execute on function public.premium_orders_business() from public, anon, authenticated;
create trigger premium_orders_business after update of status on public.premium_orders
  for each row when (new.status = 'paid' and old.status <> 'paid') execute function public.premium_orders_business();

create or replace function public.user_has_business(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce((select role in ('moderator', 'admin') or coalesce(business_until > now(), false)
                   from public.profiles where id = p_user), false)
$fn$;
revoke execute on function public.user_has_business(uuid) from public, anon, authenticated;

create or replace function public.is_business()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.user_has_business((select auth.uid()))
$fn$;
revoke execute on function public.is_business() from public, anon;
grant execute on function public.is_business() to authenticated;

create or replace function public.my_business_until()
returns timestamptz language sql stable security definer set search_path = '' as $fn$
  select business_until from public.profiles where id = (select auth.uid())
$fn$;
revoke execute on function public.my_business_until() from public, anon;
grant execute on function public.my_business_until() to authenticated;

-- Tên hiện cho khách: cửa hàng liên kết đầu tiên, chưa có thì tên thành viên
create or replace function public.shop_name(p_owner uuid)
returns text language sql stable security definer set search_path = '' as $fn$
  select coalesce((select name from public.suppliers where owner_id = p_owner and status = 'visible' order by partner_since, id limit 1),
                  (select display_name from public.profiles where id = p_owner))
$fn$;
revoke execute on function public.shop_name(uuid) from public, anon, authenticated;

-- 16000 -> "16.000 đ", dùng trong thông báo
create or replace function public.vnd_text(p_amount bigint)
returns text language sql immutable set search_path = '' as $fn$
  select replace(to_char(p_amount, 'FM999,999,999,999'), ',', '.') || ' đ'
$fn$;
revoke execute on function public.vnd_text(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Khuyến mãi của cửa hàng
-- ---------------------------------------------------------------------------
create table public.shop_promos (
  id               bigint generated always as identity primary key,
  owner_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  channel          text not null check (channel in ('kits', 'store')),
  supplier_id      bigint references public.suppliers (id) on delete cascade,
  title_vi         text not null check (char_length(btrim(title_vi)) between 3 and 120),
  code             text check (code ~ '^[A-Z0-9]{4,20}$'),       -- null: tự áp dụng cho mọi đơn đủ điều kiện
  percent          int check (percent between 1 and 50),
  amount_vnd       int check (amount_vnd between 1000 and 50000000),
  max_discount_vnd int check (max_discount_vnd between 1000 and 50000000),
  min_order_vnd    int not null default 0 check (min_order_vnd between 0 and 100000000),
  starts_at        timestamptz not null default now(),
  ends_at          timestamptz,
  max_uses         int check (max_uses between 1 and 1000000),
  per_member       int check (per_member between 1 and 100),
  listed           boolean not null default true,                -- false: mã riêng, không hiện trên trang
  active           boolean not null default true,
  hidden_reason    text check (char_length(hidden_reason) between 1 and 300),
  created_at       timestamptz not null default now(),
  unique (owner_id, code),
  check ((percent is null) <> (amount_vnd is null)),
  check (ends_at is null or ends_at > starts_at),
  check ((channel = 'store') = (supplier_id is not null))
);
create index shop_promos_supplier_id_fk_idx on public.shop_promos (supplier_id);
alter table public.shop_promos enable row level security;
create policy shop_promos_read on public.shop_promos for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_staff()));
create policy shop_promos_insert on public.shop_promos for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_business()) and (supplier_id is null or public.owns_supplier(supplier_id)));
create policy shop_promos_update on public.shop_promos for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.shop_promos from public, anon, authenticated;
grant select on public.shop_promos to authenticated;
grant insert (channel, supplier_id, title_vi, code, percent, amount_vnd, max_discount_vnd, min_order_vnd, starts_at, ends_at, max_uses, per_member, listed),
      update (active, listed) on public.shop_promos to authenticated;

alter table public.kit_requests
  add column promo_code     text check (char_length(promo_code) <= 24),
  add column affiliate_code text check (char_length(affiliate_code) <= 24),
  add column promo_id       bigint references public.shop_promos (id) on delete set null,
  add column discount_vnd   int not null default 0 check (discount_vnd >= 0),
  add column discount_label text,
  add column affiliate_id   bigint,
  add column commission_pct int not null default 0 check (commission_pct between 0 and 50);
create index kit_requests_promo_id_fk_idx on public.kit_requests (promo_id);
grant insert (promo_code, affiliate_code) on public.kit_requests to authenticated;

create or replace function public.shop_promo_live(p public.shop_promos)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select p.active and p.hidden_reason is null and p.starts_at <= now() and (p.ends_at is null or p.ends_at > now())
     and public.user_has_business(p.owner_id)
     and (p.supplier_id is null or exists (select 1 from public.suppliers where id = p.supplier_id and owner_id = p.owner_id and status = 'visible'))
     and (p.max_uses is null or p.max_uses > (select count(*) from public.kit_requests where promo_id = p.id and status not in ('declined', 'withdrawn')))
$fn$;
revoke execute on function public.shop_promo_live(public.shop_promos) from public, anon, authenticated;

-- Số tiền giảm cho một đơn, không quá nửa tiền hàng
create or replace function public.shop_promo_value(p public.shop_promos, p_goods bigint)
returns int language sql immutable set search_path = '' as $fn$
  select case when p.id is null or p_goods < p.min_order_vnd then 0
    else least(coalesce(p.amount_vnd, p_goods * p.percent / 100), coalesce(p.max_discount_vnd, 2147483647), p_goods / 2)::int end
$fn$;
revoke execute on function public.shop_promo_value(public.shop_promos, bigint) from public, anon, authenticated;

-- Ưu đãi tốt nhất cho một đơn bộ kit. Mã sai hoặc không đủ điều kiện thì báo lỗi.
create or replace function public.kit_discount(p_kit public.recipe_kits, p_qty int, p_code text, p_member uuid)
returns table (discount int, label text, promo bigint)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_code text := nullif(upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), '');
  v_goods bigint := p_kit.price_vnd::bigint * p_qty;
  c public.shop_promos;
  a public.shop_promos;
begin
  discount := 0;
  if v_code is not null then
    select * into c from public.shop_promos where owner_id = p_kit.seller_id and channel = 'kits' and code = v_code;
    if c.id is null then
      raise exception 'Cửa hàng không có mã %', v_code;
    elsif not public.shop_promo_live(c) then
      raise exception 'Mã % đã hết hạn hoặc hết lượt', v_code;
    elsif v_goods < c.min_order_vnd then
      raise exception 'Mã % dành cho đơn từ %', v_code, public.vnd_text(c.min_order_vnd);
    elsif c.per_member <= (select count(*) from public.kit_requests where promo_id = c.id and user_id = p_member and status not in ('declined', 'withdrawn')) then
      raise exception 'Bạn đã dùng hết lượt của mã %', v_code;
    end if;
    discount := public.shop_promo_value(c, v_goods);
    label := 'Mã ' || v_code;
    promo := c.id;
  end if;
  for a in select * from public.shop_promos p where p.owner_id = p_kit.seller_id and p.channel = 'kits' and p.code is null and p.active loop
    if public.shop_promo_value(a, v_goods) > discount and public.shop_promo_live(a)
       and (a.per_member is null or a.per_member > (select count(*) from public.kit_requests where promo_id = a.id and user_id = p_member and status not in ('declined', 'withdrawn'))) then
      discount := public.shop_promo_value(a, v_goods);
      label := a.title_vi;
      promo := a.id;
    end if;
  end loop;
  return next;
end $fn$;
revoke execute on function public.kit_discount(public.recipe_kits, int, text, uuid) from public, anon, authenticated;

-- Báo giá trước khi đặt. Mã không dùng được thì error có lý do, giá là giá không mã.
create or replace function public.quote_kit(p_kit bigint, p_qty int, p_code text default null)
returns table (discount_vnd int, label text, error text)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  k public.recipe_kits;
  d record;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  select * into k from public.recipe_kits where id = p_kit and status = 'open';
  if k.id is null or p_qty is null or p_qty not between 1 and 20 then
    raise exception 'Bộ kit này không còn nhận đặt';
  end if;
  begin
    select * into d from public.kit_discount(k, p_qty, p_code, auth.uid());
  exception when raise_exception then
    error := sqlerrm;
    select * into d from public.kit_discount(k, p_qty, null, auth.uid());
  end;
  discount_vnd := d.discount;
  label := d.label;
  return next;
end $fn$;
revoke execute on function public.quote_kit(bigint, int, text) from public, anon;
grant execute on function public.quote_kit(bigint, int, text) to authenticated;

-- Khuyến mãi đang chạy, ai cũng xem được (của một cửa hàng, hoặc của mọi cửa hàng)
create or replace function public.shop_offers(p_owner uuid default null)
returns table (id bigint, owner_id uuid, shop text, supplier_id bigint, channel text, title_vi text, code text, percent int,
               amount_vnd int, max_discount_vnd int, min_order_vnd int, ends_at timestamptz)
language sql stable security definer set search_path = '' as $fn$
  select p.id, p.owner_id, public.shop_name(p.owner_id), p.supplier_id, p.channel, p.title_vi, p.code, p.percent,
         p.amount_vnd, p.max_discount_vnd, p.min_order_vnd, p.ends_at
  from public.shop_promos p
  where p.listed and p.active and (p_owner is null or p.owner_id = p_owner) and public.shop_promo_live(p)
  order by p.ends_at nulls last, p.id desc limit 200
$fn$;
revoke execute on function public.shop_offers(uuid) from public;
grant execute on function public.shop_offers(uuid) to anon, authenticated;

-- Ban quản trị ẩn khuyến mãi vi phạm (ghi lý do), hoặc bỏ ẩn (để trống lý do)
create or replace function public.hide_shop_promo(p_id bigint, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_reason text := left(nullif(btrim(p_reason), ''), 300);
  p public.shop_promos;
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị ẩn được khuyến mãi';
  end if;
  update public.shop_promos set hidden_reason = v_reason where id = p_id returning * into p;
  if p.id is null then
    raise exception 'Không tìm thấy khuyến mãi';
  end if;
  perform public.notify(p.owner_id, 'moderation',
    left(format(case when v_reason is null then 'Khuyến mãi "%s" được hiện lại' else 'Khuyến mãi "%s" đã bị ẩn' end, p.title_vi), 300), v_reason, '/my/cua-hang');
end $fn$;
revoke execute on function public.hide_shop_promo(bigint, text) from public, anon;
grant execute on function public.hide_shop_promo(bigint, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Tiếp thị liên kết
-- ---------------------------------------------------------------------------
create table public.shop_programs (
  owner_id       uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  enabled        boolean not null default true,
  commission_pct int not null check (commission_pct between 1 and 50),
  hold_days      int not null default 7 check (hold_days between 0 and 60),
  terms          text check (char_length(terms) <= 500),
  updated_at     timestamptz not null default now()
);
alter table public.shop_programs enable row level security;
create policy shop_programs_read on public.shop_programs for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_staff()));
create policy shop_programs_insert on public.shop_programs for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_business()));
create policy shop_programs_update on public.shop_programs for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.shop_programs from public, anon, authenticated;
grant select on public.shop_programs to authenticated;
grant insert (owner_id, enabled, commission_pct, hold_days, terms, updated_at), update (owner_id, enabled, commission_pct, hold_days, terms, updated_at)
  on public.shop_programs to authenticated;

create table public.shop_affiliates (
  id          bigint generated always as identity primary key,
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  member_id   uuid not null references public.profiles (id) on delete cascade,
  code        text not null unique,
  payout_info text not null check (char_length(payout_info) between 8 and 200),   -- chỉ hai bên thấy
  status      text not null default 'active' check (status in ('active', 'blocked')),
  clicks      int not null default 0,
  created_at  timestamptz not null default now(),
  unique (owner_id, member_id),
  check (owner_id <> member_id)
);
create index shop_affiliates_member_idx on public.shop_affiliates (member_id);
alter table public.shop_affiliates enable row level security;
create policy shop_affiliates_read on public.shop_affiliates for select to authenticated
  using (owner_id = (select auth.uid()) or member_id = (select auth.uid()));
create policy shop_affiliates_update on public.shop_affiliates for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.shop_affiliates from public, anon, authenticated;
grant select, update (status) on public.shop_affiliates to authenticated;

alter table public.kit_requests add constraint kit_requests_affiliate_id_fkey
  foreign key (affiliate_id) references public.shop_affiliates (id) on delete set null;
create index kit_requests_affiliate_id_fk_idx on public.kit_requests (affiliate_id);

create table public.shop_commissions (
  id           bigint generated always as identity primary key,
  owner_id     uuid references public.profiles (id) on delete set null,
  member_id    uuid references public.profiles (id) on delete set null,
  order_id     bigint unique references public.kit_requests (id) on delete set null,
  base_vnd     int not null,
  pct          int not null,
  amount_vnd   int not null check (amount_vnd > 0),
  status       text not null default 'pending' check (status in ('pending', 'paid', 'confirmed', 'void')),
  available_at timestamptz not null,
  note         text check (char_length(note) <= 300),
  paid_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index shop_commissions_owner_idx on public.shop_commissions (owner_id, created_at desc);
create index shop_commissions_member_idx on public.shop_commissions (member_id, created_at desc);
alter table public.shop_commissions enable row level security;
create policy shop_commissions_read on public.shop_commissions for select to authenticated
  using (owner_id = (select auth.uid()) or member_id = (select auth.uid()));
revoke all on public.shop_commissions from public, anon, authenticated;
grant select on public.shop_commissions to authenticated;

-- Chốt ưu đãi và người giới thiệu vào đơn. Chạy sau kit_requests_guard (thứ tự theo tên) nên giá và người mua đã chốt.
create or replace function public.kit_requests_offer()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  k public.recipe_kits;
  c public.shop_promos;
  d record;
begin
  if tg_op = 'UPDATE' then
    if new.quantity <> old.quantity then
      select * into c from public.shop_promos where id = old.promo_id;
      new.discount_vnd := public.shop_promo_value(c, new.unit_price_vnd::bigint * new.quantity);
    end if;
    return new;
  end if;
  select * into k from public.recipe_kits where id = new.kit_id;
  -- Khoá rồi mới đếm lượt, để hai người không cùng lấy lượt cuối
  perform 1 from public.shop_promos where owner_id = k.seller_id and channel = 'kits' and active order by id for update;
  select * into d from public.kit_discount(k, new.quantity, new.promo_code, new.user_id);
  new.promo_id := d.promo;
  new.discount_vnd := d.discount;
  new.discount_label := d.label;
  new.affiliate_id := null;
  new.commission_pct := 0;
  -- Mã liên kết sai, đã khoá hoặc của chính người mua thì bỏ qua, không chặn đơn
  select a.id, g.commission_pct into new.affiliate_id, new.commission_pct
    from public.shop_affiliates a join public.shop_programs g on g.owner_id = a.owner_id
   where a.code = new.affiliate_code and a.owner_id = k.seller_id and a.status = 'active' and a.member_id <> new.user_id
     and g.enabled and public.user_has_business(a.owner_id);
  new.commission_pct := coalesce(new.commission_pct, 0);
  if new.affiliate_id is null then
    new.affiliate_code := null;
  end if;
  return new;
end $fn$;
revoke execute on function public.kit_requests_offer() from public, anon, authenticated;
create trigger kit_requests_offer before insert or update of quantity on public.kit_requests
  for each row execute function public.kit_requests_offer();

-- Ghi hoa hồng khi hàng đã gửi, để người mua quên bấm "Đã nhận" thì khoản này vẫn tới hạn
create or replace function public.kit_requests_commission()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_base int := new.unit_price_vnd * new.quantity - new.discount_vnd;
  v_amount int := floor(v_base::numeric * new.commission_pct / 100)::int;
  v_owner uuid;
  v_member uuid;
  v_due timestamptz;
  v_new boolean;
begin
  if v_amount <= 0 then
    return null;
  end if;
  select owner_id, member_id into v_owner, v_member from public.shop_affiliates where id = new.affiliate_id;
  select now() + make_interval(days => hold_days + case when new.status = 'received' then 0 else 21 end) into v_due
    from public.shop_programs where owner_id = v_owner;
  insert into public.shop_commissions as c (owner_id, member_id, order_id, base_vnd, pct, amount_vnd, available_at)
  values (v_owner, v_member, new.id, v_base, new.commission_pct, v_amount, v_due)
  on conflict (order_id) do update set available_at = least(c.available_at, excluded.available_at) where c.status = 'pending'
  returning xmax = 0 into v_new;
  if v_new then
    perform public.notify(v_member, 'payment', 'Bạn có hoa hồng tiếp thị mới', format('%s từ %s.', public.vnd_text(v_amount), public.shop_name(v_owner)), '/my/tiep-thi');
  end if;
  return null;
end $fn$;
revoke execute on function public.kit_requests_commission() from public, anon, authenticated;
create trigger kit_requests_commission after update of status on public.kit_requests
  for each row when (new.affiliate_id is not null and new.status in ('shipped', 'received') and new.status <> old.status)
  execute function public.kit_requests_commission();

-- Tham gia tiếp thị cho một cửa hàng, hoặc sửa thông tin nhận tiền
create or replace function public.join_shop(p_owner uuid, p_payout_info text)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_info text := btrim(coalesce(p_payout_info, ''));
  v_code text;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  if char_length(v_info) not between 8 and 200 then
    raise exception 'Hãy ghi ngân hàng, số tài khoản và tên chủ tài khoản (8 đến 200 ký tự)';
  end if;
  update public.shop_affiliates set payout_info = v_info where owner_id = p_owner and member_id = v_uid returning code into v_code;
  if found then
    return v_code;
  end if;
  if p_owner = v_uid then
    raise exception 'Bạn không tiếp thị cho cửa hàng của chính mình';
  end if;
  if not exists (select 1 from public.shop_programs where owner_id = p_owner and enabled) or not public.user_has_business(p_owner) then
    raise exception 'Cửa hàng này không nhận người tiếp thị';
  end if;
  insert into public.shop_affiliates (owner_id, member_id, code, payout_info)
  values (p_owner, v_uid, 'TL' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), v_info) returning code into v_code;
  perform public.notify(p_owner, 'sharing', 'Có người tiếp thị mới tham gia', (select display_name from public.profiles where id = v_uid), '/my/cua-hang#tiep-thi');
  return v_code;
end $fn$;
revoke execute on function public.join_shop(uuid, text) from public, anon;
grant execute on function public.join_shop(uuid, text) to authenticated;

-- Khách mở liên kết tiếp thị: đếm một lượt (không lưu ai mở), trả về cửa hàng để trang nhớ người giới thiệu
create or replace function public.affiliate_visit(p_code text)
returns uuid language sql security definer set search_path = '' as $fn$
  update public.shop_affiliates a set clicks = clicks + 1
   where a.code = p_code and a.status = 'active' and public.user_has_business(a.owner_id)
     and exists (select 1 from public.shop_programs g where g.owner_id = a.owner_id and g.enabled)
  returning a.owner_id
$fn$;
revoke execute on function public.affiliate_visit(text) from public;
grant execute on function public.affiliate_visit(text) to anon, authenticated;

-- Cửa hàng đang nhận người tiếp thị và cửa hàng tôi đã tham gia. overdue: khoản quá hạn trả hơn 7 ngày, để người tiếp thị cân nhắc.
create or replace function public.affiliate_shops()
returns table (owner_id uuid, shop text, open boolean, commission_pct int, hold_days int, terms text, kits int, paid_vnd bigint, overdue int,
               code text, status text, payout_info text, clicks int, orders int, holding_vnd bigint, due_vnd bigint, sent_vnd bigint, received_vnd bigint)
language sql stable security definer set search_path = '' as $fn$
  select g.owner_id, public.shop_name(g.owner_id), x.open, g.commission_pct, g.hold_days, g.terms,
    (select count(*)::int from public.recipe_kits k where k.seller_id = g.owner_id and k.status = 'open'),
    t.paid, t.overdue, a.code, a.status, a.payout_info, a.clicks,
    (select count(*)::int from public.kit_requests r where r.affiliate_id = a.id and r.status not in ('declined', 'withdrawn')),
    t.holding, t.due, t.sent, t.received
  from public.shop_programs g
  cross join lateral (select g.enabled and public.user_has_business(g.owner_id) as open) x
  left join public.shop_affiliates a on a.owner_id = g.owner_id and a.member_id = (select auth.uid())
  cross join lateral (
    select coalesce(sum(c.amount_vnd) filter (where c.status in ('paid', 'confirmed')), 0)::bigint as paid,
      count(*) filter (where c.status = 'pending' and c.available_at < now() - interval '7 days')::int as overdue,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at > now()), 0)::bigint as holding,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at <= now()), 0)::bigint as due,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'paid'), 0)::bigint as sent,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'confirmed'), 0)::bigint as received
    from public.shop_commissions c where c.owner_id = g.owner_id) t
  where (select auth.uid()) is not null and g.owner_id <> (select auth.uid()) and (x.open or a.id is not null)
  order by a.id is null, g.commission_pct desc limit 200
$fn$;
revoke execute on function public.affiliate_shops() from public, anon;
grant execute on function public.affiliate_shops() to authenticated;

-- Cửa hàng ghi nhận đã chuyển mọi khoản tới hạn cho một người
create or replace function public.pay_shop_commissions(p_member uuid, p_expected int, p_note text default null)
returns int language plpgsql security definer set search_path = '' as $fn$
declare
  v_ids bigint[];
  v_sum bigint;
  v_note text := left(nullif(btrim(p_note), ''), 300);
begin
  select array_agg(x.id), sum(x.amount_vnd) into v_ids, v_sum from (
    select id, amount_vnd from public.shop_commissions
     where owner_id = auth.uid() and member_id = p_member and status = 'pending' and available_at <= now() for update) x;
  if v_ids is null then
    raise exception 'Không có khoản nào tới hạn trả cho người này';
  end if;
  -- Có khoản mới tới hạn sau khi mở trang thì số tiền đã chuyển không còn khớp
  if v_sum is distinct from p_expected then
    raise exception 'Số tiền tới hạn vừa đổi thành %. Hãy kiểm tra lại rồi đánh dấu', public.vnd_text(v_sum);
  end if;
  update public.shop_commissions set status = 'paid', paid_at = now(), note = v_note where id = any (v_ids);
  perform public.notify(p_member, 'payment', format('%s báo đã chuyển hoa hồng %s', public.shop_name(auth.uid()), public.vnd_text(v_sum)), v_note, '/my/tiep-thi');
  return v_sum;
end $fn$;
revoke execute on function public.pay_shop_commissions(uuid, int, text) from public, anon;
grant execute on function public.pay_shop_commissions(uuid, int, text) to authenticated;

-- Người tiếp thị xác nhận đã nhận, hoặc báo chưa nhận (các khoản quay lại tới hạn)
create or replace function public.answer_shop_payment(p_owner uuid, p_received boolean)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  update public.shop_commissions
     set status = case when p_received then 'confirmed' else 'pending' end, paid_at = case when p_received then paid_at end
   where owner_id = p_owner and member_id = auth.uid() and status = 'paid';
  if not found then
    raise exception 'Không có khoản nào chờ bạn xác nhận';
  end if;
  if not p_received then
    perform public.notify(p_owner, 'payment', 'Người tiếp thị báo chưa nhận được hoa hồng',
      (select display_name from public.profiles where id = auth.uid()) || '. Hãy kiểm tra lại giao dịch.', '/my/cua-hang#hoa-hong');
  end if;
end $fn$;
revoke execute on function public.answer_shop_payment(uuid, boolean) from public, anon;
grant execute on function public.answer_shop_payment(uuid, boolean) to authenticated;

-- Cửa hàng huỷ hoa hồng khi khách trả hàng hoặc không nhận; người tiếp thị thấy lý do
create or replace function public.void_shop_commission(p_id bigint, p_reason text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_reason text := left(nullif(btrim(p_reason), ''), 300);
  v_member uuid;
begin
  if v_reason is null then
    raise exception 'Cần ghi lý do huỷ';
  end if;
  update public.shop_commissions set status = 'void', note = v_reason
   where id = p_id and owner_id = auth.uid() and status = 'pending' returning member_id into v_member;
  if not found then
    raise exception 'Khoản này đã trả hoặc đã huỷ';
  end if;
  perform public.notify(v_member, 'payment', 'Một khoản hoa hồng tiếp thị đã bị huỷ', v_reason, '/my/tiep-thi');
end $fn$;
revoke execute on function public.void_shop_commission(bigint, text) from public, anon;
grant execute on function public.void_shop_commission(bigint, text) to authenticated;

-- Ban quản trị theo dõi các cửa hàng Business
create or replace function public.admin_shops()
returns table (owner_id uuid, shop text, business_until timestamptz, affiliates int, orders int, due_vnd bigint, overdue_vnd bigint, paid_vnd bigint, voided int)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị';
  end if;
  return query select p.id, public.shop_name(p.id), p.business_until,
      (select count(*)::int from public.shop_affiliates a where a.owner_id = p.id), count(c.id)::int,
      coalesce(sum(c.amount_vnd) filter (where c.status = 'pending' and c.available_at <= now()), 0)::bigint,
      coalesce(sum(c.amount_vnd) filter (where c.status = 'pending' and c.available_at < now() - interval '7 days'), 0)::bigint,
      coalesce(sum(c.amount_vnd) filter (where c.status in ('paid', 'confirmed')), 0)::bigint,
      count(c.id) filter (where c.status = 'void')::int
    from public.profiles p left join public.shop_commissions c on c.owner_id = p.id
   where p.business_until is not null or c.id is not null
      or exists (select 1 from public.shop_programs g where g.owner_id = p.id) or exists (select 1 from public.shop_promos s where s.owner_id = p.id)
   group by p.id order by 7 desc, p.business_until desc nulls last limit 200;
end $fn$;
revoke execute on function public.admin_shops() from public, anon;
grant execute on function public.admin_shops() to authenticated;

notify pgrst, 'reload schema';
