-- Bộ kit dựng từ công thức: làm tròn gói, tổng tiền, quyền xem, trừ và trả kho, hạn giữ hàng, xoá tài khoản.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
-- Cột kho và giá vốn không vai trò nào đọc thẳng được, nên kiểm thử xem qua hàm chạy quyền chủ
create function pg_temp.hang() returns table (id text, stock_gram numeric, price_per_gram numeric, min_pack_gram numeric) language sql security definer as
  $$ select id, stock_gram, price_per_gram, min_pack_gram from public.ingredients $$;
create function pg_temp.do_dung() returns table (id text, stock_qty integer) language sql security definer as $$ select id, stock_qty from public.equipment $$;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f1a1', 'kit-admin@test', '{"display_name":"Quản trị kho"}'),
  ('00000000-0000-0000-0000-00000000f1b1', 'kit-a@test', '{"display_name":"Người mua A"}'),
  ('00000000-0000-0000-0000-00000000f1b2', 'kit-b@test', '{"display_name":"Người mua B"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f1a1';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram) values
  ('ing_kit_bo', 'Bơ thử', 'Kit Butter', '{emollient}', 'approved', 100, 300, 50, 1000),
  ('ing_kit_e', 'Vitamin E thử', 'Kit Tocopherol', '{antioxidant}', 'approved', 1, 2000, 5, 12),
  ('ing_kit_axit', 'Axit thử', 'Kit Acid', '{ph_adjuster}', 'approved', 1, 400.5, 10, 100),
  ('ing_kit_chua_ban', 'Chưa bán thử', 'Kit Unpriced', '{active}', 'approved', 5, null, null, 0),
  ('ing_kit_cam', 'Chất cấm thử', 'Kit Banned', '{active}', 'approved', 0, 100, 10, 100);
