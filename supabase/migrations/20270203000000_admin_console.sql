-- Trang quản trị: khoá dữ liệu kho và doanh thu, nhập nguyên liệu hàng loạt, thống kê tổng quan trong một lần gọi.
--
-- Vai trò nằm ở profiles.role, đọc qua public.is_admin() (đã có, SECURITY DEFINER, STABLE). Không thêm bảng user_roles:
-- hai nơi giữ vai trò thì sẽ có lúc lệch nhau. Cũng không đọc vai trò từ JWT: thẻ đăng nhập còn hạn tới một giờ sau khi gỡ
-- quyền, còn đọc bảng thì gỡ là mất quyền ngay.

-- ================================================================ 1. Phân quyền
-- (select public.is_admin()) để Postgres tính một lần cho cả câu lệnh, không tính lại từng dòng.
-- Tách INSERT, UPDATE, DELETE thay vì ALL để câu đọc công khai không phải xét thêm policy của quản trị.
drop policy ingredients_admin_write on public.ingredients;
create policy ingredients_admin_insert on public.ingredients for insert to authenticated with check ((select public.is_admin()));
create policy ingredients_admin_update on public.ingredients for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy ingredients_admin_delete on public.ingredients for delete to authenticated using ((select public.is_admin()));

drop policy regulatory_limits_admin_write on public.regulatory_limits;
create policy regulatory_limits_admin_insert on public.regulatory_limits for insert to authenticated with check ((select public.is_admin()));
create policy regulatory_limits_admin_update on public.regulatory_limits for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy regulatory_limits_admin_delete on public.regulatory_limits for delete to authenticated using ((select public.is_admin()));

-- recipes, kit_orders, affiliate_clicks: policy cho quản trị có đủ, nhưng KHÔNG cấp quyền ghi thẳng cho vai trò nào.
-- Mọi lần ghi đi qua hàm (duyệt công thức, update_kit_order, đếm lượt bấm), vì ghi thẳng sẽ bỏ qua cổng pháp lý, tồn kho
-- và lịch sử kiểm duyệt. Nếu sau này có ai cấp quyền ghi thẳng, các policy này vẫn chặn mọi tài khoản không phải quản trị.
drop policy recipes_delete on public.recipes;
create policy recipes_delete on public.recipes for delete to authenticated
  using ((select public.is_admin()) or (author_id = (select auth.uid()) and status = 'draft'));
create policy recipes_admin_insert on public.recipes for insert to authenticated with check ((select public.is_admin()));
create policy recipes_admin_update on public.recipes for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy kit_orders_admin_insert on public.kit_orders for insert to authenticated with check ((select public.is_admin()));
create policy kit_orders_admin_update on public.kit_orders for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy kit_orders_admin_delete on public.kit_orders for delete to authenticated using ((select public.is_admin()));

drop policy affiliate_clicks_read on public.affiliate_clicks;
create policy affiliate_clicks_read on public.affiliate_clicks for select to authenticated using ((select public.is_admin()));
create policy affiliate_clicks_admin_insert on public.affiliate_clicks for insert to authenticated with check ((select public.is_admin()));
create policy affiliate_clicks_admin_update on public.affiliate_clicks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy affiliate_clicks_admin_delete on public.affiliate_clicks for delete to authenticated using ((select public.is_admin()));

-- Doanh thu: trước đây điều hành viên cũng đọc được đơn gói và sao kê ngân hàng
drop policy premium_orders_read on public.premium_orders;
create policy premium_orders_read on public.premium_orders for select to authenticated
  using (member_id = (select auth.uid()) or (select public.is_admin()));
drop policy bank_transactions_staff_read on public.bank_transactions;
create policy bank_transactions_admin_read on public.bank_transactions for select to authenticated using ((select public.is_admin()));

-- Đơn gói: xác nhận tiền là việc của quản trị viên, cùng phạm vi với quyền xem ở trên
create or replace function public.update_premium_order(p_id uuid, p_action text)
returns public.premium_orders
language plpgsql
security definer
set search_path to ''
as $$
declare
  o public.premium_orders;
  v_until timestamptz;
  v_admin boolean := public.is_admin();
