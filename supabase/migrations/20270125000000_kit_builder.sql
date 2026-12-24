-- Hộp chọn bộ kit: bỏ những món đã có ở nhà, kèm bộ dụng cụ cơ bản, và đóng bộ kit cho công thức tự phối ở Phòng pha chế.
--   * p_exclude: mã các món không lấy. Món chưa bán hoặc hết hàng mà bỏ ra thì phần còn lại vẫn đặt được.
--   * p_formula: [{"id": "ing_…", "pct": 5}, …] thay cho p_recipe_id khi công thức chưa lưu.
--   * Trả trước bằng VIETQR thì được giảm phí gửi (kit_settings.vietqr_ship_discount_vnd), COD trả đủ phí.
--   * Dụng cụ: bốn món cơ bản, giống nhau ở mọi công thức, thay cho danh sách dụng cụ riêng của từng công thức.
-- Tham số mới đều có giá trị mặc định nên lời gọi cũ vẫn chạy.

alter table public.kit_orders add column left_out text[] not null default '{}';
comment on column public.kit_orders.left_out is 'Nguyên liệu của công thức mà người mua không lấy, để người đóng gói và người mua biết hộp thiếu gì';

alter table public.kit_settings add column vietqr_ship_discount_vnd integer not null default 10000 check (vietqr_ship_discount_vnd between 0 and 1000000);
comment on column public.kit_settings.vietqr_ship_discount_vnd is 'Giảm phí gửi cho đơn trả trước bằng VIETQR (đ). Không giảm quá phí gửi của đơn';

drop function public.kit_ship_fee(bigint);
-- Phí gửi thường; đơn VIETQR trừ thêm mức giảm, không xuống dưới 0
create function public.kit_ship_fee(p_goods_vnd bigint, p_payment_method text default 'COD') returns bigint
language sql stable security definer set search_path = '' as $fn$
  select case when p_goods_vnd >= free_ship_from_vnd then 0
              when p_payment_method = 'VIETQR' then greatest(ship_fee_vnd - vietqr_ship_discount_vnd, 0)
              else ship_fee_vnd end from public.kit_settings
$fn$;
revoke execute on function public.kit_ship_fee(bigint, text) from public, anon, authenticated;

create function public.kit_basic_equipment() returns table (id text, name_vi text)
language sql immutable set search_path = '' as $fn$
  values ('eq_beaker', 'Cốc đong chịu nhiệt'), ('eq_spatula', 'Que khuấy'), ('eq_ph_meter', 'Giấy quỳ pH'), ('eq_jars', 'Chai chiết')
$fn$;
revoke execute on function public.kit_basic_equipment() from public, anon, authenticated;

-- ---------------------------------------------------------------- Nguồn của bộ kit: công thức đã xuất bản, hoặc công thức tự phối
create function public.kit_formula(p_recipe_id text, p_formula jsonb) returns table (ingredient_id text, percentage numeric)
language sql stable security definer set search_path = '' as $fn$
  select t.ingredient_id, t.percentage from public.recipe_items t where p_formula is null and t.recipe_id = p_recipe_id
  union all
  select x.id, x.pct from jsonb_to_recordset(p_formula) as x(id text, pct numeric) where p_formula is not null
$fn$;
revoke execute on function public.kit_formula(text, jsonb) from public, anon, authenticated;

create function public.kit_source(p_recipe_id text, p_batch_size_gram numeric, p_formula jsonb)
returns public.recipes language plpgsql stable security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  if p_formula is null then
    return public.kit_recipe(p_recipe_id, p_batch_size_gram);
  end if;
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để mua bộ kit';
  end if;
  if p_batch_size_gram is null or p_batch_size_gram not between 10 and 5000 then
    raise exception 'Cỡ mẻ từ 10 g đến 5.000 g';
  end if;
  if p_recipe_id is not null or jsonb_typeof(p_formula) <> 'array' or jsonb_array_length(p_formula) not between 1 and 60 then
    raise exception 'Công thức tự phối chưa đúng';
  end if;
  if exists (select 1 from public.kit_formula(null, p_formula) x where x.percentage is null or x.percentage not between 0 and 100
               or not exists (select 1 from public.ingredients g where g.id = x.ingredient_id and g.status = 'approved'))
     or (select sum(x.percentage) from public.kit_formula(null, p_formula) x) > 100.5 then
    raise exception 'Công thức tự phối có nguyên liệu lạ hoặc tổng vượt 100%%';
  end if;
  r.title_vi := 'Công thức tự phối';
  return r;
