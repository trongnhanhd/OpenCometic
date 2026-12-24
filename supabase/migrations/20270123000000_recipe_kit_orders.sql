-- Bộ kit do OpenCosmetic tự đóng gói, dựng từ bất kỳ công thức đã xuất bản nào theo cỡ mẻ người mua chọn.
-- Khác recipe_kits / kit_requests: đó là bộ kit thành viên tự đăng bán, giữ nguyên.
--   * Giá, quy cách và tồn kho nằm ngay ở ingredients, equipment. Chưa có giá hoặc quy cách thì chưa bán.
--     Quyền ghi theo quyền sẵn có của hai bảng: chỉ quản trị viên.
--   * generate_recipe_kit(): báo giá, không giữ hàng. create_kit_order(): khoá dòng, kiểm tra lại tồn kho, trừ kho, tạo đơn.
--     Giá luôn tính trong CSDL, không nhận giá từ trình duyệt.
--   * Đơn VIETQR giữ hàng có hạn (kit_settings.hold_hours). Quá hạn thì hàng được tính là còn ngay trong báo giá,
--     và lần đặt tiếp theo trả hẳn về kho, nên không cần tác vụ chạy nền.
--   * Thêm trạng thái CANCELLED: không có thì hàng của đơn bỏ dở bị giữ mãi.

-- ---------------------------------------------------------------- Giá, quy cách, tồn kho
alter table public.ingredients
  add column price_per_gram numeric(12,2) check (price_per_gram > 0 and price_per_gram <= 1000000),
  add column min_pack_gram  numeric(9,2)  check (min_pack_gram > 0 and min_pack_gram <= 5000),
  add column stock_gram     numeric(12,2) not null default 0 check (stock_gram >= 0);
comment on column public.ingredients.price_per_gram is 'Giá bán lẻ mỗi gram khi đóng bộ kit (đ). Trống: chưa bán';
comment on column public.ingredients.min_pack_gram is 'Gói nhỏ nhất (g). Lượng cần được làm tròn lên bội số của gói. Trống: chưa bán';
comment on column public.ingredients.stock_gram is 'Tồn kho còn bán được (g), đã trừ hàng của đơn chưa huỷ';

alter table public.equipment
  add column price_vnd integer check (price_vnd > 0 and price_vnd <= 100000000),
  add column stock_qty integer not null default 0 check (stock_qty >= 0);
comment on column public.equipment.price_vnd is 'Giá bán một món kèm bộ kit (đ). Trống: chưa bán';

create table public.kit_settings (
  id                 boolean primary key default true check (id),
  ship_fee_vnd       integer not null default 30000 check (ship_fee_vnd between 0 and 1000000),
  free_ship_from_vnd integer check (free_ship_from_vnd > 0),               -- trống: không miễn phí ship
  hold_hours         integer not null default 24 check (hold_hours between 1 and 168),
  max_open_orders    integer not null default 3 check (max_open_orders between 1 and 50)
);
insert into public.kit_settings default values;
alter table public.kit_settings enable row level security;
create policy kit_settings_read on public.kit_settings for select using (true);
create policy kit_settings_update on public.kit_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.kit_settings from anon, authenticated;
grant select on public.kit_settings to anon, authenticated;
grant update on public.kit_settings to authenticated;

