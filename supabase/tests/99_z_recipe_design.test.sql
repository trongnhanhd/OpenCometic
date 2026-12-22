-- Kiểm thử báo giá theo nơi mua và kế hoạch giá vốn / bộ kit: chỉ chủ sở hữu đọc và sửa được.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

select (select id from public.recipes where status = 'published' and visibility = 'public' order by id limit 1) as rid \gset
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.my_supplier_quotes (ingredient_id, supplier, price_vnd, pack_g) values ('ing_almond', 'Shop A', 120000, 500), ('ing_almond', 'Shop B', 70000, 250);
select tests.eq((select count(*) from public.my_supplier_quotes)::int, 2, 'một nguyên liệu có nhiều báo giá');
insert into public.my_supplier_quotes (ingredient_id, supplier, price_vnd, pack_g) values ('ing_almond', 'Shop A', 110000, 500)
  on conflict (user_id, ingredient_id, supplier) do update set ingredient_id = excluded.ingredient_id, supplier = excluded.supplier, price_vnd = excluded.price_vnd, pack_g = excluded.pack_g;
select tests.eq((select price_vnd from public.my_supplier_quotes where supplier = 'Shop A')::int, 110000, 'cùng nơi mua thì cập nhật giá');
select tests.throws($$insert into public.my_supplier_quotes (ingredient_id, supplier, price_vnd, pack_g) values ('ing_almond', 'Shop C', 0, 500)$$, 'check', 'giá 0 bị chặn');
select tests.throws($$insert into public.my_supplier_quotes (user_id, ingredient_id, supplier, price_vnd, pack_g) values ('00000000-0000-0000-0000-0000000000c2', 'ing_almond', 'X', 1, 1)$$, 'permission', 'không ghi hộ người khác');
insert into public.recipe_designs (recipe_id, data) values (:'rid', '{"kit_price": 150000}');
insert into public.recipe_designs (recipe_id, data) values (:'rid', '{"kit_price": 160000}')
  on conflict (recipe_id, user_id) do update set recipe_id = excluded.recipe_id, data = excluded.data;
select tests.eq((select (data->>'kit_price')::int from public.recipe_designs), 160000, 'lưu lại kế hoạch bộ kit');
select tests.throws(format($$insert into public.recipe_designs (recipe_id, data) values (%L, '[]')$$, 'rcp_khong_co'), '', 'kế hoạch phải thuộc công thức có thật');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_supplier_quotes)::int, 0, 'không thấy báo giá của người khác');
select tests.eq((select count(*) from public.recipe_designs)::int, 0, 'không thấy giá vốn của người khác');
delete from public.my_supplier_quotes;
delete from public.recipe_designs;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_supplier_quotes)::int, 2, 'người khác không xoá được');
delete from public.my_supplier_quotes;
delete from public.recipe_designs;
reset role;

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.my_supplier_quotes$$, 'permission', 'khách không đọc được báo giá');
select tests.throws($$select * from public.recipe_designs$$, 'permission', 'khách không đọc được giá vốn');
reset role;
select set_config('request.jwt.claims', '', false);