insert into public.recipes (id, slug, title_vi, category, product_type, status, visibility, published_at, license) values
  ('rcp_kit_mo', 'kit-mo', 'Kem thử bộ kit', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0'),
  ('rcp_kit_pro', 'kit-pro', 'Kem Pro thử bộ kit', 'body_care', 'leave_on', 'published', 'premium', now(), 'PREMIUM-MEMBERS'),
  ('rcp_kit_nhap', 'kit-nhap', 'Kem nháp', 'body_care', 'leave_on', 'draft', 'public', null, 'CC-BY-SA-4.0'),
  ('rcp_kit_thieu', 'kit-thieu', 'Kem có món chưa bán', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0'),
  ('rcp_kit_cam', 'kit-cam', 'Kem có chất cấm', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0');
insert into public.recipe_phases (recipe_id, code, name_vi) select r, c, 'Pha ' || c from unnest(array['rcp_kit_mo', 'rcp_kit_pro', 'rcp_kit_nhap', 'rcp_kit_thieu', 'rcp_kit_cam']) r, unnest(array['A', 'B']) c;
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values
  ('rcp_kit_mo', 'A', 'ing_kit_bo', 40), ('rcp_kit_mo', 'B', 'ing_kit_bo', 15), ('rcp_kit_mo', 'B', 'ing_kit_e', 0.5), ('rcp_kit_mo', 'B', 'ing_kit_axit', 0), ('rcp_kit_mo', 'A', 'ing_aqua', 44.5),
  ('rcp_kit_pro', 'A', 'ing_kit_bo', 100), ('rcp_kit_nhap', 'A', 'ing_kit_bo', 100),
  ('rcp_kit_thieu', 'A', 'ing_kit_bo', 95), ('rcp_kit_thieu', 'B', 'ing_kit_chua_ban', 5),
  ('rcp_kit_cam', 'A', 'ing_kit_bo', 95), ('rcp_kit_cam', 'B', 'ing_kit_cam', 5);
insert into public.recipe_equipment select 'rcp_kit_mo', unnest(array['eq_beaker', 'eq_spatula', 'eq_jars']);
update public.equipment set price_vnd = 25000, stock_qty = 1 where id = 'eq_beaker';
update public.equipment set price_vnd = 2000, stock_qty = 50 where id = 'eq_spatula';
update public.equipment set price_vnd = null where id = 'eq_jars';
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, hold_hours = 24, max_open_orders = 2, vietqr_ship_discount_vnd = 0;

-- ---------------------------------------------------------------- Quyền
set role anon;
select tests.throws($$select public.generate_recipe_kit('rcp_kit_mo', 100)$$, 'permission denied', 'khách không dựng được bộ kit');
select tests.throws('select count(*) from public.kit_orders', 'permission denied', 'khách không đọc được đơn');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f1b1","role":"authenticated"}', true);
select tests.throws($$select public.generate_recipe_kit('rcp_kit_pro', 100)$$, 'cần gói Pro', 'thành viên thường không lấy được lượng của công thức Pro');
select tests.throws($$select public.generate_recipe_kit('rcp_kit_nhap', 100)$$, 'Không tìm thấy', 'công thức chưa xuất bản không bán được');
select tests.throws($$select public.generate_recipe_kit('rcp_kit_mo', 5)$$, 'Cỡ mẻ', 'mẻ quá nhỏ');
select tests.throws($$select public.generate_recipe_kit('rcp_kit_mo', 'NaN')$$, 'Cỡ mẻ', 'cỡ mẻ không phải số');
select tests.throws($$select * from public.kit_lines('rcp_kit_pro', 100, false, null, null)$$, 'permission denied', 'hàm bên trong không gọi được từ ngoài');
select tests.throws($$insert into public.kit_orders (recipe_title, batch_size_gram, goods_total_vnd, ship_fee_vnd, payment_method) values ('x', 100, 1, 0, 'COD')$$, 'permission denied', 'không tự ghi đơn');
update public.ingredients set price_per_gram = 1, stock_gram = 999999 where id = 'ing_kit_bo';
select tests.eq((select price_per_gram from pg_temp.hang() where id = 'ing_kit_bo'), 300.00, 'thành viên không sửa được giá và kho');

-- ---------------------------------------------------------------- Dựng bộ kit
select public.generate_recipe_kit('rcp_kit_mo', 100) as k \gset
select tests.eq((select string_agg(concat_ws('/', x ->> 'id', x ->> 'needed_gram', x ->> 'packs', x ->> 'packed_gram', x ->> 'line_total_vnd'), ' ' order by x ->> 'id') from jsonb_array_elements(:'k'::jsonb -> 'items') x),
  'ing_kit_axit/0/1/10/4005 ing_kit_bo/55/2/100/30000 ing_kit_e/0.5/1/5/10000', 'gộp hai pha, làm tròn lên theo gói, chất 0% kèm một gói');
select tests.eq((:'k'::jsonb -> 'self_prepared' -> 0 ->> 'needed_gram'), '44.5', 'nước cất người làm tự chuẩn bị');
select tests.eq((:'k'::jsonb ->> 'goods_total_vnd') || '+' || (:'k'::jsonb ->> 'ship_fee_vnd') || '=' || (:'k'::jsonb ->> 'total_vnd'), '44005+30000=74005', 'tổng tiền bộ kit');
select tests.ok((:'k'::jsonb ->> 'available')::boolean, 'đủ hàng');
select tests.eq(public.generate_recipe_kit('rcp_kit_mo', 100, true) ->> 'goods_total_vnd', '71005', 'kèm dụng cụ, bỏ qua dụng cụ chưa bán');
-- 500 g cần 2,5 g vitamin E: vẫn một gói; 2.500 g cần 12,5 g: ba gói 15 g, kho chỉ có 12 g (bơ cũng thiếu)
select tests.eq(public.generate_recipe_kit('rcp_kit_mo', 500) ->> 'goods_total_vnd', '104005', 'mẻ 500 g');
select tests.ok(not (public.generate_recipe_kit('rcp_kit_mo', 2500) ->> 'available')::boolean, 'thiếu hàng thì báo');
select tests.ok(public.generate_recipe_kit('rcp_kit_thieu', 100) -> 'total_vnd' = 'null' and not (public.generate_recipe_kit('rcp_kit_thieu', 100) ->> 'available')::boolean, 'có món chưa bán thì không có tổng tiền');
select tests.ok(not (public.generate_recipe_kit('rcp_kit_cam', 100) ->> 'available')::boolean, 'chất cấm không bán');

-- ---------------------------------------------------------------- Đặt hàng
select code as tinh from public.vn_provinces order by code limit 1 \gset
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 100, 'Lan', '12345', %L, '12 Lê Lợi', 'COD')$$, :'tinh'), 'Số điện thoại', 'số điện thoại sai');
select tests.throws($$select public.create_kit_order('rcp_kit_mo', 100, 'Lan', '0912345678', 'xx', '12 Lê Lợi', 'COD')$$, 'địa chỉ', 'tỉnh không có thật');
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'CARD')$$, :'tinh'), 'VIETQR hoặc COD', 'cách thanh toán lạ');
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD', false, null, 1000)$$, :'tinh'), 'Giá bộ kit vừa thay đổi', 'tổng tiền không khớp');
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 2500, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD')$$, :'tinh'), 'Không đủ hàng: Bơ thử, Vitamin E thử', 'nói rõ các món thiếu');
select tests.throws(format($$select public.create_kit_order('rcp_kit_thieu', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD')$$, :'tinh'), 'Chưa bán: Chưa bán thử', 'nói rõ món chưa bán');
select tests.throws(format($$select public.create_kit_order('rcp_kit_cam', 100, 'Lan', '0912345678', %L, '12 Lê Lợi', 'COD')$$, :'tinh'), 'Chưa bán: Chất cấm thử', 'không đặt được chất cấm');
select tests.eq((select stock_gram from pg_temp.hang() where id = 'ing_kit_bo'), 1000.00, 'đặt lỗi thì kho không đổi');

select id as d1, payment_code as ma from public.create_kit_order('rcp_kit_mo', 100, ' Lan ', '+84 912.345.678', :'tinh', '12 Lê Lợi', 'VIETQR', true, null, 101005) \gset
select tests.ok(:'ma' ~ '^OCKIT[0-9]{6}$', 'mã chuyển khoản');
select tests.eq((select concat_ws('|', status, recipient, phone, goods_total_vnd, total_vnd, hold_until > now() + interval '23 hours') from public.kit_orders where id = :'d1'), 'PENDING_PAYMENT|Lan|0912345678|71005|101005|t', 'đơn mới');
select tests.eq((select count(*) || '/' || sum(line_total_vnd) from public.kit_order_items where order_id = :'d1'), '5/71005', 'các món cộng lại bằng tiền hàng');
select tests.eq((select string_agg(trim_scale(stock_gram)::text, ' ' order by id) from pg_temp.hang() where id in ('ing_kit_axit', 'ing_kit_bo', 'ing_kit_e')), '90 900 7', 'trừ kho nguyên liệu');
select tests.eq((select stock_qty from pg_temp.do_dung() where id = 'eq_beaker'), 0, 'trừ kho dụng cụ');
select tests.throws(format($$select public.update_kit_order(%L, 'PAID')$$, :'d1'), 'Chỉ quản trị viên', 'người mua không tự báo đã trả tiền');

-- Người khác
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f1b2","role":"authenticated"}', true);
select tests.eq((select count(*) from public.kit_orders)::int + (select count(*) from public.kit_order_items)::int, 0, 'không thấy đơn của người khác');
select tests.throws(format($$select public.update_kit_order(%L, 'CANCELLED')$$, :'d1'), 'Không tìm thấy đơn', 'không huỷ được đơn của người khác');
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 100, 'Minh', '0912345678', %L, '5 Hai Bà Trưng', 'COD', true)$$, :'tinh'), 'Không đủ hàng: Cốc', 'dụng cụ cuối cùng đã có người giữ');