-- ---------------------------------------------------------------- Đơn hàng
create table public.kit_orders (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid references public.profiles(id) on delete set null,
  recipe_id          text references public.recipes(id) on delete set null,
  recipe_title       text not null,                                        -- giữ tên lúc đặt
  batch_size_gram    numeric(9,2) not null check (batch_size_gram > 0),
  includes_equipment boolean not null default false,
  recipient          text check (char_length(recipient) between 2 and 80),
  phone              text check (phone ~ '^0([35789][0-9]{8}|2[0-9]{9})$'),
  province           text references public.vn_provinces(code),
  address            text check (char_length(address) between 5 and 300),
  note               text check (char_length(note) <= 500),
  goods_total_vnd    bigint not null check (goods_total_vnd > 0),
  ship_fee_vnd       bigint not null check (ship_fee_vnd >= 0),
  total_vnd          bigint generated always as (goods_total_vnd + ship_fee_vnd) stored,
  payment_method     text not null check (payment_method in ('VIETQR', 'COD')),
  payment_code       text not null unique default 'KT' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  status             text not null default 'PENDING_PAYMENT' check (status in ('PENDING_PAYMENT', 'PAID', 'SHIPPING', 'COMPLETED', 'CANCELLED')),
  hold_until         timestamptz,                                          -- chỉ đơn VIETQR chưa trả tiền
  tracking_code      text check (char_length(tracking_code) <= 80),
  paid_at            timestamptz,
  shipped_at         timestamptz,
  completed_at       timestamptz,
  cancelled_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- Tài khoản đã xoá thì thông tin người nhận cũng bị xoá, chỉ còn số tiền để đối chiếu sổ sách
  check (user_id is null or (recipient is not null and phone is not null and province is not null and address is not null))
);
create index kit_orders_user_idx on public.kit_orders (user_id, created_at desc);
create index kit_orders_status_idx on public.kit_orders (status, created_at desc);
create index kit_orders_hold_idx on public.kit_orders (hold_until) where status = 'PENDING_PAYMENT';
create index kit_orders_recipe_id_fk_idx on public.kit_orders (recipe_id);
create index kit_orders_province_fk_idx on public.kit_orders (province);

-- Tên, quy cách và giá chốt lúc đặt; quản trị viên đổi giá sau không ảnh hưởng đơn
create table public.kit_order_items (
  id             bigint generated always as identity primary key,
  order_id       uuid not null references public.kit_orders(id) on delete cascade,
  item_kind      text not null check (item_kind in ('ingredient', 'equipment')),
  ingredient_id  text references public.ingredients(id),
  equipment_id   text references public.equipment(id),
  name_vi        text not null,
  needed_gram    numeric(12,3) check (needed_gram >= 0),                   -- lượng công thức cần; 0 là thêm từng chút (chỉnh pH)
  pack_gram      numeric(9,2) check (pack_gram > 0),
  packs          integer not null check (packs > 0),                       -- số gói; dụng cụ là số món
  unit_price_vnd numeric(12,2) not null check (unit_price_vnd > 0),        -- mỗi gram; dụng cụ là mỗi món
  line_total_vnd bigint not null check (line_total_vnd >= 0),
  check (case item_kind
           when 'ingredient' then ingredient_id is not null and equipment_id is null and needed_gram is not null and pack_gram is not null
           else equipment_id is not null and ingredient_id is null end)
);
create index kit_order_items_order_idx on public.kit_order_items (order_id);
create index kit_order_items_ingredient_id_fk_idx on public.kit_order_items (ingredient_id);
create index kit_order_items_equipment_id_fk_idx on public.kit_order_items (equipment_id);

-- Người mua thấy đơn của mình, quản trị viên thấy mọi đơn. Không ai ghi thẳng: mọi thay đổi đi qua hàm để kho luôn khớp.
alter table public.kit_orders enable row level security;
alter table public.kit_order_items enable row level security;
create policy kit_orders_read on public.kit_orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy kit_order_items_read on public.kit_order_items for select to authenticated
  using (exists (select 1 from public.kit_orders o where o.id = kit_order_items.order_id));
revoke all on public.kit_orders, public.kit_order_items from anon, authenticated;
grant select on public.kit_orders, public.kit_order_items to authenticated;

-- ---------------------------------------------------------------- Dựng bộ kit
-- Công thức mà người đang đăng nhập được mua thành bộ kit: đã xuất bản, và xem được bảng thành phần
create function public.kit_recipe(p_recipe_id text, p_batch_size_gram numeric)
returns public.recipes language plpgsql stable security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để mua bộ kit';
  end if;
  if p_batch_size_gram is null or p_batch_size_gram not between 10 and 5000 then
    raise exception 'Cỡ mẻ từ 10 g đến 5.000 g';
  end if;
  select * into r from public.recipes where id = p_recipe_id and status = 'published';
  if r.id is null or not (r.visibility = 'public' or r.author_id is not distinct from auth.uid() or public.is_staff()
       or (r.visibility = 'premium' and public.is_premium())
       or (r.visibility = 'exclusive' and r.exclusive_for is not distinct from auth.uid())) then
    raise exception 'Không tìm thấy công thức, hoặc công thức này cần gói Pro';
  end if;
  return r;
