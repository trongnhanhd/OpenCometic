-- Kiểm thử cửa hàng liên kết: yêu cầu liên kết, duyệt, giá niêm yết, lượt bấm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.suppliers;
delete from public.notifications;

-- c1 gửi cửa hàng, b1 duyệt
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.suppliers (name, url, city) values ('Shop Liên Kết', 'https://www.shop-lk.vn', 'Hà Nội');
select (select id from public.suppliers)::text as sid \gset

-- c2 (chủ thật) chưa gửi được khi cửa hàng chưa duyệt
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.supplier_claims (supplier_id, proof, contact) values (%s, 'Mã đặt ở chân trang web', 'zalo 0900000000')$$, :sid), 'gói Pro', 'chưa có gói Pro thì chưa liên kết được');
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c2';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.supplier_claims (supplier_id, proof, contact) values (%s, 'Mã đặt ở chân trang web', 'zalo 0900000000')$$, :sid), 'chưa được duyệt', 'chỉ liên kết cửa hàng đã duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_supplier(:sid, 'visible');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.supplier_claims (supplier_id, proof, contact, verify_code) values (%s, 'Mã đặt ở chân trang web', 'zalo 0900000000', 'tu-dat')$$, :sid), 'permission', 'không tự đặt mã xác minh');
insert into public.supplier_claims (supplier_id, proof, contact) values (:sid, 'Mã đặt ở chân trang web', 'zalo 0900000000');
select tests.ok((select verify_code like 'oc-%' from public.supplier_claims), 'mã xác minh do hệ thống tạo');
select tests.eq((select status from public.supplier_claims), 'pending', 'yêu cầu chờ duyệt');
select tests.throws(format($$insert into public.supplier_claims (supplier_id, proof, contact) values (%s, 'Gửi lần hai cho chắc', 'zalo 0900000000')$$, :sid), 'duplicate', 'mỗi lúc một yêu cầu chờ');
select tests.throws(format($$insert into public.supplier_listings (supplier_id, ingredient_id, pack_g, price_vnd) values (%s, 'ing_almond', 100, 50000)$$, :sid), 'Chỉ chủ', 'chưa duyệt thì chưa đăng giá');
select (select id from public.supplier_claims)::text as cid \gset
select tests.throws(format($$select public.review_supplier_claim(%s, true)$$, :cid), 'điều hành viên', 'thành viên không tự duyệt');
select tests.throws($$update public.supplier_claims set status = 'approved'$$, 'permission', 'không tự đổi trạng thái yêu cầu');

-- c1 không thấy yêu cầu của c2
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.supplier_claims)::int, 0, 'không thấy yêu cầu của người khác');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.review_supplier_claim(%s, false, ' ')$$, :cid), 'lý do', 'từ chối cần lý do');
select public.review_supplier_claim(:cid, true);
select tests.eq((select owner_id::text from public.suppliers where id = :sid), '00000000-0000-0000-0000-0000000000c2', 'đã gán chủ cửa hàng');

-- Chủ cửa hàng quản lý trang
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.notifications where link = '/suppliers/' || :sid || '/quan-ly')::int, 1, 'chủ cửa hàng nhận thông báo');
select public.update_partner_supplier(:sid, 'Shop Liên Kết Official', 'Hà Nội', null, true, 'Nguyên liệu có COA', 'zalo 0900000000', true);
select tests.eq((select name || ships_nationwide::text || offers_coa::text from public.suppliers where id = :sid), 'Shop Liên Kết Officialtruetrue', 'sửa thông tin cửa hàng');
select tests.throws($$update public.suppliers set url = 'https://khac.vn'$$, 'permission', 'không tự đổi website');
insert into public.supplier_listings (supplier_id, ingredient_id, title, pack_g, price_vnd, product_url)
  values (:sid, 'ing_almond', 'Dầu hạnh nhân 100ml', 100, 55000, 'https://shop-lk.vn/dau-hanh-nhan');
insert into public.supplier_listings (supplier_id, ingredient_id, pack_g, price_vnd, product_url)
  values (:sid, 'ing_almond', 500, 200000, 'https://shopee.vn/dau-hanh-nhan-500');