-- Đơn VietQR quá hạn: báo giá tính là còn hàng, lần đặt sau trả hàng về kho
reset role;
update public.kit_orders set hold_until = now() - interval '1 minute' where id = :'d1';
set role authenticated;
select tests.ok((public.generate_recipe_kit('rcp_kit_mo', 100, true) ->> 'available')::boolean, 'hàng của đơn quá hạn được tính là còn');
select id as d2 from public.create_kit_order('rcp_kit_mo', 100, 'Minh', '0287 654 3210', :'tinh', '5 Hai Bà Trưng', 'COD', true) \gset
select tests.ok((select hold_until is null from public.kit_orders where id = :'d2'), 'đơn COD không có hạn giữ');
reset role;
select tests.eq((select status from public.kit_orders where id = :'d1'), 'CANCELLED', 'đơn quá hạn bị huỷ');
select tests.eq((select string_agg(trim_scale(stock_gram)::text, ' ' order by id) from pg_temp.hang() where id in ('ing_kit_axit', 'ing_kit_bo', 'ing_kit_e')), '90 900 7', 'kho chỉ còn giữ cho đơn mới');
set role authenticated;

-- Giới hạn đơn chờ, huỷ thì trả kho đúng một lần
select id as d3 from public.create_kit_order('rcp_kit_mo', 100, 'Minh', '0912345678', :'tinh', '5 Hai Bà Trưng', 'VIETQR') \gset
select tests.throws(format($$select public.create_kit_order('rcp_kit_mo', 100, 'Minh', '0912345678', %L, '5 Hai Bà Trưng', 'COD')$$, :'tinh'), '2 đơn chờ', 'không giữ hàng bằng nhiều đơn');
select public.update_kit_order(:'d3', 'CANCELLED');
select tests.throws(format($$select public.update_kit_order(%L, 'CANCELLED')$$, :'d3'), 'không huỷ được nữa', 'huỷ hai lần không trả kho hai lần');
select tests.eq((select trim_scale(stock_gram) from pg_temp.hang() where id = 'ing_kit_e'), 7::numeric, 'huỷ thì trả hàng về kho');