end $fn$;
revoke execute on function public.kit_source(text, numeric, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- Các hàm cũ, thêm p_formula và p_exclude
drop function public.generate_recipe_kit(text, numeric, boolean);
drop function public.create_kit_order(text, numeric, text, text, text, text, text, boolean, text, bigint);
drop function public.kit_lines(text, numeric, boolean);
drop function public.kit_lock_stock(text, uuid[]);

-- Từng món của bộ kit. included: người mua có lấy món này. in_stock tính cả hàng của đơn VIETQR đã quá hạn giữ.
create function public.kit_lines(p_recipe_id text, p_batch_size_gram numeric, p_include_equipment boolean, p_formula jsonb, p_exclude text[])
returns table (item_kind text, item_id text, name_vi text, inci_name text, needed_gram numeric, pack_gram numeric, packs integer,
               unit_price_vnd numeric, line_total_vnd bigint, sellable boolean, in_stock boolean, included boolean)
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
      from public.kit_formula(p_recipe_id, p_formula) t
     where t.ingredient_id <> 'ing_aqua'
     group by t.ingredient_id
  ), ing as (
    select g.*, n.g as need_g, greatest(ceil(n.g / g.min_pack_gram), 1)::integer as n_packs,
           -- typical_use_max = 0: chất bị cấm hoặc không được tự pha
           g.price_per_gram is not null and g.min_pack_gram is not null and g.status = 'approved' and coalesce(g.typical_use_max, 1) > 0 as ok
      from need n join public.ingredients g on g.id = n.ingredient_id
  )
  select 'ingredient', i.id, i.name_vi, i.inci_name, round(i.need_g, 3), i.min_pack_gram, i.n_packs, i.price_per_gram,
         round(i.n_packs * i.min_pack_gram * i.price_per_gram)::bigint, i.ok,
         i.ok and i.stock_gram + coalesce(h.amount, 0) >= i.n_packs * i.min_pack_gram, i.id <> all (coalesce(p_exclude, '{}'))
    from ing i left join held h on h.ingredient_id = i.id
  union all
  -- Dụng cụ chưa có giá thì bỏ qua
  select 'equipment', e.id, b.name_vi, null, null, null, 1, e.price_vnd, e.price_vnd, true, e.stock_qty + coalesce(h.amount, 0) >= 1, e.id <> all (coalesce(p_exclude, '{}'))
    from public.kit_basic_equipment() b join public.equipment e on e.id = b.id left join held h on h.equipment_id = e.id
   where p_include_equipment and e.price_vnd is not null
$fn$;
revoke execute on function public.kit_lines(text, numeric, boolean, jsonb, text[]) from public, anon, authenticated;

-- Tổng tiền, available chỉ tính các món included; ship_fee_vnd và total_vnd là mức COD.
-- ship_fee_base_vnd, free_ship_from_vnd, vietqr_ship_discount_vnd: để trang tính lại phí gửi ngay khi người mua bỏ bớt món hoặc đổi cách trả.
create function public.generate_recipe_kit(p_recipe_id text, p_batch_size_gram numeric, p_include_equipment boolean default false,
  p_formula jsonb default null, p_exclude text[] default '{}')
returns jsonb language plpgsql stable security definer set search_path = '' as $fn$
declare
  r public.recipes := public.kit_source(p_recipe_id, p_batch_size_gram, p_formula);
  v_items jsonb;
  v_goods bigint;
  v_included integer;
  v_unpriced integer;
  v_short integer;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', l.item_kind, 'id', l.item_id, 'name_vi', l.name_vi, 'inci_name', l.inci_name,
           'needed_gram', trim_scale(l.needed_gram), 'pack_gram', trim_scale(l.pack_gram), 'packs', l.packs, 'packed_gram', trim_scale(l.packs * l.pack_gram),
           'unit_price_vnd', trim_scale(l.unit_price_vnd), 'line_total_vnd', l.line_total_vnd, 'sellable', l.sellable, 'in_stock', l.in_stock, 'included', l.included)
           order by l.item_kind desc, l.needed_gram desc, l.item_id), '[]'),
         sum(l.line_total_vnd) filter (where l.included), count(*) filter (where l.included),
         count(*) filter (where l.included and not l.sellable), count(*) filter (where l.included and l.sellable and not l.in_stock)
    into v_items, v_goods, v_included, v_unpriced, v_short
    from public.kit_lines(r.id, p_batch_size_gram, coalesce(p_include_equipment, false), p_formula, p_exclude) l;
  if v_included = 0 or v_unpriced > 0 then
    v_goods := null;
  end if;
  return jsonb_build_object(
    'recipe_id', r.id, 'recipe_title', r.title_vi, 'batch_size_gram', trim_scale(p_batch_size_gram),
    'items', v_items,
    'self_prepared', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name_vi', g.name_vi, 'needed_gram', trim_scale(round(x.g, 3)))), '[]')
                        from (select t.ingredient_id, sum(t.percentage) * p_batch_size_gram / 100 as g from public.kit_formula(p_recipe_id, p_formula) t
                               where t.ingredient_id = 'ing_aqua' group by 1) x
                        join public.ingredients g on g.id = x.ingredient_id),
    'goods_total_vnd', v_goods, 'ship_fee_vnd', case when v_goods is not null then public.kit_ship_fee(v_goods) end,
    'ship_fee_base_vnd', (select ship_fee_vnd from public.kit_settings), 'free_ship_from_vnd', (select free_ship_from_vnd from public.kit_settings),
    'vietqr_ship_discount_vnd', (select vietqr_ship_discount_vnd from public.kit_settings),
    'total_vnd', v_goods + public.kit_ship_fee(v_goods),
    'available', v_goods is not null and v_short = 0);