end $fn$;
revoke execute on function public.kit_recipe(text, numeric) from public, anon, authenticated;

-- Từng món của bộ kit. in_stock tính cả hàng của đơn VIETQR đã quá hạn giữ.
create function public.kit_lines(p_recipe_id text, p_batch_size_gram numeric, p_include_equipment boolean)
returns table (item_kind text, item_id text, name_vi text, inci_name text, needed_gram numeric, pack_gram numeric, packs integer,
               unit_price_vnd numeric, line_total_vnd bigint, sellable boolean, in_stock boolean)
language sql stable security definer set search_path = '' as $fn$
  with held as (
    select i.ingredient_id, i.equipment_id, sum(i.packs * coalesce(i.pack_gram, 1)) as amount
      from public.kit_orders o join public.kit_order_items i on i.order_id = o.id
     where o.status = 'PENDING_PAYMENT' and o.hold_until < now()
     group by i.ingredient_id, i.equipment_id
  ), need as (
    -- Một chất có thể nằm ở nhiều pha: gộp lại rồi mới làm tròn. Nước cất người làm tự chuẩn bị, như ở Phòng pha chế.
    -- Chất ghi 0% (axit citric để chỉnh pH) vẫn cần khi làm, nên kèm một gói nhỏ nhất.
    select t.ingredient_id, sum(t.percentage) * p_batch_size_gram / 100 as g
      from public.recipe_items t
     where t.recipe_id = p_recipe_id and t.ingredient_id <> 'ing_aqua'
     group by t.ingredient_id
  ), ing as (
    select g.*, n.g as need_g, greatest(ceil(n.g / g.min_pack_gram), 1)::integer as n_packs,
           -- typical_use_max = 0: chất bị cấm hoặc không được tự pha
           g.price_per_gram is not null and g.min_pack_gram is not null and g.status = 'approved' and coalesce(g.typical_use_max, 1) > 0 as ok
      from need n join public.ingredients g on g.id = n.ingredient_id
  )
  select 'ingredient', i.id, i.name_vi, i.inci_name, round(i.need_g, 3), i.min_pack_gram, i.n_packs, i.price_per_gram,
         round(i.n_packs * i.min_pack_gram * i.price_per_gram)::bigint, i.ok,
         i.ok and i.stock_gram + coalesce(h.amount, 0) >= i.n_packs * i.min_pack_gram
    from ing i left join held h on h.ingredient_id = i.id
  union all
  -- Dụng cụ chưa bán thì bỏ qua, không chặn cả bộ kit
  select 'equipment', e.id, e.name_vi, null, null, null, 1, e.price_vnd, e.price_vnd, true, e.stock_qty + coalesce(h.amount, 0) >= 1
    from public.recipe_equipment r join public.equipment e on e.id = r.equipment_id left join held h on h.equipment_id = e.id
   where p_include_equipment and r.recipe_id = p_recipe_id and e.price_vnd is not null
$fn$;
revoke execute on function public.kit_lines(text, numeric, boolean) from public, anon, authenticated;

create function public.kit_ship_fee(p_goods_vnd bigint) returns bigint
language sql stable security definer set search_path = '' as $fn$
  select case when p_goods_vnd >= free_ship_from_vnd then 0 else ship_fee_vnd end from public.kit_settings
$fn$;
revoke execute on function public.kit_ship_fee(bigint) from public, anon, authenticated;