-- Quản trị viên
select id as d4 from public.create_kit_order('rcp_kit_mo', 100, 'Minh', '0912345678', :'tinh', '5 Hai Bà Trưng', 'VIETQR') \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f1a1","role":"authenticated"}', true);
select tests.throws(format($$select public.update_kit_order(%L, 'PAID')$$, :'d2'), 'Không chuyển được', 'đơn COD không có bước nhận chuyển khoản');
select tests.throws(format($$select public.update_kit_order(%L, 'SHIPPING')$$, :'d4'), 'Không chuyển được', 'chưa nhận tiền thì chưa gửi đơn VietQR');
select tests.throws(format($$select public.update_kit_order(%L, null)$$, :'d4'), 'Không chuyển được', 'trạng thái trống');
select public.update_kit_order(:'d4', 'PAID');
select public.update_kit_order(:'d4', 'SHIPPING', 'GHN123');
select tests.eq((select concat_ws('|', status, tracking_code, hold_until is null, paid_at is not null) from public.kit_orders where id = :'d4'), 'SHIPPING|GHN123|t|t', 'đã gửi hàng');
select public.update_kit_order(:'d2', 'SHIPPING');
select public.update_kit_order(:'d2', 'COMPLETED');
select tests.ok((select paid_at is not null and completed_at is not null from public.kit_orders where id = :'d2'), 'đơn COD thu tiền khi hoàn tất');
select tests.throws(format($$select public.update_kit_order(%L, 'CANCELLED')$$, :'d2'), 'không huỷ được nữa', 'đơn đã hoàn tất không huỷ được');
update public.ingredients set stock_gram = 52 where id = 'ing_kit_e';
select tests.eq((select trim_scale(stock_gram) from pg_temp.hang() where id = 'ing_kit_e'), 52::numeric, 'quản trị viên nhập thêm kho');
update public.kit_settings set free_ship_from_vnd = 40000;
select tests.eq(public.generate_recipe_kit('rcp_kit_mo', 100) ->> 'ship_fee_vnd', '0', 'đủ mức thì miễn phí ship');
select tests.ok((public.generate_recipe_kit('rcp_kit_pro', 100) ->> 'available')::boolean, 'quản trị viên dựng được bộ kit công thức Pro');

-- ---------------------------------------------------------------- Xoá tài khoản
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f1b2","role":"authenticated"}', true);
select tests.throws('select public.delete_my_account()', 'đang giao', 'còn đơn đang giao thì chưa xoá được tài khoản');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f1b1","role":"authenticated"}', true);
select id as d5 from public.create_kit_order('rcp_kit_mo', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'COD') \gset
reset role;
select trim_scale(stock_gram) as truoc from pg_temp.hang() where id = 'ing_kit_bo' \gset
set role authenticated;
select public.delete_my_account();
reset role;
select tests.eq((select concat_ws('|', status, coalesce(recipient, phone, province, address, 'trống'), user_id is null) from public.kit_orders where id = :'d5'), 'CANCELLED|trống|t', 'xoá tài khoản thì xoá thông tin người nhận và huỷ đơn chờ');
select tests.eq((select trim_scale(stock_gram) - :truoc from pg_temp.hang() where id = 'ing_kit_bo'), 100::numeric, 'và trả hàng về kho');
rollback;