end $fn$;
revoke execute on function public.generate_recipe_kit(text, numeric, boolean, jsonb, text[]) from public, anon;
grant execute on function public.generate_recipe_kit(text, numeric, boolean, jsonb, text[]) to authenticated;

-- Khoá kho trong một lượt, luôn theo thứ tự mã, để hai đơn có chung nguyên liệu không khoá chéo nhau
create function public.kit_lock_stock(p_recipe_id text, p_orders uuid[], p_formula jsonb default null)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform 1 from public.ingredients
    where id in (select ingredient_id from public.kit_formula(p_recipe_id, p_formula)
                 union select ingredient_id from public.kit_order_items where order_id = any (p_orders))
    order by id for update;
  perform 1 from public.equipment
    where id in (select id from public.kit_basic_equipment()
                 union select equipment_id from public.kit_order_items where order_id = any (p_orders))
    order by id for update;
end $fn$;
revoke execute on function public.kit_lock_stock(text, uuid[], jsonb) from public, anon, authenticated;

create function public.create_kit_order(
  p_recipe_id text, p_batch_size_gram numeric, p_recipient text, p_phone text, p_province text, p_address text, p_payment_method text,
  p_include_equipment boolean default false, p_note text default null, p_expected_total_vnd bigint default null,
  p_formula jsonb default null, p_exclude text[] default '{}')
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes := public.kit_source(p_recipe_id, p_batch_size_gram, p_formula);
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
  perform public.kit_lock_stock(r.id, v_expired, p_formula);
  perform public.kit_move_stock(v_expired, 1);
  update public.kit_orders set status = 'CANCELLED', cancelled_at = now(), hold_until = null, updated_at = now() where id = any (v_expired);

  if (select count(*) from public.kit_orders where user_id = v_uid and status = 'PENDING_PAYMENT') >= s.max_open_orders then
    raise exception 'Bạn đang có % đơn chờ thanh toán. Hãy thanh toán hoặc huỷ bớt trước khi đặt thêm', s.max_open_orders;
  end if;

  -- Từ đây không ai khác đổi được kho của các món này cho tới khi đơn tạo xong
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment, p_formula, p_exclude) l where l.included and not l.sellable;
  if v_missing is not null then
    raise exception 'Chưa bán: %', v_missing;
  end if;
  select string_agg(l.name_vi, ', ' order by l.name_vi) into v_missing from public.kit_lines(r.id, p_batch_size_gram, v_equipment, p_formula, p_exclude) l where l.included and not l.in_stock;
  if v_missing is not null then
    raise exception 'Không đủ hàng: %', v_missing;
  end if;
  select sum(l.line_total_vnd) into v_goods from public.kit_lines(r.id, p_batch_size_gram, v_equipment, p_formula, p_exclude) l where l.included;
  if v_goods is null then
    raise exception 'Hãy chọn ít nhất một món';
  end if;
  if p_expected_total_vnd is not null and p_expected_total_vnd <> v_goods + public.kit_ship_fee(v_goods, p_payment_method) then
    raise exception 'Giá bộ kit vừa thay đổi. Hãy xem lại tổng tiền rồi đặt lại';
  end if;

  insert into public.kit_orders (user_id, recipe_id, recipe_title, batch_size_gram, includes_equipment, recipient, phone, province, address, note,
                                 goods_total_vnd, ship_fee_vnd, payment_method, hold_until, left_out)
  values (v_uid, r.id, r.title_vi, p_batch_size_gram, v_equipment, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''),
          v_goods, public.kit_ship_fee(v_goods, p_payment_method), p_payment_method, case when p_payment_method = 'VIETQR' then now() + make_interval(hours => s.hold_hours) end,
          coalesce((select array_agg(l.name_vi order by l.needed_gram desc) from public.kit_lines(r.id, p_batch_size_gram, false, p_formula, p_exclude) l where not l.included), '{}'))
  returning * into o;
  insert into public.kit_order_items (order_id, item_kind, ingredient_id, equipment_id, name_vi, needed_gram, pack_gram, packs, unit_price_vnd, line_total_vnd)
  select o.id, l.item_kind, case when l.item_kind = 'ingredient' then l.item_id end, case when l.item_kind = 'equipment' then l.item_id end,
         l.name_vi, l.needed_gram, l.pack_gram, l.packs, l.unit_price_vnd, l.line_total_vnd
    from public.kit_lines(r.id, p_batch_size_gram, v_equipment, p_formula, p_exclude) l where l.included;
  perform public.kit_move_stock(array[o.id], -1);

  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đơn bộ kit mới %s', o.payment_code), format('%s, mẻ %s g, %s đ, %s', o.recipe_title, trim_scale(o.batch_size_gram), o.total_vnd, o.payment_method), '/admin/bo-kit#don-' || o.id);
  end loop;
  return o;