/* Báo giá bộ kit. Ví dụ một dòng: cần 0,5 g Vitamin E, gói 5 g, giá 2.000 đ/g:
   {"kind": "ingredient", "id": "ing_…", "needed_gram": 0.5, "pack_gram": 5, "packs": 1, "packed_gram": 5, "line_total_vnd": 10000, "in_stock": true, …}
   available = đặt được ngay. Còn món chưa có giá thì các tổng tiền là null, để không ai hiểu nhầm là giá cả bộ.
   Cần đăng nhập, vì lượng gam cho biết tỷ lệ của công thức. */
create function public.generate_recipe_kit(p_recipe_id text, p_batch_size_gram numeric, p_include_equipment boolean default false)
returns jsonb language plpgsql stable security definer set search_path = '' as $fn$
declare
  r public.recipes := public.kit_recipe(p_recipe_id, p_batch_size_gram);
  v_items jsonb;
  v_goods bigint;
  v_ingredients integer;
  v_unpriced integer;
  v_short integer;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', l.item_kind, 'id', l.item_id, 'name_vi', l.name_vi, 'inci_name', l.inci_name,
           'needed_gram', trim_scale(l.needed_gram), 'pack_gram', trim_scale(l.pack_gram), 'packs', l.packs, 'packed_gram', trim_scale(l.packs * l.pack_gram),
           'unit_price_vnd', trim_scale(l.unit_price_vnd), 'line_total_vnd', l.line_total_vnd, 'sellable', l.sellable, 'in_stock', l.in_stock)
           order by l.item_kind desc, l.needed_gram desc, l.item_id), '[]'),
         sum(l.line_total_vnd), count(*) filter (where l.item_kind = 'ingredient'),
         count(*) filter (where not l.sellable), count(*) filter (where l.sellable and not l.in_stock)
    into v_items, v_goods, v_ingredients, v_unpriced, v_short
    from public.kit_lines(r.id, p_batch_size_gram, coalesce(p_include_equipment, false)) l;
  if v_ingredients = 0 or v_unpriced > 0 then
    v_goods := null;
  end if;
  return jsonb_build_object(
    'recipe_id', r.id, 'recipe_title', r.title_vi, 'batch_size_gram', trim_scale(p_batch_size_gram),
    'items', v_items,
    'self_prepared', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name_vi', g.name_vi, 'needed_gram', trim_scale(round(x.g, 3)))), '[]')
                        from (select t.ingredient_id, sum(t.percentage) * p_batch_size_gram / 100 as g from public.recipe_items t
                               where t.recipe_id = r.id and t.ingredient_id = 'ing_aqua' group by 1) x
                        join public.ingredients g on g.id = x.ingredient_id),
    'goods_total_vnd', v_goods, 'ship_fee_vnd', case when v_goods is not null then public.kit_ship_fee(v_goods) end,
    'total_vnd', v_goods + public.kit_ship_fee(v_goods),
    'available', v_goods is not null and v_short = 0);
end $fn$;
revoke execute on function public.generate_recipe_kit(text, numeric, boolean) from public, anon;
grant execute on function public.generate_recipe_kit(text, numeric, boolean) to authenticated;

-- ---------------------------------------------------------------- Kho
-- Khoá mọi dòng kho của một công thức và của các đơn sắp trả hàng, trong một lượt và luôn theo thứ tự mã:
-- hai đơn có chung nguyên liệu chỉ chờ nhau, không khoá chéo nhau.
create function public.kit_lock_stock(p_recipe_id text, p_orders uuid[])
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform 1 from public.ingredients
    where id in (select ingredient_id from public.recipe_items where recipe_id = p_recipe_id
                 union select ingredient_id from public.kit_order_items where order_id = any (p_orders))
    order by id for update;
  perform 1 from public.equipment
    where id in (select equipment_id from public.recipe_equipment where recipe_id = p_recipe_id
                 union select equipment_id from public.kit_order_items where order_id = any (p_orders))
    order by id for update;
end $fn$;
revoke execute on function public.kit_lock_stock(text, uuid[]) from public, anon, authenticated;

