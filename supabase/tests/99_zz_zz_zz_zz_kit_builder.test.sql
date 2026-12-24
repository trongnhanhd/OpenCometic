-- Hộp chọn bộ kit: bỏ món đã có, dụng cụ cơ bản, công thức tự phối.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values ('00000000-0000-0000-0000-00000000f3b1', 'builder@test', '{"display_name":"Người chọn kit"}');
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram) values
  ('ing_kb_bo', 'Bơ chọn', 'KB Butter', '{emollient}', 'approved', 100, 300, 50, 1000),
  ('ing_kb_dau', 'Dầu chọn', 'KB Oil', '{emollient}', 'approved', 100, 500, 10, 20),
  ('ing_kb_la', 'Chưa bán chọn', 'KB Unpriced', '{active}', 'approved', 5, null, null, 0),
  ('ing_kb_cam', 'Chất cấm chọn', 'KB Banned', '{active}', 'approved', 0, 100, 10, 100),
  ('ing_kb_cho', 'Chờ duyệt chọn', 'KB Pending', '{active}', 'pending_review', 5, 100, 10, 100);
insert into public.recipes (id, slug, title_vi, category, product_type, status, visibility, published_at, license) values
  ('rcp_kb', 'kb-kit', 'Kem chọn món', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0'),
  ('rcp_kb_pro', 'kb-pro', 'Kem Pro chọn món', 'body_care', 'leave_on', 'published', 'premium', now(), 'PREMIUM-MEMBERS');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_kb', 'A', 'Pha A'), ('rcp_kb_pro', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values
  ('rcp_kb', 'A', 'ing_kb_bo', 50), ('rcp_kb', 'A', 'ing_kb_dau', 30), ('rcp_kb', 'A', 'ing_kb_la', 5), ('rcp_kb', 'A', 'ing_aqua', 15), ('rcp_kb_pro', 'A', 'ing_kb_bo', 100);
update public.equipment set price_vnd = null, stock_qty = 0;
update public.equipment set price_vnd = 20000, stock_qty = 5 where id in ('eq_beaker', 'eq_ph_meter', 'eq_mask');
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = 50000, hold_hours = 24, max_open_orders = 9, vietqr_ship_discount_vnd = 12000;
select code as tinh from public.vn_provinces order by code limit 1 \gset

set role anon;
select tests.eq(concat_ws('|', public.kit_sellable('rcp_kb'), public.kit_sellable('rcp_kb_pro'), public.kit_sellable('khong_co')), 'f|t|f', 'khách biết công thức nào mua được, không biết thành phần');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_bo","pct":100}]')$$, 'permission denied', 'khách không dựng được bộ kit tự phối');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f3b1","role":"authenticated"}', true);

-- ---------------------------------------------------------------- Bỏ món
select public.generate_recipe_kit('rcp_kb', 100, true) as k \gset
select tests.ok(:'k'::jsonb -> 'total_vnd' = 'null' and not (:'k'::jsonb ->> 'available')::boolean, 'chưa bỏ món nào thì món chưa bán vẫn chặn cả bộ');
select tests.eq((select string_agg(x ->> 'name_vi', ', ' order by x ->> 'name_vi' collate "C") from jsonb_array_elements(:'k'::jsonb -> 'items') x where x ->> 'kind' = 'equipment'), 'Cốc đong chịu nhiệt, Giấy quỳ pH', 'chỉ có dụng cụ của bộ cơ bản đã có giá');
select tests.eq((:'k'::jsonb ->> 'ship_fee_base_vnd') || '/' || (:'k'::jsonb ->> 'free_ship_from_vnd') || '/' || (:'k'::jsonb ->> 'vietqr_ship_discount_vnd'), '30000/50000/12000', 'quy tắc phí gửi kèm theo báo giá');
select public.generate_recipe_kit('rcp_kb', 100, true, null, array['ing_kb_la', 'ing_kb_dau', 'eq_beaker', 'khong_co']) as k \gset
select tests.eq(concat_ws('+', :'k'::jsonb ->> 'goods_total_vnd', :'k'::jsonb ->> 'ship_fee_vnd') || '=' || (:'k'::jsonb ->> 'total_vnd'), '35000+30000=65000', 'chỉ tính món được chọn: bơ và giấy quỳ');
select tests.ok((:'k'::jsonb ->> 'available')::boolean, 'bỏ món chưa bán và món hết hàng thì đặt được phần còn lại');
select tests.eq(jsonb_array_length(:'k'::jsonb -> 'items'), 5, 'món bị bỏ vẫn có trong bảng để chọn lại');
select tests.ok(not (public.generate_recipe_kit('rcp_kb', 100, false, null, array['ing_kb_la', 'ing_kb_dau', 'ing_kb_bo']) ->> 'available')::boolean, 'bỏ hết thì không đặt được');