end $fn$;
revoke execute on function public.create_kit_order(text, numeric, text, text, text, text, text, boolean, text, bigint, jsonb, text[]) from public, anon;
grant execute on function public.create_kit_order(text, numeric, text, text, text, text, text, boolean, text, bigint, jsonb, text[]) to authenticated;

-- Trang nhập giá: dụng cụ chỉ còn bốn món của bộ cơ bản
create or replace function public.kit_catalog(p_kind text, p_show text default 'dang-dung', p_q text default null, p_limit integer default 40, p_offset integer default 0)
returns table (item_id text, name_vi text, inci_name text, price_vnd numeric, pack_gram numeric, stock numeric, recipes integer, total bigint)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được danh sách này';
  end if;
  return query
  with pub as (
    select r.id from public.recipes r where r.status = 'published' and r.visibility in ('public', 'premium')
  ), used as (
    select t.ingredient_id as id, count(distinct t.recipe_id)::integer as n from public.recipe_items t join pub on pub.id = t.recipe_id where p_kind = 'ingredient' group by 1
    union all
    select b.id, (select count(*)::integer from public.recipe_equipment q join pub on pub.id = q.recipe_id where q.equipment_id = b.id) from public.kit_basic_equipment() b where p_kind = 'equipment'
  ), item as (
    select g.id, g.name_vi, g.inci_name, g.price_per_gram as price, g.min_pack_gram as pack, g.stock_gram as stock from public.ingredients g
     where p_kind = 'ingredient' and g.status = 'approved' and g.id <> 'ing_aqua' and coalesce(g.typical_use_max, 1) > 0
    union all
    select e.id, b.name_vi, null, e.price_vnd, null, e.stock_qty from public.kit_basic_equipment() b join public.equipment e on e.id = b.id where p_kind = 'equipment'
  )
  select i.id, i.name_vi, i.inci_name, i.price, i.pack, i.stock, coalesce(u.n, 0), count(*) over ()
    from item i left join used u on u.id = i.id
   where case p_show
           when 'tat-ca' then true
           when 'dang-ban' then i.price is not null
           when 'het' then i.price is not null and i.stock < coalesce(i.pack, 1)
           when 'chua-gia' then (u.n > 0 or p_kind = 'equipment') and i.price is null
           else u.n > 0 or p_kind = 'equipment' end
     and strpos(public.vn_fold(concat_ws(' ', i.name_vi, i.inci_name)), public.vn_fold(btrim(coalesce(p_q, '')))) > 0
   order by coalesce(u.n, 0) desc, i.name_vi, i.id
   limit least(p_limit, 100) offset greatest(p_offset, 0);
end $fn$;

-- Mọi nguyên liệu của công thức đã có giá chưa. Khách cũng gọi được để thấy nút mua, vì chỉ trả lời có hoặc không, không lộ thành phần.
create function public.kit_sellable(p_recipe_id text) returns boolean
language sql stable security definer set search_path = '' as $fn$
  select coalesce(bool_and(g.price_per_gram is not null and g.min_pack_gram is not null and g.status = 'approved' and coalesce(g.typical_use_max, 1) > 0), false)
    from public.recipes r join public.recipe_items t on t.recipe_id = r.id join public.ingredients g on g.id = t.ingredient_id
   where r.id = p_recipe_id and r.status = 'published' and r.visibility in ('public', 'premium') and t.ingredient_id <> 'ing_aqua'
$fn$;
revoke execute on function public.kit_sellable(text) from public;
grant execute on function public.kit_sellable(text) to anon, authenticated;
