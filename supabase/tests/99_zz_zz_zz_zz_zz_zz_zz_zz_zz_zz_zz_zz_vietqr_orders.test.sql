-- Cổng VietQR và trang Đơn hàng bộ kit: mã ngắn, biên lai, đóng gói, giao hàng, đánh giá, quyền xem địa chỉ người mua.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f3a1', 'vq-admin@test', '{"display_name":"Quản trị"}'),
  ('00000000-0000-0000-0000-00000000f3a2', 'vq-mod@test', '{"display_name":"Điều hành"}'),
  ('00000000-0000-0000-0000-00000000f3b1', 'vq-buyer@test', '{"display_name":"Lan"}'),
  ('00000000-0000-0000-0000-00000000f3b2', 'vq-other@test', '{"display_name":"Người lạ"}'),
  ('00000000-0000-0000-0000-00000000f3c1', 'vq-seller@test', '{"display_name":"Người bán"}');
select set_config('opencosmetic.premium_grant', 'on', true);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f3a1';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000f3a2';
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-00000000f3c1';
select set_config('opencosmetic.premium_grant', 'off', true);
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram) values
  ('ing_vq_bo', 'Bơ thử VietQR', 'Vietqr Butter', '{emollient}', 'approved', 100, 300, 50, 5000);
insert into public.recipes (id, slug, title_vi, category, product_type, status, visibility, published_at, license) values
  ('rcp_vq', 'vq-kit', 'Bơ dưỡng thử', 'body_care', 'leave_on', 'published', 'public', now(), 'CC-BY-SA-4.0');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_vq', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values ('rcp_vq', 'A', 'ing_vq_bo', 100);
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, hold_hours = 24, max_open_orders = 9, vietqr_ship_discount_vnd = 0;
select code as tinh from public.vn_provinces order by code limit 1 \gset