-- Trừ (p_sign = -1) hoặc trả (+1) kho theo các dòng của đơn. Gọi sau kit_lock_stock().
create function public.kit_move_stock(p_orders uuid[], p_sign integer)
returns void language sql security definer set search_path = '' as $fn$
  update public.ingredients g set stock_gram = g.stock_gram + p_sign * x.amount
    from (select ingredient_id, sum(packs * pack_gram) as amount from public.kit_order_items where order_id = any (p_orders) and ingredient_id is not null group by 1) x
   where g.id = x.ingredient_id;
  update public.equipment e set stock_qty = e.stock_qty + p_sign * x.amount
    from (select equipment_id, sum(packs)::integer as amount from public.kit_order_items where order_id = any (p_orders) and equipment_id is not null group by 1) x
   where e.id = x.equipment_id;
$fn$;
revoke execute on function public.kit_move_stock(uuid[], integer) from public, anon, authenticated;

-- ---------------------------------------------------------------- Tạo đơn
-- Cả hàm chạy trong một giao dịch: lỗi ở bất kỳ bước nào thì không có đơn và kho không đổi.
-- p_expected_total_vnd: tổng tiền người mua vừa thấy; giá đã đổi thì báo lại thay vì lặng lẽ tính giá mới.
create function public.create_kit_order(
  p_recipe_id text, p_batch_size_gram numeric, p_recipient text, p_phone text, p_province text, p_address text, p_payment_method text,
  p_include_equipment boolean default false, p_note text default null, p_expected_total_vnd bigint default null)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes := public.kit_recipe(p_recipe_id, p_batch_size_gram);
  s public.kit_settings;
  o public.kit_orders;
  v_uid uuid := auth.uid();
  v_equipment boolean := coalesce(p_include_equipment, false);
  v_phone text := regexp_replace(regexp_replace(coalesce(p_phone, ''), '[\s.()-]', '', 'g'), '^\+?84', '0');
  v_expired uuid[];
  v_goods bigint;
  v_missing text;
  a uuid;
begin
  if p_payment_method is null or p_payment_method not in ('VIETQR', 'COD') then
    raise exception 'Chọn cách thanh toán: VIETQR hoặc COD';
  end if;
  if char_length(btrim(coalesce(p_recipient, ''))) not between 2 and 80 then
    raise exception 'Tên người nhận dài từ 2 đến 80 ký tự';
  end if;
  if v_phone !~ '^0([35789][0-9]{8}|2[0-9]{9})$' then
    raise exception 'Số điện thoại Việt Nam chưa đúng';
  end if;
  if char_length(btrim(coalesce(p_address, ''))) not between 5 and 300 or not exists (select 1 from public.vn_provinces where code = p_province) then
    raise exception 'Cần chọn tỉnh, thành và ghi địa chỉ giao hàng ở Việt Nam';
  end if;
  select * into s from public.kit_settings;

  -- Bấm đặt hai lần liền nhau: lượt sau chờ lượt trước rồi mới đếm số đơn
  perform pg_advisory_xact_lock(hashtextextended('kit_order:' || v_uid, 0));

  -- Trả hàng của các đơn VIETQR quá hạn. Khoá đơn trước, kho sau, giống update_kit_order().
  select coalesce(array_agg(x.id), '{}') into v_expired from (
    select id from public.kit_orders where status = 'PENDING_PAYMENT' and hold_until < now() order by id for update) x;
  perform public.kit_lock_stock(r.id, v_expired);
  perform public.kit_move_stock(v_expired, 1);
  update public.kit_orders set status = 'CANCELLED', cancelled_at = now(), hold_until = null, updated_at = now() where id = any (v_expired);

  if (select count(*) from public.kit_orders where user_id = v_uid and status = 'PENDING_PAYMENT') >= s.max_open_orders then
    raise exception 'Bạn đang có % đơn chờ thanh toán. Hãy thanh toán hoặc huỷ bớt trước khi đặt thêm', s.max_open_orders;
  end if;

  -- Từ đây không ai khác đổi được kho của các món này cho tới khi đơn tạo xong
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l where not l.sellable;
  if v_missing is not null then
    raise exception 'Chưa bán: %', v_missing;
  end if;
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l where not l.in_stock;
  if v_missing is not null then
    raise exception 'Không đủ hàng: %', v_missing;
  end if;
  select sum(l.line_total_vnd) into v_goods from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l having bool_or(l.item_kind = 'ingredient');
  if v_goods is null then
    raise exception 'Công thức này chưa có nguyên liệu nào để đóng bộ kit';
  end if;
  if p_expected_total_vnd is not null and p_expected_total_vnd <> v_goods + public.kit_ship_fee(v_goods) then
    raise exception 'Giá bộ kit vừa thay đổi. Hãy xem lại tổng tiền rồi đặt lại';
  end if;

  insert into public.kit_orders (user_id, recipe_id, recipe_title, batch_size_gram, includes_equipment, recipient, phone, province, address, note,
                                 goods_total_vnd, ship_fee_vnd, payment_method, hold_until)
  values (v_uid, r.id, r.title_vi, p_batch_size_gram, v_equipment, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''),
          v_goods, public.kit_ship_fee(v_goods), p_payment_method, case when p_payment_method = 'VIETQR' then now() + make_interval(hours => s.hold_hours) end)
  returning * into o;
  insert into public.kit_order_items (order_id, item_kind, ingredient_id, equipment_id, name_vi, needed_gram, pack_gram, packs, unit_price_vnd, line_total_vnd)
  select o.id, l.item_kind, case when l.item_kind = 'ingredient' then l.item_id end, case when l.item_kind = 'equipment' then l.item_id end,
         l.name_vi, l.needed_gram, l.pack_gram, l.packs, l.unit_price_vnd, l.line_total_vnd
    from public.kit_lines(r.id, p_batch_size_gram, v_equipment) l;
  perform public.kit_move_stock(array[o.id], -1);

  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đơn bộ kit mới %s', o.payment_code), format('%s, mẻ %s g, %s đ, %s', o.recipe_title, trim_scale(o.batch_size_gram), o.total_vnd, o.payment_method), null);
  end loop;
  return o;
