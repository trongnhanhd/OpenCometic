-- Bảng điều khiển quản trị: cộng trừ kho tại chỗ, sửa mã vận đơn sau khi gửi, tổng lượt bấm link mua, lọc món sắp hết.

-- Cộng hoặc trừ tồn kho của một nguyên liệu. Nhận phần chênh thay vì số mới, nên đơn vừa lấy hàng xen giữa không bị ghi đè.
create function public.adjust_ingredient_stock(p_id text, p_delta numeric)
returns numeric
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_stock numeric;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên sửa được tồn kho' using errcode = '42501';
  end if;
  if p_delta is null or abs(p_delta) > 1000000 then
    raise exception 'Mỗi lần nhập hoặc xuất tối đa 1.000.000 g';
  end if;
  select stock_gram + round(p_delta, 2) into v_stock from public.ingredients where id = p_id and id <> 'ing_aqua' and status = 'approved' for update;
  if v_stock is null then
    raise exception 'Không tìm thấy nguyên liệu này trong thư viện';
  end if;
  if v_stock < 0 then
    raise exception 'Kho không đủ để trừ, có thể vừa có đơn lấy hàng';
  end if;
  update public.ingredients set stock_gram = v_stock where id = p_id;
  return v_stock;
end $$;
revoke execute on function public.adjust_ingredient_stock(text, numeric) from public, anon;
grant execute on function public.adjust_ingredient_stock(text, numeric) to authenticated;

