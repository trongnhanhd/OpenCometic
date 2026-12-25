-- Mở bán bộ kit: tiền về tự xác nhận đơn, thông báo dẫn tới đơn, nhập giá và kho không ghi đè đơn vừa đặt.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
-- Cột kho và giá vốn không vai trò nào đọc thẳng được, nên kiểm thử xem qua hàm chạy quyền chủ
create function pg_temp.hang() returns table (id text, stock_gram numeric, price_per_gram numeric, min_pack_gram numeric) language sql security definer as
  $$ select id, stock_gram, price_per_gram, min_pack_gram from public.ingredients $$;
create function pg_temp.do_dung() returns table (id text, price_vnd integer) language sql security definer as $$ select id, price_vnd::integer from public.equipment $$;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f2a1', 'shop-admin@test', '{"display_name":"Quản trị bán hàng"}'),
  ('00000000-0000-0000-0000-00000000f2b1', 'shop-a@test', '{"display_name":"Người mua"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f2a1';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram) values
  ('ing_shop_bo', 'Bơ bán thử', 'Shop Butter', '{emollient}', 'approved', 100, 300, 50, 1000),
  ('ing_shop_cam', 'Chất cấm bán thử', 'Shop Banned', '{active}', 'approved', 0, null, null, 0);
insert into public.recipes (id, slug, title_vi, category, product_type, status, visibility, published_at, license) values
  ('rcp_shop', 'shop-kit', 'Bơ dưỡng bán thử', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_shop', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values ('rcp_shop', 'A', 'ing_shop_bo', 100);
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, hold_hours = 24, max_open_orders = 5, vietqr_ship_discount_vnd = 0;
select code as tinh from public.vn_provinces order by code limit 1 \gset

create function pg_temp.pay(p_id text, p_amount bigint, p_content text) returns text language sql as $$
  select public.sepay_apply(jsonb_build_object('id', p_id, 'transferType', 'in', 'transferAmount', p_amount, 'content', p_content, 'transactionDate', '2027-01-24 10:00:00'))
$$;
create function pg_temp.st(p_id uuid) returns text language sql as $$ select status from public.kit_orders where id = p_id $$;

-- ---------------------------------------------------------------- Đặt đơn, thông báo có đường dẫn
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f2b1","role":"authenticated"}', true);
select id as d1, payment_code as m1, total_vnd as t1 from public.create_kit_order('rcp_shop', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR') \gset
select id as d2, payment_code as m2 from public.create_kit_order('rcp_shop', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'COD') \gset
select id as d3, payment_code as m3 from public.create_kit_order('rcp_shop', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR') \gset
select id as d4, payment_code as m4 from public.create_kit_order('rcp_shop', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR') \gset
select public.update_kit_order(:'d3', 'CANCELLED');
select tests.throws($$select * from public.kit_catalog('ingredient')$$, 'Chỉ quản trị viên', 'thành viên không xem bảng giá quản trị');
select tests.throws('select * from public.kit_coverage()', 'Chỉ quản trị viên', 'thành viên không xem số công thức bán được');
select tests.throws($$select public.save_kit_catalog('[{"kind":"ingredient","id":"ing_shop_bo","price":1,"pack":1,"stock":9,"stock_seen":0}]')$$, 'Chỉ quản trị viên', 'thành viên không sửa giá');
select tests.throws($$select public.sepay_apply('{}')$$, 'permission denied', 'không tự báo tiền về');
reset role;
select tests.eq((select link from public.notifications where user_id = '00000000-0000-0000-0000-00000000f2a1' and title like '%' || :'m1'), '/admin/bo-kit#don-' || :'d1', 'quản trị viên được dẫn tới đơn mới');

-- ---------------------------------------------------------------- Tiền về
select set_config('request.jwt.claims', '', true);
select tests.eq(:'t1'::int, 60000, 'tổng tiền');
select tests.eq(pg_temp.pay('kit-1', 40000, 'chuyen tien ' || lower(:'m1')), 'partial', 'chuyển thiếu');
select tests.eq(pg_temp.st(:'d1'), 'PENDING_PAYMENT', 'chưa đủ tiền thì đơn vẫn chờ');
select tests.eq(pg_temp.pay('kit-2', 20000, 'SEVQR ' || :'m1'), 'applied', 'chuyển nốt phần còn lại');
select tests.eq((select concat_ws('|', status, paid_at is not null, hold_until is null) from public.kit_orders where id = :'d1'), 'PAID|t|t', 'đơn tự xác nhận và hết hạn giữ');
select tests.eq(pg_temp.pay('kit-2', 20000, :'m1'), 'duplicate', 'SePay gửi lại thì bỏ qua');
select tests.eq((select link from public.notifications where user_id = '00000000-0000-0000-0000-00000000f2a1' and title like '%' || :'m1' || ' đã thanh toán%'), '/admin/don-hang?tt=PAID#don-' || :'d1', 'quản trị viên biết cần gửi hàng');
select tests.eq((select link from public.notifications where user_id = '00000000-0000-0000-0000-00000000f2b1' and title like 'Đã nhận thanh toán%' || :'m1'), '/cua-toi/don-hang/' || :'d1', 'người mua biết tiền đã tới');
select tests.eq(pg_temp.pay('kit-3', 60000, :'m1'), 'review', 'trả lần hai thì cần xem');
select tests.eq(pg_temp.pay('kit-4', 60000, :'m2'), 'review', 'chuyển khoản cho đơn COD thì cần xem');
select tests.eq(pg_temp.st(:'d2'), 'PENDING_PAYMENT', 'đơn COD không đổi');
select tests.eq(pg_temp.pay('kit-5', 60000, :'m3'), 'review', 'đơn đã huỷ thì cần xem');
select tests.eq(pg_temp.st(:'d3'), 'CANCELLED', 'đơn đã huỷ không sống lại');
update public.kit_orders set hold_until = now() - interval '1 hour' where id = :'d4';
select tests.eq(pg_temp.pay('kit-6', 65000, :'m4'), 'applied', 'tiền về muộn nhưng hàng còn giữ thì vẫn nhận');
select tests.eq((select concat_ws('|', o.status, b.note) from public.kit_orders o join public.bank_transactions b on b.kit_order_id = o.id where o.id = :'d4'), 'PAID|Chuyển dư 5000 đ', 'ghi chú tiền dư');
select tests.eq((select stock_gram from pg_temp.hang() where id = 'ing_shop_bo'), 700.00, 'tiền về không đổi kho');

-- ---------------------------------------------------------------- Nhập giá và kho
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f2a1","role":"authenticated"}', true);
select tests.eq((select concat_ws('|', trim_scale(price_vnd), trim_scale(pack_gram), trim_scale(stock), recipes) from public.kit_catalog('ingredient', 'dang-dung', 'BO ban thu')), '300|50|700|1', 'bảng giá cho quản trị viên');
select tests.eq((select count(*) from public.kit_catalog('ingredient', 'tat-ca', 'aqua') where item_id = 'ing_aqua')::int + (select count(*) from public.kit_catalog('ingredient', 'tat-ca', 'ban thu'))::int, 1, 'không liệt kê nước và chất cấm');
select tests.eq((select count(*) || '/' || max(total) from public.kit_catalog('equipment', 'tat-ca', '', 2, 1)), '2/5', 'phân trang vẫn biết tổng số món');
select tests.eq((select count(*) from public.kit_catalog('ingredient', 'chua-gia', 'ban thu'))::int + (select count(*) from public.kit_catalog('ingredient', 'het', 'ban thu'))::int, 0, 'món có giá và còn hàng không nằm trong hai mục cần xử lý');
select tests.ok((select sellable >= 1 and total >= sellable from public.kit_coverage()), 'đếm công thức bán được');
select public.update_kit_order(:'d2', 'SHIPPING', 'VN123');
reset role;
select tests.eq((select link from public.notifications where user_id = '00000000-0000-0000-0000-00000000f2b1' and title like '%' || :'m2' || ' đã được gửi'), '/cua-toi/don-hang/' || :'d2', 'người mua được dẫn tới đơn của mình');
set role authenticated;
-- Trang mở lúc kho 1.000 g, trong lúc nhập có đơn lấy 300 g; nhập thêm 500 g thì còn 1.200 g
select tests.eq(public.save_kit_catalog('[{"kind":"ingredient","id":"ing_shop_bo","price":320,"pack":25,"stock":1500,"stock_seen":1000},{"kind":"equipment","id":"eq_beaker","price":25000,"pack":null,"stock":4,"stock_seen":0}]'), 2, 'lưu hai món');
select tests.eq((select concat_ws('|', price_per_gram, min_pack_gram, stock_gram) from pg_temp.hang() where id = 'ing_shop_bo'), '320.00|25.00|1200.00', 'chỉ cộng phần chênh vào kho');
select tests.eq((select price_vnd from pg_temp.do_dung() where id = 'eq_beaker'), 25000, 'giá dụng cụ');
select tests.throws($$select public.save_kit_catalog('[{"kind":"ingredient","id":"ing_shop_bo","price":320,"pack":25,"stock":0,"stock_seen":1500}]')$$, 'Vừa có đơn', 'không để kho âm');
select tests.throws($$select public.save_kit_catalog('[{"kind":"ingredient","id":"ing_khong_co","price":320,"pack":25,"stock":0,"stock_seen":0}]')$$, 'Không tìm thấy', 'món không có thật');
select tests.eq(public.save_kit_catalog('[{"kind":"ingredient","id":"ing_shop_bo","price":null,"pack":null,"stock":1200,"stock_seen":1200}]'), 1, 'ngừng bán một món');
select tests.ok(not (public.generate_recipe_kit('rcp_shop', 100) ->> 'available')::boolean, 'ngừng bán thì không đặt được');
rollback;