begin
  select * into o from public.premium_orders where id = p_id for update;
  if not found or not coalesce(o.member_id = auth.uid() or v_admin, false) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status <> 'pending' then
    raise exception 'Đơn đã xử lý';
  end if;
  if p_action = 'confirm_paid' then
    if not v_admin then
      raise exception 'Chỉ ban quản trị xác nhận thanh toán';
    end if;
    select greatest(coalesce(premium_until, now()), now()) + make_interval(months => o.months) into v_until
      from public.profiles where id = o.member_id;
    perform set_config('opencosmetic.premium_grant', 'on', true);
    update public.profiles set premium_until = v_until where id = o.member_id;
    perform set_config('opencosmetic.premium_grant', 'off', true);
    update public.premium_orders set status = 'paid', paid_at = now(), confirmed_by = auth.uid()
     where id = p_id returning * into o;
  elsif p_action = 'cancel' then
    update public.premium_orders set status = 'cancelled' where id = p_id returning * into o;
  else
    raise exception 'Thao tác không hợp lệ: %', p_action;
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', p_id::text, 'pending', o.status, auth.uid(),
          case when p_action = 'confirm_paid' then 'premium tới ' || to_char(v_until, 'YYYY-MM-DD') end);
  return o;
end $$;

-- Tồn kho và giá vốn bán bộ kit: RLS chỉ lọc dòng, không giấu được cột, nên thu quyền đọc ở mức cột.
-- Cột mới thêm sau này KHÔNG tự đọc được từ web: migration thêm cột phải kèm "grant select (cột) … to anon, authenticated".
do $$
declare
  t record;
begin
  for t in
    select c.table_name, string_agg(quote_ident(c.column_name), ', ' order by c.ordinal_position) as cols
      from information_schema.columns c
     where c.table_schema = 'public' and c.table_name in ('ingredients', 'equipment')
       and c.column_name not in ('price_per_gram', 'min_pack_gram', 'stock_gram', 'price_vnd', 'stock_qty')
     group by 1
  loop
    execute format('revoke select on public.%I from anon, authenticated', t.table_name);
    execute format('grant select (%s) on public.%I to anon, authenticated', t.cols, t.table_name);
  end loop;
end $$;

-- Menu chỉ cần biết đã có món nào được đặt giá hay chưa
create function public.kit_shop_open()
returns boolean
language sql stable security definer
set search_path to ''
as $$ select exists (select 1 from public.ingredients where price_per_gram is not null) $$;
revoke execute on function public.kit_shop_open() from public;
grant execute on function public.kit_shop_open() to anon, authenticated;

-- ================================================================ 2. Nhập nguyên liệu hàng loạt
-- Hai dòng cùng INCI "Mentha Arvensis Leaf Oil" trong thư viện: giữ dòng mẫu công thức đang dùng, ẩn dòng còn lại.
-- Không xoá để mục đã lưu trong tủ nguyên liệu, bảng giá của thành viên không mất theo.
update public.ingredients d
   set status = 'rejected', notes = concat_ws(E'\n', d.notes, 'Trùng INCI với ing_cornmint_oil.')
 where d.id = 'ing_mentha_arvensis_leaf_oil' and d.status = 'approved'
   and exists (select 1 from public.ingredients k where k.id = 'ing_cornmint_oil' and k.status = 'approved');

-- Trigger xếp hạng nguyên liệu chạy cuối giao dịch; cho chạy ngay thì mới tạo được chỉ mục trong cùng giao dịch
set constraints all immediate;
set constraints all deferred;

-- Không tính dòng thành viên tự nhập (draft) và dòng đã từ chối: hai nhóm này được phép trùng
create unique index ingredients_inci_key on public.ingredients (lower(inci_name)) where status in ('approved', 'pending_review');
create unique index regulatory_limits_scope_key on public.regulatory_limits (ingredient_id, jurisdiction, product_type);