-- Thêm hoặc sửa mã vận đơn khi hàng đã gửi; người mua được báo khi mã đổi
create function public.set_kit_tracking(p_id uuid, p_code text)
returns text
language plpgsql
security definer
set search_path to ''
as $$
declare
  o public.kit_orders;
  v_code text := nullif(btrim(regexp_replace(coalesce(p_code, ''), '\s+', ' ', 'g')), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên sửa được mã vận đơn' using errcode = '42501';
  end if;
  if char_length(v_code) > 80 then
    raise exception 'Mã vận đơn tối đa 80 ký tự';
  end if;
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status <> 'SHIPPING' then
    raise exception 'Chỉ sửa mã vận đơn khi đơn đang giao';
  end if;
  if o.tracking_code is distinct from v_code then
    update public.kit_orders set tracking_code = v_code, updated_at = now() where id = o.id;
    if v_code is not null then
      perform public.notify(o.user_id, 'payment', format('Mã vận đơn của đơn %s', o.payment_code), concat_ws('. ', o.recipe_title, 'Mã vận đơn: ' || v_code), '/my/orders/' || o.id);
    end if;
  end if;
  return v_code;
end $$;
revoke execute on function public.set_kit_tracking(uuid, text) from public, anon;
grant execute on function public.set_kit_tracking(uuid, text) to authenticated;

-- Thêm bộ lọc 'sap-het': món đang bán còn dưới 200 g, cùng mức với cảnh báo ở trang tổng quan
CREATE OR REPLACE FUNCTION public.kit_catalog(p_kind text, p_show text DEFAULT 'dang-dung'::text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS TABLE(item_id text, name_vi text, inci_name text, price_vnd numeric, pack_gram numeric, stock numeric, recipes integer, total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
           when 'sap-het' then i.price is not null and p_kind = 'ingredient' and i.stock < 200
           when 'het' then i.price is not null and i.stock < coalesce(i.pack, 1)
           when 'chua-gia' then (u.n > 0 or p_kind = 'equipment') and i.price is null
           else u.n > 0 or p_kind = 'equipment' end
     and strpos(public.vn_fold(concat_ws(' ', i.name_vi, i.inci_name)), public.vn_fold(btrim(coalesce(p_q, '')))) > 0
   order by coalesce(u.n, 0) desc, i.name_vi, i.id
   limit least(p_limit, 100) offset greatest(p_offset, 0);
end $function$;

-- Thêm tổng lượt bấm link mua (nguyên liệu và dụng cụ)
create or replace function public.get_admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_from timestamptz := date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh';
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được thống kê này' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'month_start', (v_from at time zone 'Asia/Ho_Chi_Minh')::date,
    'recipes', (select jsonb_build_object('approved', count(*) filter (where status = 'published'),
                                          'pending', count(*) filter (where status = 'pending_review' and published_at is null),
                                          'taken_down', count(*) filter (where status = 'pending_review' and published_at is not null))
                  from public.recipes where status in ('published', 'pending_review')),
    'orders_month', (select jsonb_build_object('kit', k.n, 'kit_cancelled', k.x, 'plan', p.n, 'plan_paid', p.paid, 'plan_cancelled', p.x)
                       from (select count(*) filter (where status <> 'CANCELLED') as n, count(*) filter (where status = 'CANCELLED') as x from public.kit_orders where created_at >= v_from) k,
                            (select count(*) filter (where status <> 'cancelled') as n, count(*) filter (where status = 'paid') as paid, count(*) filter (where status = 'cancelled') as x
                               from public.premium_orders where created_at >= v_from) p),
    'revenue', (select jsonb_build_object('month_vnd', k.m + p.m + c.m, 'total_vnd', k.t + p.t + c.t, 'month_kit_vnd', k.m, 'month_plan_vnd', p.m, 'month_custom_vnd', c.m)
                  from (select coalesce(sum(total_vnd) filter (where paid_at >= v_from), 0)::bigint as m, coalesce(sum(total_vnd), 0)::bigint as t
                          from public.kit_orders where paid_at is not null and status <> 'CANCELLED') k,
                       (select coalesce(sum(price_vnd) filter (where paid_at >= v_from), 0)::bigint as m, coalesce(sum(price_vnd), 0)::bigint as t
                          from public.premium_orders where status = 'paid') p,
                       (select coalesce(sum(price_vnd) filter (where paid_at >= v_from), 0)::bigint as m, coalesce(sum(price_vnd), 0)::bigint as t
                          from public.custom_requests where paid_at is not null and status <> 'cancelled') c),
    -- Chỉ tính món đã đặt giá: món chưa bán đều tồn 0, đưa vào thì che mất món thật sự sắp hết
    'low_stock', (select jsonb_build_object('priced', (select count(*) from public.ingredients where price_per_gram is not null), 'count', count(*),
                                            'items', coalesce(jsonb_agg(jsonb_build_object('id', id, 'name_vi', name_vi, 'stock_gram', stock_gram, 'min_pack_gram', min_pack_gram) order by stock_gram, id) filter (where n <= 5), '[]'))
                    from (select id, name_vi, stock_gram, min_pack_gram, row_number() over (order by stock_gram, id) as n
                            from public.ingredients where price_per_gram is not null and stock_gram < 200) s),
    'clicks', (select jsonb_build_object('month', coalesce(sum(clicks) filter (where day >= (v_from at time zone 'Asia/Ho_Chi_Minh')::date), 0)::bigint, 'total', coalesce(sum(clicks), 0)::bigint)
                 from public.affiliate_clicks),
    'top_clicks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.item_id, 'name_vi', coalesce(i.name_vi, t.item_id), 'clicks', t.clicks, 'clicks_month', t.clicks_month) order by t.clicks desc, t.item_id), '[]')
                     from (select item_id, sum(clicks)::bigint as clicks, coalesce(sum(clicks) filter (where day >= (v_from at time zone 'Asia/Ho_Chi_Minh')::date), 0)::bigint as clicks_month
                             from public.affiliate_clicks where item_kind = 'ingredient' group by item_id order by 2 desc, 1 limit 5) t
                     left join public.ingredients i on i.id = t.item_id)
  );
end $$;

-- Giá, cỡ gói, tồn kho đang có của các INCI trong tệp nhập, để bảng xem trước hiện số cũ cạnh số mới. INCI không trả về là nguyên liệu mới.
create function public.ingredient_prices(p_inci text[])
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được giá vốn và tồn kho' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('inci', lower(i.inci_name), 'price_per_gram', i.price_per_gram, 'min_pack_gram', i.min_pack_gram, 'stock_gram', i.stock_gram)), '[]')
    from public.ingredients i
    where lower(i.inci_name) = any (select lower(btrim(x)) from unnest(p_inci) x) and i.status in ('approved', 'pending_review'));
end $$;
revoke execute on function public.ingredient_prices(text[]) from public, anon;
grant execute on function public.ingredient_prices(text[]) to authenticated;