select tests.throws(format($$select public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD')$$, :'tinh'), 'Chưa bán: Chưa bán chọn', 'lời gọi cũ không có p_exclude vẫn kiểm tra đủ mọi món');
select tests.throws(format($$select public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD', p_exclude => array['ing_kb_la', 'ing_kb_dau', 'ing_kb_bo'])$$, :'tinh'), 'ít nhất một món', 'không tạo đơn rỗng');
select tests.throws(format($$select public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD', p_exclude => array['ing_kb_la', 'ing_kb_dau'], p_expected_total_vnd => 1)$$, :'tinh'), 'Giá bộ kit vừa thay đổi', 'không tin tổng tiền từ trình duyệt');
select id as d1 from public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'COD', true, null, 65000, null, array['ing_kb_la', 'ing_kb_dau', 'eq_beaker']) \gset
select tests.eq((select string_agg(name_vi, ', ' order by name_vi collate "C") from public.kit_order_items where order_id = :'d1'), 'Bơ chọn, Giấy quỳ pH', 'đơn chỉ có món được chọn');
select tests.eq((select left_out from public.kit_orders where id = :'d1'), '{"Dầu chọn","Chưa bán chọn"}'::text[], 'ghi lại nguyên liệu không có trong hộp, không ghi dụng cụ');
reset role;
select tests.eq((select string_agg(trim_scale(stock_gram)::text, ' ' order by id) from public.ingredients where id in ('ing_kb_bo', 'ing_kb_dau')), '950 20', 'chỉ trừ kho món được chọn');
select tests.eq((select string_agg(stock_qty::text, ' ' order by id) from public.equipment where id in ('eq_beaker', 'eq_ph_meter', 'eq_mask')), '5 5 4', 'chỉ trừ kho dụng cụ được chọn');
set role authenticated;
select public.update_kit_order(:'d1', 'CANCELLED');

-- ---------------------------------------------------------------- Giảm phí gửi khi trả trước
select tests.throws(format($$select public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD', p_exclude => array['ing_kb_la', 'ing_kb_dau'], p_expected_total_vnd => 33000)$$, :'tinh'), 'Giá bộ kit vừa thay đổi', 'COD không được giảm phí gửi');
select id as d3 from public.create_kit_order('rcp_kb', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR', p_expected_total_vnd => 33000, p_exclude => array['ing_kb_la', 'ing_kb_dau']) \gset
select tests.eq((select goods_total_vnd || '+' || ship_fee_vnd from public.kit_orders where id = :'d3'), '15000+18000', 'VIETQR giảm 12.000 đ phí gửi');
select public.update_kit_order(:'d3', 'CANCELLED');
reset role;
select tests.eq(public.kit_ship_fee(50000, 'VIETQR'), 0::bigint, 'đã miễn phí gửi thì không giảm thêm');
update public.kit_settings set vietqr_ship_discount_vnd = 40000;
select tests.eq(public.kit_ship_fee(1000, 'VIETQR') || '/' || public.kit_ship_fee(1000, 'COD'), '0/30000', 'mức giảm không làm phí gửi âm');
update public.kit_settings set vietqr_ship_discount_vnd = 12000;
set role authenticated;

-- ---------------------------------------------------------------- Công thức tự phối
select public.generate_recipe_kit(null, 200, false, '[{"id":"ing_kb_bo","pct":40},{"id":"ing_kb_bo","pct":10},{"id":"ing_kb_dau","pct":10},{"id":"ing_aqua","pct":40}]') as k \gset
select tests.eq((select string_agg(concat_ws('/', x ->> 'id', x ->> 'needed_gram', x ->> 'packs'), ' ' order by x ->> 'id') from jsonb_array_elements(:'k'::jsonb -> 'items') x), 'ing_kb_bo/100/2 ing_kb_dau/20/2', 'gộp dòng trùng, làm tròn theo gói');
select tests.eq((:'k'::jsonb ->> 'total_vnd') || '/' || (:'k'::jsonb -> 'self_prepared' -> 0 ->> 'needed_gram'), '70000/80', 'tính tiền và phần nước');
select tests.throws($$select public.generate_recipe_kit('rcp_kb_pro', 100)$$, 'cần gói Pro', 'công thức Pro vẫn cần gói Pro');
select tests.throws($$select public.generate_recipe_kit('rcp_kb_pro', 100, false, '[{"id":"ing_kb_bo","pct":1}]')$$, 'chưa đúng', 'không ghép công thức tự phối với mã công thức khác');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '{"id":"ing_kb_bo"}')$$, 'chưa đúng', 'không phải danh sách');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[]')$$, 'chưa đúng', 'danh sách trống');
select tests.throws($$select public.generate_recipe_kit(null, 100)$$, 'Không tìm thấy', 'không có công thức nào');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_bo","pct":"NaN"}]')$$, 'vượt 100%', 'tỷ lệ không phải số');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_bo","pct":-5}]')$$, 'vượt 100%', 'tỷ lệ âm');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_bo","pct":80},{"id":"ing_kb_dau","pct":60}]')$$, 'vượt 100%', 'tổng vượt 100%');
select tests.throws($$select public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_cho","pct":5}]')$$, 'nguyên liệu lạ', 'nguyên liệu chưa duyệt');
select tests.ok(not (public.generate_recipe_kit(null, 100, false, '[{"id":"ing_kb_cam","pct":5}]') ->> 'available')::boolean, 'chất cấm không bán');
select id as d2 from public.create_kit_order(null, 200, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR', p_expected_total_vnd => 58000, p_formula => '[{"id":"ing_kb_bo","pct":50},{"id":"ing_kb_dau","pct":10}]') \gset
select tests.eq((select concat_ws('|', recipe_id is null, recipe_title, total_vnd, status) from public.kit_orders where id = :'d2'), 't|Công thức tự phối|58000|PENDING_PAYMENT', 'đơn cho công thức tự phối');
select tests.throws(format($$select public.create_kit_order(null, 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD', p_formula => '[{"id":"ing_kb_dau","pct":10}]')$$, :'tinh'), 'Không đủ hàng: Dầu chọn', 'đơn trước đã lấy hết dầu');
select public.update_kit_order(:'d2', 'CANCELLED');
reset role;
select tests.eq((select string_agg(trim_scale(stock_gram)::text, ' ' order by id) from public.ingredients where id in ('ing_kb_bo', 'ing_kb_dau')), '1000 20', 'huỷ đơn thì kho trở lại như cũ');
rollback;