-- p_items: mỗi phần tử một nguyên liệu, khoá là inci_name. Ô nào không gửi thì giữ số đang có.
--   price_per_gram, min_pack_gram, stock_gram (số), stock_seen (tồn kho lúc tải tệp hoặc xem trước)
--   limits: [{jurisdiction: VN|ASEAN|EU, product_type: all|leave_on|rinse_off, max_pct, ref}]
--   affiliate_links: [{platform, seller, url}]
--   name_vi, name_en, functions, phase_hint, typical_use_min, typical_use_max: chỉ dùng cho nguyên liệu mới hoặc còn thiếu
-- Có một dòng sai thì không ghi dòng nào và trả về mọi lỗi kèm số dòng. p_dry_run: chỉ xem trước.
create function public.bulk_upsert_ingredients(p_items jsonb, p_dry_run boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_rows jsonb;    -- dòng đã chuẩn hoá, ghép với số đang có trong thư viện
  v_limits jsonb;  -- giới hạn pháp lý, mỗi phần tử một khu vực và loại sản phẩm
  v_errors jsonb;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên nhập được nguyên liệu hàng loạt' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 5000 then
    raise exception 'Danh sách phải có từ 1 đến 5000 dòng';
  end if;
  -- Hai người cùng nhập: người sau chờ người trước xong
  perform pg_advisory_xact_lock(hashtext('bulk_upsert_ingredients'));

  -- Bước 1: lỗi về dạng dữ liệu, phải sạch thì các phép đổi kiểu bên dưới mới an toàn
  with e as (
    select v, case when v ->> 'row' ~ '^\d{1,7}$' then (v ->> 'row')::integer else n::integer end as r,
           regexp_replace(btrim(coalesce(v ->> 'inci_name', '')), '\s+', ' ', 'g') as inci
      from jsonb_array_elements(p_items) with ordinality t(v, n)
  ), bad as (
    select r, inci, 'Tên INCI phải dài từ 2 đến 200 ký tự' as message from e where char_length(inci) not between 2 and 200
    union all
    select min(r), min(inci), 'INCI này lặp lại ở các dòng ' || string_agg(r::text, ', ' order by r) from e where inci <> '' group by lower(inci) having count(*) > 1
    union all
    select r, inci, k || ' phải là số' from e cross join unnest(array['price_per_gram', 'min_pack_gram', 'stock_gram', 'stock_seen', 'typical_use_min', 'typical_use_max']) k
     where jsonb_typeof(v -> k) not in ('number', 'null')
    union all
    select r, inci, k || ' phải là danh sách' from e cross join unnest(array['functions', 'limits', 'affiliate_links']) k
     where jsonb_typeof(v -> k) not in ('array', 'null')
  )
  select jsonb_agg(jsonb_build_object('row', r, 'inci_name', inci, 'message', message) order by r) into v_errors
    from (select * from bad order by r limit 200) b;
  if v_errors is not null then
    return jsonb_build_object('ok', false, 'dry_run', p_dry_run, 'errors', v_errors);
  end if;

  -- Khoá theo thứ tự mã, giống lúc đặt đơn, rồi mới đọc tồn kho
  perform 1 from public.ingredients i
    where i.status in ('approved', 'pending_review')
      and lower(i.inci_name) = any (array(select lower(regexp_replace(btrim(v ->> 'inci_name'), '\s+', ' ', 'g')) from jsonb_array_elements(p_items) v))
    order by i.id for update;

  -- Bước 2: ghép với thư viện
  with e as (
    select case when v ->> 'row' ~ '^\d{1,7}$' then (v ->> 'row')::integer else n::integer end as r,
           regexp_replace(btrim(v ->> 'inci_name'), '\s+', ' ', 'g') as inci,
           nullif(regexp_replace(btrim(coalesce(v ->> 'name_vi', '')), '\s+', ' ', 'g'), '') as name_vi,
           nullif(btrim(coalesce(v ->> 'name_en', '')), '') as name_en,
           (select array_agg(distinct f order by f) from jsonb_array_elements_text(nullif(v -> 'functions', 'null')) f) as functions,
           nullif(v ->> 'phase_hint', '') as phase_hint,
           (v ->> 'typical_use_min')::numeric as use_min, (v ->> 'typical_use_max')::numeric as use_max,
           round((v ->> 'price_per_gram')::numeric, 2) as price, round((v ->> 'min_pack_gram')::numeric, 2) as pack,
           round((v ->> 'stock_gram')::numeric, 2) as stock, (v ->> 'stock_seen')::numeric as stock_seen,
           coalesce(nullif(v -> 'limits', 'null'), '[]') as limits, coalesce(nullif(v -> 'affiliate_links', 'null'), '[]') as links
      from jsonb_array_elements(p_items) with ordinality t(v, n)
  ), m as (
    select e.r, e.inci, e.limits, e.links, i.id as old_id, i.status as old_status, i.price_per_gram as old_price, i.min_pack_gram as old_pack, i.stock_gram as old_stock,
           coalesce(i.affiliate_links, '[]') as old_links, i.typical_use_max as old_max,
           coalesce(e.price, i.price_per_gram) as price, coalesce(e.pack, i.min_pack_gram) as pack, e.stock is not null as has_stock,
           -- stock_seen: số tồn người nhập đã thấy. Ô tồn kho không sửa thì giữ số hiện tại, để đơn vừa lấy hàng không bị cộng ngược
           case when e.stock is null or e.stock = e.stock_seen then coalesce(i.stock_gram, 0) else e.stock end as stock,
           e.stock is not null and e.stock <> e.stock_seen and coalesce(i.stock_gram, 0) not in (e.stock_seen, e.stock) as stale,
           -- Nguyên liệu đã duyệt không bị tệp giá sửa tên, nhóm chức năng hay mức dùng
           case when i.status = 'approved' then i.name_vi else coalesce(e.name_vi, i.name_vi, e.inci) end as name_vi,
           case when i.status = 'approved' then i.name_en else coalesce(e.name_en, i.name_en) end as name_en,
           case when i.status = 'approved' then i.functions else coalesce(e.functions, i.functions, '{}') end as functions,
           case when i.status = 'approved' then i.phase_hint else coalesce(e.phase_hint, i.phase_hint) end as phase_hint,
           case when i.status = 'approved' then i.typical_use_min else coalesce(e.use_min, i.typical_use_min) end as use_min,
           case when i.status = 'approved' then i.typical_use_max else coalesce(e.use_max, i.typical_use_max) end as use_max,
           coalesce(nullif(left(btrim(regexp_replace(public.vn_fold(e.inci), '[^a-z0-9]+', '_', 'g'), '_'), 60), ''), 'moi') as slug
      from e left join public.ingredients i on lower(i.inci_name) = lower(e.inci) and i.status in ('approved', 'pending_review')
  ), d as (
    select m.*, row_number() over (partition by m.old_id is null, m.slug order by m.r) as nth from m
  )
  select jsonb_agg(to_jsonb(d) || jsonb_build_object(
           -- Mã đã có nguyên liệu khác dùng thì thêm đuôi lấy từ INCI
           'id', coalesce(d.old_id, case when exists (select 1 from public.ingredients x where x.id = 'ing_' || d.slug) or d.nth > 1
                                         then 'ing_' || d.slug || '_' || left(md5(lower(d.inci)), 6) else 'ing_' || d.slug end),
           -- Đủ nhóm chức năng và mức dùng tối đa mới hiện ra thư viện, vì phần kiểm tra an toàn dựa vào hai ô này
           'status', case when d.old_status = 'approved' or cardinality(d.functions) > 0 and d.use_max is not null then 'approved' else 'pending_review' end,
           -- Cùng sàn và nhà bán thì thay link cũ (giữ trạng thái tắt), link khác giữ nguyên
           'new_links', (select coalesce(jsonb_agg(coalesce(o || n, o)), '[]') from jsonb_array_elements(d.old_links) o
                           left join lateral (select n from jsonb_array_elements(d.links) n
                                               where n ->> 'platform' = o ->> 'platform' and lower(n ->> 'seller') = lower(o ->> 'seller') limit 1) n on true)
                     || (select coalesce(jsonb_agg(n), '[]') from jsonb_array_elements(d.links) n
                          where not exists (select 1 from jsonb_array_elements(d.old_links) o
                                             where n ->> 'platform' = o ->> 'platform' and lower(n ->> 'seller') = lower(o ->> 'seller')))
         ) order by d.r) into v_rows
    from d;

  select jsonb_agg(jsonb_build_object('r', x.r, 'id', x.id, 'inci', x.inci) || case when jsonb_typeof(l) = 'object' then l else '{}' end) into v_limits
    from jsonb_to_recordset(v_rows) as x(r integer, id text, inci text, limits jsonb) cross join lateral jsonb_array_elements(x.limits) l;

  -- Bước 3: kiểm tra giá trị sau khi ghép
  with x as (
    select * from jsonb_to_recordset(v_rows) as t(r integer, id text, old_id text, inci text, old_status text, name_vi text, functions text[], phase_hint text, use_min numeric, use_max numeric,
      price numeric, pack numeric, stock numeric, old_price numeric, old_pack numeric, old_stock numeric, stale boolean, links jsonb, new_links jsonb)
  ), l as (
    select t.*, case when jsonb_typeof(t.max_pct) = 'number' then t.max_pct::numeric end as pct
      from jsonb_to_recordset(coalesce(v_limits, '[]')) as t(r integer, id text, inci text, jurisdiction text, product_type text, max_pct jsonb, ref text)
  ), bad as (
    select r, inci, 'Giá mỗi gram phải lớn hơn 0 và không quá 1.000.000 đ' as message from x where price <= 0 or price > 1000000
    union all select r, inci, 'Cỡ gói phải lớn hơn 0 và không quá 5.000 g' from x where pack <= 0 or pack > 5000
    union all select r, inci, 'Cần có cả giá mỗi gram và cỡ gói' from x where (price is null) <> (pack is null) and (price, pack) is distinct from (old_price, old_pack)
    union all select r, inci, 'Tồn kho phải từ 0 đến 1.000.000.000 g' from x where stock < 0 or stock > 1000000000
    union all select r, inci, format('Tồn kho đã đổi thành %s g từ lúc bạn tải tệp hoặc xem trước (vừa có đơn lấy hàng). Hãy đếm lại rồi nhập', trim_scale(coalesce(old_stock, 0))) from x where stale
    union all select r, inci, 'Nước tính sẵn trong bộ kit, không đặt giá hay tồn kho' from x where id = 'ing_aqua' and (price is not null or stock > 0)
    union all select r, inci, 'Mức dùng phải từ 0 đến 100, tối thiểu không lớn hơn tối đa' from x where old_status is distinct from 'approved' and not (coalesce(use_min, 0) between 0 and 100 and coalesce(use_max, 100) between 0 and 100 and coalesce(use_min, 0) <= coalesce(use_max, 100))
    union all select r, inci, 'Tên tiếng Việt tối đa 120 ký tự' from x where old_status is distinct from 'approved' and inci <> name_vi and char_length(name_vi) > 120
    union all select r, inci, 'Pha không hợp lệ: ' || phase_hint from x where phase_hint not in ('water', 'oil', 'cool_down', 'solid')
    union all select r, inci, 'Nhóm chức năng không hợp lệ: ' || f from x cross join unnest(functions) f
      where old_status is distinct from 'approved' and f not in ('active', 'antioxidant', 'botanical_extract', 'butter', 'co_emulsifier', 'colorant', 'conditioning', 'emollient', 'emulsifier', 'exfoliant',
                       'fragrance', 'humectant', 'ph_adjuster', 'preservative', 'preservative_booster', 'solvent', 'surfactant', 'thickener', 'wax')
    union all select r, inci, 'Link mua phải là https của Shopee hoặc Lazada Việt Nam, có tên nhà bán, tối đa 6 link mỗi món' from x where links <> '[]' and not public.affiliate_links_ok(new_links)
    union all select r, inci, 'Chất bị cấm hoặc không được tự pha nên không gắn link mua, không bán' from x where use_max = 0 and (links <> '[]' or price is not null)
    union all select r, inci, 'Khu vực của giới hạn phải là VN, ASEAN hoặc EU' from l where jurisdiction is null or jurisdiction not in ('VN', 'ASEAN', 'EU')
    union all select r, inci, 'Loại sản phẩm của giới hạn phải là all, leave_on hoặc rinse_off' from l where coalesce(product_type, 'all') not in ('all', 'leave_on', 'rinse_off')
    union all select r, inci, 'Giới hạn phải lớn hơn 0 và không quá 100%' from l where pct is null or pct <= 0 or pct > 100
    union all select min(r), min(inci), format('Giới hạn %s bị nhập hai lần cho cùng loại sản phẩm', jurisdiction) from l group by id, jurisdiction, coalesce(product_type, 'all') having count(*) > 1
    -- Thêm mức chung cạnh mức riêng thì mức nào chặt hơn mới có hiệu lực, người nhập dễ tưởng đã nới
    union all select l.r, l.inci, format('Giới hạn %s đang tách riêng cho sản phẩm lưu trên da và rửa trôi, hãy nhập theo từng loại', l.jurisdiction) from l
      where coalesce(l.product_type, 'all') = 'all'
        and exists (select 1 from public.regulatory_limits k where k.ingredient_id = l.id and k.jurisdiction = l.jurisdiction and k.product_type <> 'all')
        and not exists (select 1 from public.regulatory_limits k where k.ingredient_id = l.id and k.jurisdiction = l.jurisdiction and k.product_type = 'all')
  )
  select jsonb_agg(jsonb_build_object('row', r, 'inci_name', inci, 'message', message) order by r) into v_errors
    from (select * from bad order by r limit 200) b;
  if v_errors is not null then
    return jsonb_build_object('ok', false, 'dry_run', p_dry_run, 'errors', v_errors);
  end if;

  -- Bước 4: kết quả, tính trước khi ghi nên lần xem trước và lần ghi cho cùng số
  with x as (
    select * from jsonb_to_recordset(v_rows) as t(r integer, id text, old_id text, inci text, name_vi text, functions text[], use_max numeric, price numeric, pack numeric, stock numeric,
      has_stock boolean, old_price numeric, old_pack numeric, old_stock numeric, old_links jsonb, new_links jsonb, status text, old_status text)
  ), l as (
    select t.r, t.inci, t.id, t.jurisdiction, coalesce(t.product_type, 'all') as product_type, t.max_pct, k.max_pct as old_pct, k.basis
      from jsonb_to_recordset(coalesce(v_limits, '[]')) as t(r integer, id text, inci text, jurisdiction text, product_type text, max_pct numeric)
      left join public.regulatory_limits k on k.ingredient_id = t.id and k.jurisdiction = t.jurisdiction and k.product_type = coalesce(t.product_type, 'all')
  ), c as (
    select x.*, x.old_id is null as is_new, x.price is distinct from x.old_price as c_price, x.pack is distinct from x.old_pack as c_pack,
           x.stock is distinct from coalesce(x.old_stock, 0) as c_stock, x.new_links <> x.old_links as c_links,
           x.old_status = 'pending_review' and x.status = 'approved' as c_approved,
           exists (select 1 from l where l.r = x.r and l.max_pct is distinct from l.old_pct) as c_limits
      from x
  )
  select jsonb_build_object(
    'ok', true, 'dry_run', p_dry_run, 'total', count(*),
    'inserted', count(*) filter (where is_new),
    'updated', count(*) filter (where not is_new and (c_price or c_pack or c_stock or c_links or c_limits or c_approved)),
    'unchanged', count(*) filter (where not is_new and not (c_price or c_pack or c_stock or c_links or c_limits or c_approved)),
    'price_changed', count(*) filter (where not is_new and (c_price or c_pack)), 'stock_changed', count(*) filter (where not is_new and c_stock),
    'links_changed', count(*) filter (where c_links), 'limits_changed', (select count(*) from l where l.max_pct is distinct from l.old_pct),
    -- Còn thiếu nhóm chức năng hoặc mức dùng: đã lưu nhưng chưa hiện ra thư viện
    'pending', coalesce(jsonb_agg(jsonb_build_object('row', r, 'inci_name', inci) order by r) filter (where status = 'pending_review'), '[]'),
    -- Nới giới hạn và giá lệch từ 3 lần trở lên: hai chỗ gõ nhầm nguy hiểm nhất
    'limits_loosened', coalesce((select jsonb_agg(jsonb_build_object('row', l.r, 'inci_name', l.inci, 'jurisdiction', l.jurisdiction, 'product_type', l.product_type, 'from', l.old_pct, 'to', l.max_pct, 'basis', l.basis) order by l.r)
                                   from l where l.max_pct > l.old_pct), '[]'),
    'price_jumps', coalesce(jsonb_agg(jsonb_build_object('row', r, 'inci_name', inci, 'from', old_price, 'to', price) order by r) filter (where price >= old_price * 3 or price * 3 <= old_price), '[]'),
    -- Gửi lại số này ở stock_seen khi ghi thật
    'stock_seen', coalesce(jsonb_object_agg(r, coalesce(old_stock, 0)) filter (where has_stock), '{}')
  ) into v_result from c;
  if p_dry_run then
    return v_result;
  end if;

  -- Bước 5: ghi trong cùng giao dịch này. Nguyên liệu đã có đi đường UPDATE, chỉ dòng đổi số mới ghi: trigger chấm da chạy
  -- trước mọi INSERT, kể cả khi ON CONFLICT chuyển sang cập nhật, nên đưa cả tệp qua INSERT thì 4000 dòng mất hơn 10 giây
  update public.ingredients i
     set price_per_gram = x.price, min_pack_gram = x.pack, stock_gram = x.stock, affiliate_links = x.new_links
    from jsonb_to_recordset(v_rows) as x(old_id text, price numeric, pack numeric, stock numeric, new_links jsonb)
   where i.id = x.old_id
     and (i.price_per_gram, i.min_pack_gram, i.stock_gram, i.affiliate_links) is distinct from (x.price, x.pack, x.stock, x.new_links);

  -- Nguyên liệu mới. Có người vừa thêm đúng INCI này ở nơi khác thì cập nhật dòng đó, không tạo dòng trùng
  insert into public.ingredients as i (id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, status, price_per_gram, min_pack_gram, stock_gram, affiliate_links)
  select id, name_vi, name_en, inci, functions, phase_hint, use_min, use_max, status, price, pack, stock, new_links
    from jsonb_to_recordset(v_rows) as x(id text, old_id text, inci text, name_vi text, name_en text, functions text[], phase_hint text, use_min numeric, use_max numeric,
      price numeric, pack numeric, stock numeric, new_links jsonb, status text)
   where old_id is null
  on conflict (lower(inci_name)) where status in ('approved', 'pending_review')
  do update set price_per_gram = excluded.price_per_gram, min_pack_gram = excluded.min_pack_gram, stock_gram = excluded.stock_gram, affiliate_links = excluded.affiliate_links;

  -- Nguyên liệu nhập lần trước còn thiếu mô tả: tệp này bổ sung
  update public.ingredients i
     set name_vi = x.name_vi, name_en = x.name_en, functions = x.functions, phase_hint = x.phase_hint, typical_use_min = x.use_min, typical_use_max = x.use_max, status = x.status
    from jsonb_to_recordset(v_rows) as x(old_id text, old_status text, name_vi text, name_en text, functions text[], phase_hint text, use_min numeric, use_max numeric, status text)
   where i.id = x.old_id and x.old_status = 'pending_review'
     and (i.name_vi, i.name_en, i.functions, i.phase_hint, i.typical_use_min, i.typical_use_max, i.status)
         is distinct from (x.name_vi, x.name_en, x.functions, x.phase_hint, x.use_min, x.use_max, x.status);

  insert into public.regulatory_limits as k (id, ingredient_id, jurisdiction, product_type, max_pct, ref, note)
  select format('lim_%s_%s_%s', substr(l.id, 5), lower(l.jurisdiction), coalesce(l.product_type, 'all')), l.id, l.jurisdiction, coalesce(l.product_type, 'all'), l.max_pct, nullif(btrim(l.ref), ''),
         'Quản trị viên nhập ngày ' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')
    from jsonb_to_recordset(coalesce(v_limits, '[]')) as l(id text, jurisdiction text, product_type text, max_pct numeric, ref text)
  on conflict (ingredient_id, jurisdiction, product_type)
  do update set max_pct = excluded.max_pct, ref = coalesce(excluded.ref, k.ref), note = excluded.note
   where k.max_pct is distinct from excluded.max_pct;

  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('ingredient', 'nhap-hang-loat', null, 'imported', auth.uid(),
          format('Thêm %s, cập nhật %s, đổi %s giới hạn pháp lý', v_result ->> 'inserted', v_result ->> 'updated', v_result ->> 'limits_changed')
          || case when v_result -> 'limits_loosened' <> '[]' then format(' (nới %s)', jsonb_array_length(v_result -> 'limits_loosened')) else '' end);
  return v_result;
end $$;
revoke execute on function public.bulk_upsert_ingredients(jsonb, boolean) from public, anon;
grant execute on function public.bulk_upsert_ingredients(jsonb, boolean) to authenticated;

-- Bảng để sửa trong Excel rồi nhập lại. Trả một jsonb vì API cắt ở 1000 dòng
create function public.export_ingredient_catalog()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên tải được bảng này' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('inci_name', i.inci_name, 'name_vi', i.name_vi, 'price_per_gram', i.price_per_gram, 'min_pack_gram', i.min_pack_gram, 'stock_gram', i.stock_gram,
             'limits', coalesce(l.v, '[]'), 'affiliate_links', i.affiliate_links, 'functions', i.functions, 'phase_hint', i.phase_hint,
             'typical_use_min', i.typical_use_min, 'typical_use_max', i.typical_use_max) order by i.price_per_gram is null, i.name_vi, i.id), '[]')
      from public.ingredients i
      left join (select ingredient_id, jsonb_agg(jsonb_build_object('jurisdiction', jurisdiction, 'product_type', product_type, 'max_pct', max_pct) order by product_type) as v
                   from public.regulatory_limits where jurisdiction in ('VN', 'ASEAN', 'EU') group by 1) l on l.ingredient_id = i.id
     where i.status in ('approved', 'pending_review') and i.id <> 'ing_aqua');
