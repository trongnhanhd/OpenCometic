-- Kiểm thử theo dõi nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.ingredient_watches;
delete from public.ingredient_offers;
delete from public.group_buys;
delete from public.member_areas;
delete from public.notifications where kind = 'watch';
insert into public.suppliers (name, url, status) values ('Shop theo dõi A', 'https://shop-theo-doi-a.vn', 'visible'), ('Shop theo dõi B', 'https://shop-theo-doi-b.vn', 'visible');
select (select id from public.suppliers where name = 'Shop theo dõi A')::text as sa \gset
select (select id from public.suppliers where name = 'Shop theo dõi B')::text as sb \gset
insert into public.member_areas (user_id, province) values
  ('00000000-0000-0000-0000-0000000000c1', 'ha-noi'), ('00000000-0000-0000-0000-0000000000c2', 'hue');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_watches (ingredient_id) values ('ing_squalane');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.ingredient_watches (ingredient_id, price_alerts) values ('ing_squalane', false);
select tests.eq((select count(*) from public.ingredient_watches)::int, 1, 'chỉ thấy danh sách theo dõi của mình');

-- Tin chia lẻ ở Hà Nội: c1 (Hà Nội) được báo, c2 (Huế) không
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
insert into public.ingredient_offers (ingredient_id, kind, amount_g, price_vnd, province) values ('ing_squalane', 'share', 50, 40000, 'ha-noi');
insert into public.group_buys (ingredient_id, pack_g, pack_price_vnd, province, deadline) values ('ing_squalane', 1000, 500000, 'hue', current_date + 5);
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'watch' and user_id = '00000000-0000-0000-0000-0000000000c1' and link like '/sharing/%')::int, 1, 'báo tin chia lẻ cùng tỉnh');
select tests.eq((select count(*) from public.notifications where kind = 'watch' and user_id = '00000000-0000-0000-0000-0000000000c2' and link like '/sharing/%')::int, 0, 'không báo tin khác tỉnh');
select tests.eq((select count(*) from public.notifications where kind = 'watch' and user_id = '00000000-0000-0000-0000-0000000000c2' and link like '/group-buys/%')::int, 1, 'báo mua chung cùng tỉnh');
set role authenticated;

-- Giá: 100.000 đ / 100 g, rồi 90.000 đ / 100 g (giảm 10%)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', false);
insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (:sa, 'ing_squalane', 100000, 100);
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'watch' and link like '/ingredients/%')::int, 0, 'báo giá đầu tiên không báo giảm');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', false);
insert into public.supplier_prices (supplier_id, ingredient_id, price_vnd, pack_g) values (:sb, 'ing_squalane', 98000, 100);
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'watch' and link like '/ingredients/%')::int, 0, 'giảm dưới 5% không báo');
set role authenticated;
update public.supplier_prices set price_vnd = 180000, pack_g = 200 where user_id = '00000000-0000-0000-0000-0000000000d2';
reset role;
select tests.eq((select title from public.notifications where kind = 'watch' and link like '/ingredients/%' and user_id = '00000000-0000-0000-0000-0000000000c1'), 'Giá Squalane giảm còn 90.000 đ / 100 g', 'báo giảm giá cho người bật báo giá');
select tests.eq((select count(*) from public.notifications where kind = 'watch' and link like '/ingredients/%' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 0, 'người tắt báo giá không nhận');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', false);
update public.supplier_prices set price_vnd = 160000 where user_id = '00000000-0000-0000-0000-0000000000d2';
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'watch' and link like '/ingredients/%')::int, 1, 'tối đa một báo giảm giá mỗi ngày');

reset role;
delete from public.ingredient_watches;
delete from public.ingredient_offers;
delete from public.group_buys;
delete from public.member_areas;
delete from public.supplier_prices where supplier_id in (:sa, :sb);
delete from public.suppliers where id in (:sa, :sb);
delete from public.notifications where kind = 'watch';
