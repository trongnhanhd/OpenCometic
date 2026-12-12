-- Kiểm thử danh bạ nơi mua nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.suppliers;
delete from public.notifications;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.suppliers (name, url) values ('Shop A', 'http://shop-a.vn')$$, 'check', 'chỉ nhận https');
insert into public.suppliers (name, url, city, ships_nationwide) values (' Shop A ', 'https://shop-a.vn/', 'Hà Nội', true);
select tests.eq((select status from public.suppliers), 'pending', 'cửa hàng mới chờ duyệt');
select tests.eq((select url from public.suppliers), 'https://shop-a.vn', 'chuẩn hoá đường dẫn');
select tests.throws($$insert into public.suppliers (name, url) values ('Shop A lần 2', 'https://SHOP-A.vn')$$, 'unique', 'không trùng website');
select (select id from public.suppliers)::text as sid \gset
select tests.throws(format($$insert into public.supplier_ingredients (supplier_id, ingredient_id) values (%s, 'ing_almond')$$, :sid), 'chưa được duyệt', 'chưa duyệt thì chưa thêm nguyên liệu');
select tests.throws(format($$select public.moderate_supplier(%s, 'visible')$$, :sid), 'điều hành viên', 'thành viên không tự duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.suppliers)::int, 0, 'người khác chưa thấy cửa hàng chờ duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.moderate_supplier(%s, 'hidden', ' ')$$, :sid), 'lý do', 'ẩn cần lý do');
select public.moderate_supplier(:sid, 'visible');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.notifications where link = '/suppliers/' || :sid)::int, 1, 'người gửi nhận thông báo');
insert into public.supplier_ingredients (supplier_id, ingredient_id) values (:sid, 'ing_almond');
select tests.throws(format($$insert into public.supplier_reviews (supplier_id, stars) values (%s, 5)$$, :sid), 'tự đánh giá', 'không tự đánh giá cửa hàng mình gửi');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.supplier_ingredients where ingredient_id = 'ing_almond')::int, 1, 'thấy nguyên liệu của cửa hàng đã duyệt');
select tests.eq((select count(*) from public.supplier_ingredients where supplier_id = :sid)::int, 1, 'đọc theo cửa hàng');
delete from public.supplier_ingredients where supplier_id = :sid;
select tests.eq((select count(*) from public.supplier_ingredients)::int, 1, 'không gỡ dòng người khác thêm');
insert into public.supplier_reviews (supplier_id, stars, body) values (:sid, 4, 'Giao nhanh, đóng gói kỹ');
update public.supplier_reviews set status = 'hidden', stars = 5 where supplier_id = :sid;
select tests.eq((select status || stars from public.supplier_reviews), 'visible5', 'thành viên không tự đổi trạng thái đánh giá');
select tests.throws(format($$insert into public.supplier_reviews (supplier_id, stars) values (%s, 3)$$, :sid), 'duplicate', 'mỗi người một đánh giá');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
update public.supplier_reviews set status = 'hidden' where supplier_id = :sid;
select set_config('request.jwt.claims', '', false);
set role anon;
select tests.eq((select count(*) from public.supplier_reviews)::int, 0, 'khách không thấy đánh giá bị ẩn');
select tests.eq((select count(*) from public.suppliers)::int, 1, 'khách thấy cửa hàng đã duyệt');

reset role;
delete from public.suppliers;
delete from public.notifications;
delete from public.moderation_events where entity_type = 'supplier';