end $fn$;
revoke execute on function public.create_kit_order(text, numeric, text, text, text, text, text, boolean, text, bigint) from public, anon;
grant execute on function public.create_kit_order(text, numeric, text, text, text, text, text, boolean, text, bigint) to authenticated;

-- ---------------------------------------------------------------- Đổi trạng thái
-- Quản trị viên: PENDING_PAYMENT → PAID (chỉ VIETQR) → SHIPPING → COMPLETED; đơn COD đi thẳng PENDING_PAYMENT → SHIPPING.
-- CANCELLED trả hàng về kho: người mua huỷ được khi chưa trả tiền, quản trị viên huỷ được tới trước khi hoàn tất. Hoàn tiền làm ngoài hệ thống.
create function public.update_kit_order(p_id uuid, p_status text, p_tracking_code text default null)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  o public.kit_orders;
  v_admin boolean := public.is_admin();
begin
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null or auth.uid() is null or not (v_admin or o.user_id is not distinct from auth.uid()) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if p_status = 'CANCELLED' then
    if not (o.status = 'PENDING_PAYMENT' or v_admin and o.status in ('PAID', 'SHIPPING')) then
      raise exception 'Đơn này không huỷ được nữa';
    end if;
    perform public.kit_lock_stock(null, array[o.id]);
    perform public.kit_move_stock(array[o.id], 1);
  elsif not v_admin then
    raise exception 'Chỉ quản trị viên đổi được trạng thái này';
  elsif not coalesce(case p_status
      when 'PAID' then o.status = 'PENDING_PAYMENT' and o.payment_method = 'VIETQR'
      when 'SHIPPING' then o.status = 'PAID' or o.status = 'PENDING_PAYMENT' and o.payment_method = 'COD'
      when 'COMPLETED' then o.status = 'SHIPPING' end, false) then
    raise exception 'Không chuyển được đơn từ % sang %', o.status, p_status;
  end if;
  update public.kit_orders set
    status = p_status, hold_until = null, updated_at = now(),
    tracking_code = coalesce(nullif(btrim(p_tracking_code), ''), tracking_code),
    -- Đơn COD thu tiền lúc giao
    paid_at = case when p_status = 'PAID' or p_status = 'COMPLETED' and payment_method = 'COD' then now() else paid_at end,
    shipped_at = case when p_status = 'SHIPPING' then now() else shipped_at end,
    completed_at = case when p_status = 'COMPLETED' then now() else completed_at end,
    cancelled_at = case when p_status = 'CANCELLED' then now() else cancelled_at end
  where id = o.id returning * into o;
  perform public.notify(o.user_id, 'payment', format(case p_status
      when 'PAID' then 'Đã nhận thanh toán đơn bộ kit %s'
      when 'SHIPPING' then 'Đơn bộ kit %s đã được gửi'
      when 'COMPLETED' then 'Đơn bộ kit %s đã hoàn tất'
      else 'Đơn bộ kit %s đã huỷ' end, o.payment_code),
    concat_ws('. ', o.recipe_title, case when p_status = 'SHIPPING' then 'Mã vận đơn: ' || o.tracking_code end), null);
  return o;
