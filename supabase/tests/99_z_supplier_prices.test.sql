-- Kiểm thử giá tham khảo theo cửa hàng.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.suppliers;
insert into public.suppliers (name, url, status) values ('Shop Giá', 'https://shop-gia.vn', 'visible'), ('Shop Chờ', 'https://shop-cho.vn', 'pending');
select (select id from public.suppliers where name = 'Shop Giá')::text as sid \gset
select (select id from public.suppliers where name = 'Shop Chờ')::text as pid \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (%s, 'ing_almond', 50000, 100)$$, :pid), 'chưa được duyệt', 'cửa hàng chờ duyệt chưa nhận báo giá');
select tests.throws(format($$insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (%s, 'ing_almond', 10, 100)$$, :sid), 'check', 'giá quá thấp bị chặn');
insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g, note) values (:sid, 'ing_almond', 50000, 100, '  chai 100 ml ');
select tests.eq((select note from public.supplier_prices), 'chai 100 ml', 'chuẩn hoá ghi chú');
select tests.eq((select count(*) from public.supplier_ingredients where supplier_id = :sid and ingredient_id = 'ing_almond')::int, 1, 'tự ghi cửa hàng có bán');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (:sid, 'ing_almond', 90000, 100);
select tests.eq((select reports from public.supplier_price_stats where supplier_id = :sid)::int, 2, 'đếm hai báo giá');
select tests.eq((select median_vnd_per_g from public.supplier_price_stats where supplier_id = :sid)::numeric, 700.00::numeric, 'trung vị giá mỗi gam');
select tests.eq((select min_vnd_per_g from public.supplier_price_stats where supplier_id = :sid)::numeric, 500.00::numeric, 'giá thấp nhất mỗi gam');
update public.supplier_prices set price_vnd = 1000 where user_id = '00000000-0000-0000-0000-0000000000c1';
select tests.eq((select count(*) from public.supplier_prices where price_vnd = 1000)::int, 0, 'không sửa báo giá người khác');
update public.supplier_prices set status = 'hidden', price_vnd = 80000 where user_id = auth.uid();
select tests.eq((select status || price_vnd from public.supplier_prices where user_id = auth.uid()), 'visible80000', 'thành viên không tự ẩn hay hiện');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
update public.supplier_prices set status = 'hidden' where user_id = '00000000-0000-0000-0000-0000000000c2';
select set_config('request.jwt.claims', '', false);
set role anon;
select tests.eq((select count(*) from public.supplier_prices)::int, 1, 'khách không thấy báo giá bị ẩn');
select tests.eq((select reports from public.supplier_price_stats where supplier_id = :sid)::int, 1, 'thống kê bỏ báo giá bị ẩn');

reset role;
delete from public.suppliers;