create function pg_temp.la(p text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000' || p, 'role', 'authenticated')::text, true) $$;
create function pg_temp.pay(p_id text, p_amount bigint, p_content text) returns text language sql security definer as $$
  select public.sepay_apply(jsonb_build_object('id', p_id, 'transferType', 'in', 'transferAmount', p_amount, 'content', p_content, 'transactionDate', '2027-02-07 10:00:00')) $$;
create function pg_temp.bao(p_user text, p_title text) returns bigint language sql security definer as $$
  select count(*) from public.notifications where user_id = ('00000000-0000-0000-0000-00000000' || p_user)::uuid and title like p_title $$;

-- ---------------------------------------------------------------- Mã ngắn và tiền tự về
set role authenticated;
select pg_temp.la('f3b1');
select id as d1, payment_code as m1, total_vnd as t1 from public.create_kit_order('rcp_vq', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR') \gset
select id as d2, payment_code as m2, total_vnd as t2 from public.create_kit_order('rcp_vq', 100, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'VIETQR') \gset
select id as p1, payment_code as n1, price_vnd as g1 from public.create_premium_order('month_1') \gset
select tests.ok(:'m1' ~ '^OCKIT[0-9]{6}$' and :'n1' ~ '^OCPRO[0-9]{6}$', 'mã đơn ngắn, chỉ có số phía sau');
select tests.throws($$select public.new_payment_code('KIT')$$, 'permission denied', 'không tự tạo mã');
select tests.eq(public.my_payment(:'m1') ->> 'state', 'waiting', 'chủ đơn thấy đang chờ tiền');
select tests.eq(pg_temp.pay('vq-1', 10000, 'SEVQR OC KIT ' || right(:'m1', 6) || ' FT2703'), 'partial', 'nhận mã có dấu cách và tiền tố ngân hàng');
select tests.eq((public.my_payment(:'m1') ->> 'received')::int, 10000, 'thấy số tiền đã nhận khi chuyển thiếu');
select pg_temp.la('f3b2');
select tests.ok(public.my_payment(:'m1') is null, 'người khác không hỏi được đơn này');
select tests.throws(format('select public.send_payment_receipt(%L, %L)', :'m1', '00000000-0000-0000-0000-00000000f3b2/a.jpg'), 'Không tìm thấy đơn', 'người khác không gửi được biên lai');
select pg_temp.la('f3b1');
select tests.throws(format('select public.send_payment_receipt(%L, %L)', :'m1', '00000000-0000-0000-0000-00000000f3b2/a.jpg'), 'chọn ảnh', 'không gắn ảnh trong thư mục người khác');
select public.send_payment_receipt(:'m1', '00000000-0000-0000-0000-00000000f3b1/a.jpg', ' chuyển lúc 10h ');
select tests.throws(format('select public.send_payment_receipt(%L, %L)', :'m1', '00000000-0000-0000-0000-00000000f3b1/b.jpg'), 'đang chờ duyệt', 'mỗi đơn một biên lai chờ duyệt');
select tests.eq(pg_temp.bao('f3a1', 'Biên lai đơn % chờ duyệt'), 1::bigint, 'quản trị viên được báo');
select tests.eq(pg_temp.pay('vq-2', :'t1'::bigint - 10000, 'ockit' || right(:'m1', 6)), 'applied', 'chữ thường, viết liền vẫn khớp; đủ tiền thì xong');
select tests.eq(public.my_payment(:'m1') ->> 'state', 'paid', 'cổng thanh toán thấy đã xong');
select tests.eq(public.my_payment(:'m1') ->> 'receipt', 'closed', 'tiền tự về thì biên lai khép lại');
select tests.eq(pg_temp.pay('vq-3', :'g1'::bigint, 'OC.PRO.' || right(:'n1', 6)), 'applied', 'gói Pro nhận mã mới');
select tests.eq(public.my_payment(:'n1') ->> 'state', 'paid', 'gói Pro kích hoạt');

-- ---------------------------------------------------------------- Duyệt biên lai bằng tay
select public.send_payment_receipt(:'m2', '00000000-0000-0000-0000-00000000f3b1/c.jpg');
select tests.throws($$insert into public.payment_receipts (payment_code) values ('x')$$, 'permission denied', 'không ghi thẳng vào bảng');
select tests.throws($$select public.decide_payment_receipt(1, true)$$, 'Chỉ quản trị viên', 'khách không tự duyệt');
select pg_temp.la('f3a2');
select tests.eq((select count(*) from public.payment_receipts), 0::bigint, 'điều hành viên không xem biên lai');
select tests.throws($$select public.decide_payment_receipt(1, true)$$, 'Chỉ quản trị viên', 'điều hành viên không duyệt được');
select pg_temp.la('f3a1');
select id as r1 from public.payment_receipts where payment_code = :'m2' \gset
select tests.throws(format('select public.decide_payment_receipt(%s, false, %L)', :'r1', ' '), 'ghi lý do', 'từ chối phải có lý do');
select public.decide_payment_receipt(:'r1', false, 'Ảnh mờ');
select pg_temp.la('f3b1');
select tests.eq(public.my_payment(:'m2') ->> 'reply', 'Ảnh mờ', 'khách thấy lý do');
select public.send_payment_receipt(:'m2', '00000000-0000-0000-0000-00000000f3b1/d.jpg');
select pg_temp.la('f3a1');
select id as r2 from public.payment_receipts where payment_code = :'m2' and status = 'pending' \gset
select public.decide_payment_receipt(:'r2', true);
select tests.eq((select status from public.kit_orders where id = :'d2'), 'PAID', 'duyệt thì đơn đã thanh toán');
select tests.eq((select status from public.payment_receipts where id = :'r2'), 'approved', 'biên lai ghi là đã duyệt');
select tests.throws(format('select public.decide_payment_receipt(%s, true)', :'r2'), 'đã được xử lý', 'không duyệt hai lần');

-- ---------------------------------------------------------------- Đơn OpenCosmetic: giao, nhận, đánh giá
select pg_temp.la('f3b1');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d2', 'COMPLETED'), 'Chỉ quản trị viên', 'chưa giao thì chưa báo nhận được');
select tests.throws(format('select public.update_kit_order(%L, %L, %L)', :'d2', 'SHIPPING', 'X'), 'Chỉ quản trị viên', 'người mua không đổi vận đơn');
select tests.throws(format('select public.rate_kit_order(%L, 5)', :'d2'), 'sau khi đã nhận', 'chưa nhận thì chưa đánh giá');
select pg_temp.la('f3a1');
select public.update_kit_order(:'d2', 'SHIPPING', 'GHN77', 'Giao Hàng Nhanh');
select pg_temp.la('f3b2');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d2', 'COMPLETED'), 'Không tìm thấy đơn', 'người lạ không báo nhận thay');
select pg_temp.la('f3b1');
select public.update_kit_order(:'d2', 'COMPLETED', 'SUA', 'SUA');
select tests.eq((select concat_ws('|', status, carrier, tracking_code) from public.kit_orders where id = :'d2'), 'COMPLETED|Giao Hàng Nhanh|GHN77', 'báo nhận không sửa được vận đơn');
select tests.throws(format('select public.rate_kit_order(%L, 6)', :'d2'), '1 đến 5', 'số sao sai');
select public.rate_kit_order(:'d2', 4, ' Đóng gói gọn ');
select tests.eq((select concat_ws('|', rating, review) from public.kit_orders where id = :'d2'), '4|Đóng gói gọn', 'đã lưu đánh giá');

-- ---------------------------------------------------------------- Đơn thành viên bán: đóng gói, giao, thống kê, quyền xem
select pg_temp.la('f3c1');
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province, ship_fee_vnd) values ('rcp_vq', 'Kit thử', 100, 100000, :'tinh', 20000) returning id as k \gset
select pg_temp.la('f3b1');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment) values (:'k', 2, 'Lan', '0912345678', :'tinh', '12 Lê Lợi', 'cod') returning id as q \gset
select tests.throws(format('update public.kit_requests set carrier = %L where id = %s', 'X', :'q'), 'permission denied', 'không sửa thẳng đơn vị vận chuyển');
select tests.throws(format('update public.kit_requests set packed_at = now() where id = %s', :'q'), 'permission denied', 'không tự ghi đã đóng gói');
select tests.throws(format('select public.pack_kit_request(%s)', :'q'), 'Không tìm thấy đơn', 'người mua không báo đóng gói');
select pg_temp.la('f3c1');
select tests.throws(format('select public.pack_kit_request(%s)', :'q'), 'vừa thay đổi', 'phải nhận đơn trước');
update public.kit_requests set status = 'accepted' where id = :'q';
select public.pack_kit_request(:'q');
select tests.throws(format('select public.pack_kit_request(%s)', :'q'), 'vừa thay đổi', 'không đóng gói hai lần');
select tests.eq((select concat_ws('|', waiting, shipping, revenue_vnd) from public.kit_seller_stats()), '1|0|0', 'một đơn chờ xử lý');
select tests.throws(format('select public.ship_kit_request(%s, %L)', :'q', 'Giao Hàng Nhanh'), 'nhập mã vận đơn', 'hãng vận chuyển thì cần mã');
select tests.throws(format('select public.ship_kit_request(%s, %L, %L)', :'q', ' ', 'A1'), 'chọn đơn vị', 'cần đơn vị vận chuyển');
select public.ship_kit_request(:'q', 'Giao Hàng Nhanh', ' GHN  01 ');
select tests.eq((select concat_ws('|', status, carrier, tracking_code, shipped_at is not null) from public.kit_requests where id = :'q'), 'shipped|Giao Hàng Nhanh|GHN 01|t', 'chuyển sang đang giao');
select public.ship_kit_request(:'q', 'Viettel Post', 'VT2');
select tests.eq(pg_temp.bao('f3b1', 'Mã vận đơn của đơn bộ kit %'), 1::bigint, 'sửa mã thì báo người mua');
select pg_temp.la('f3b2');
select tests.throws(format('select public.ship_kit_request(%s, %L, %L)', :'q', 'X1', 'Y'), 'Không tìm thấy đơn', 'người lạ không đổi vận đơn');
select tests.eq((select count(*) from public.kit_requests where id = :'q'), 0::bigint, 'người lạ không thấy đơn');
select pg_temp.la('f3a2');
select tests.eq((select count(*) from public.kit_requests where id = :'q'), 0::bigint, 'điều hành viên không thấy địa chỉ khi không có khiếu nại');
select pg_temp.la('f3b1');
select public.open_kit_dispute(:'q', 'khong-nhan', 'Chờ mãi chưa thấy hàng');
select pg_temp.la('f3a2');
select tests.eq((select count(*) from public.kit_requests where id = :'q'), 1::bigint, 'có khiếu nại thì ban quản trị xem được để giải quyết');
select pg_temp.la('f3b1');
update public.kit_requests set status = 'received' where id = :'q';
select pg_temp.la('f3c1');
select tests.eq((select concat_ws('|', waiting, shipping, revenue_vnd, sold) from public.kit_seller_stats()), '0|0|200000|1', 'doanh thu tháng này không gồm phí gửi');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws(format('select public.my_payment(%L)', :'m1'), 'permission denied', 'khách không hỏi được');
reset role;
rollback;
\o
\echo vietqr_orders: ok