end $fn$;
revoke execute on function public.update_kit_order(uuid, text, text) from public, anon;
grant execute on function public.update_kit_order(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------- Xoá tài khoản
-- Xoá thông tin người nhận, giữ số tiền. Đơn chưa trả tiền thì huỷ và trả hàng về kho.
create function public.kit_orders_scrub()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.recipient := null;
  new.phone := null;
  new.province := null;
  new.address := null;
  new.note := null;
  if new.status = 'PENDING_PAYMENT' then
    perform public.kit_lock_stock(null, array[new.id]);
    perform public.kit_move_stock(array[new.id], 1);
    new.status := 'CANCELLED';
    new.hold_until := null;
    new.cancelled_at := now();
  end if;
  return new;
end $fn$;
revoke execute on function public.kit_orders_scrub() from public, anon, authenticated;
create trigger kit_orders_scrub before update of user_id on public.kit_orders
  for each row when (old.user_id is not null and new.user_id is null) execute function public.kit_orders_scrub();

-- Như cũ, thêm một điều kiện: còn đơn bộ kit đã trả tiền hoặc đang giao thì chưa xoá được, vì xoá là mất địa chỉ giao hàng
CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để xoá tài khoản';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin')
     and not exists (select 1 from public.profiles where role = 'admin' and id <> v_uid) then
    raise exception 'Bạn là quản trị viên cuối cùng. Hãy chỉ định một quản trị viên khác trước khi xoá tài khoản';
  end if;
  if exists (select 1 from public.custom_requests where member_id = v_uid and status in ('paid', 'in_progress')) then
    raise exception 'Bạn còn yêu cầu công thức độc quyền đã thanh toán hoặc đang thực hiện. Hãy chờ nhận công thức hoặc liên hệ ban quản trị trước khi xoá tài khoản';
  end if;

  if exists (select 1 from public.shop_commissions where owner_id = v_uid and member_id is not null and status = 'pending') then
    raise exception 'Bạn còn hoa hồng chưa trả cho người tiếp thị. Hãy trả hoặc huỷ có lý do trước khi xoá tài khoản';
  end if;

  if exists (select 1 from public.kit_disputes d join public.kit_requests r on r.id = d.order_id where d.status = 'open' and public.kit_seller(r.kit_id) = v_uid) then
    raise exception 'Bạn còn khiếu nại đơn bộ kit chưa giải quyết. Hãy trả lời người mua và chờ kết quả trước khi xoá tài khoản';
  end if;

  if exists (select 1 from public.kit_orders where user_id = v_uid and status in ('PAID', 'SHIPPING')) then
    raise exception 'Bạn còn đơn bộ kit đã thanh toán hoặc đang giao. Hãy chờ nhận hàng hoặc liên hệ ban quản trị trước khi xoá tài khoản';
  end if;

  -- Công thức chưa chia sẻ công khai là dữ liệu riêng: xoá hẳn
  delete from public.recipes where author_id = v_uid and status not in ('published', 'archived');
  delete from auth.users where id = v_uid;
end $function$;