end $$;
revoke execute on function public.export_ingredient_catalog() from public, anon;
grant execute on function public.export_ingredient_catalog() to authenticated;

-- ================================================================ 3. Thống kê tổng quan
create index kit_orders_paid_at_idx on public.kit_orders (paid_at) where paid_at is not null;
create index kit_orders_created_at_idx on public.kit_orders (created_at);
create index premium_orders_paid_at_idx on public.premium_orders (paid_at) where status = 'paid';
create index premium_orders_created_at_idx on public.premium_orders (created_at);
create index ingredients_low_stock_idx on public.ingredients (stock_gram, id) where price_per_gram is not null;

-- Tháng tính theo giờ Việt Nam. Doanh thu là tiền đã nhận: đơn gói đã xác nhận, đơn kit đã trả tiền (COD tính lúc giao xong,
-- trừ đơn đã huỷ vì tiền được trả lại) và yêu cầu đặt riêng đã trả tiền.
create function public.get_admin_dashboard_stats()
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
    'top_clicks', (select coalesce(jsonb_agg(jsonb_build_object('id', t.item_id, 'name_vi', coalesce(i.name_vi, t.item_id), 'clicks', t.clicks, 'clicks_month', t.clicks_month) order by t.clicks desc, t.item_id), '[]')
                     from (select item_id, sum(clicks)::bigint as clicks, coalesce(sum(clicks) filter (where day >= (v_from at time zone 'Asia/Ho_Chi_Minh')::date), 0)::bigint as clicks_month
                             from public.affiliate_clicks where item_kind = 'ingredient' group by item_id order by 2 desc, 1 limit 5) t
                     left join public.ingredients i on i.id = t.item_id)
  );
end $$;
revoke execute on function public.get_admin_dashboard_stats() from public, anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;