select tests.throws(format($$insert into public.supplier_listings (supplier_id, ingredient_id, pack_g, price_vnd, product_url) values (%s, 'ing_almond', 1000, 300000, 'https://shop-lk.vn.lua-dao.com/x')$$, :sid), 'Link sản phẩm', 'chặn link ngoài website');
select tests.throws(format($$insert into public.supplier_listings (supplier_id, ingredient_id, pack_g, price_vnd, product_url) values (%s, 'ing_almond', 1000, 300000, 'https://evil.com/?u=https://shop-lk.vn')$$, :sid), 'Link sản phẩm', 'chặn link giả tên miền');
update public.supplier_listings set status = 'hidden' where pack_g = 100;
select tests.eq((select status from public.supplier_listings where pack_g = 100), 'visible', 'chủ không tự đổi trạng thái ẩn');
select tests.eq((select count(*) from public.supplier_ingredients where supplier_id = :sid and ingredient_id = 'ing_almond')::int, 1, 'đăng giá thì ghi luôn có bán');
select tests.throws(format($$insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (%s, 'ing_almond', 10000, 100)$$, :sid), 'Chủ cửa hàng', 'chủ không báo giá cộng đồng');
select tests.throws(format($$insert into public.supplier_reviews (supplier_id, stars) values (%s, 5)$$, :sid), 'Chủ cửa hàng', 'chủ không tự đánh giá');
select (select id from public.supplier_listings where pack_g = 100)::text as lid \gset
select tests.eq(public.supplier_go(:sid, :lid), 'https://shop-lk.vn/dau-hanh-nhan', 'chủ bấm vẫn ra link');
select tests.eq((select count(*) from public.supplier_clicks)::int, 0, 'chủ bấm không đếm');

-- Người khác: không sửa giá, bấm thì đếm
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.supplier_listings (supplier_id, ingredient_id, pack_g, price_vnd) values (%s, 'ing_almond', 250, 90000)$$, :sid), 'Chỉ chủ', 'người khác không đăng giá');
update public.supplier_listings set price_vnd = 1000;
select tests.eq((select min(price_vnd) from public.supplier_listings), 55000, 'người khác không sửa giá');
select tests.eq((select count(*) from public.supplier_listings)::int, 2, 'thành viên thấy giá niêm yết');
select tests.eq((select count(*) from public.supplier_clicks)::int, 0, 'thành viên không xem lượt bấm');
select tests.throws(format($$select public.unlink_supplier_partner(%s)$$, :sid), 'Chỉ chủ', 'người khác không gỡ liên kết');

select set_config('request.jwt.claims', '', false);
set role anon;
select tests.eq((select count(*) from public.supplier_listings)::int, 2, 'khách thấy giá niêm yết');
select tests.eq(public.supplier_go(:sid, :lid), 'https://shop-lk.vn/dau-hanh-nhan', 'khách bấm ra link sản phẩm');
select tests.eq(public.supplier_go(:sid, 999999), 'https://www.shop-lk.vn', 'link lạ thì về website cửa hàng');
select tests.throws($$select * from public.supplier_clicks$$, 'permission', 'khách không đọc lượt bấm');
select tests.throws($$select * from public.supplier_claims$$, 'permission', 'khách không đọc yêu cầu liên kết');
select tests.eq((select count(*) from public.partner_suppliers)::int, 1, 'khách thấy cửa hàng liên kết đang hoạt động');

-- Chủ hết gói Pro: tạm ẩn bảng giá, không đếm lượt bấm, không sửa được
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000000c2';
set role anon;
select tests.eq((select count(*) from public.supplier_listings)::int, 0, 'hết Pro thì ẩn bảng giá');
select tests.eq((select count(*) from public.partner_suppliers)::int, 0, 'hết Pro thì mất huy hiệu');
select tests.eq(public.supplier_go(:sid, :lid), 'https://www.shop-lk.vn', 'hết Pro thì link về website');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.supplier_listings)::int, 2, 'chủ vẫn thấy bảng giá của mình');
select tests.throws($$update public.supplier_listings set price_vnd = 60000 where pack_g = 100$$, 'gói Pro', 'hết Pro thì không sửa giá');
select tests.throws(format($$select public.update_partner_supplier(%s, 'Tên mới', null, null, true, null, null, true)$$, :sid), 'gói Pro', 'hết Pro thì không sửa thông tin');
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c2';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select sum(clicks) from public.supplier_clicks where listing_id = :lid)::int, 1, 'chủ xem được lượt bấm sản phẩm');
select tests.eq((select sum(clicks) from public.supplier_clicks where listing_id = 0)::int, 1, 'đếm cả lượt về website');

-- Ban quản trị ẩn một giá, gỡ liên kết
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
update public.supplier_listings set status = 'hidden' where pack_g = 500;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.supplier_listings)::int, 1, 'giá bị ẩn không hiện công khai');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.unlink_supplier_partner(%s)$$, :sid), 'lý do', 'gỡ liên kết người khác cần lý do');
select public.unlink_supplier_partner(:sid, 'Không còn kinh doanh');
select tests.eq((select count(*) from public.supplier_listings)::int, 0, 'gỡ liên kết thì xoá giá niêm yết');
select tests.ok((select owner_id is null and not offers_coa from public.suppliers where id = :sid), 'cửa hàng về lại danh bạ thường');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c2';
delete from public.suppliers;
delete from public.notifications;
delete from public.moderation_events where entity_type = 'supplier';
