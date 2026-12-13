-- Kiểm thử lượng còn lại và hạn dùng trong tủ nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
delete from public.my_pantry;
insert into public.my_pantry (ingredient_id, amount_g, expires_on, note) values ('ing_almond', 120, '2027-06-01', '  chai mới ');
select tests.eq((select note from public.my_pantry where ingredient_id = 'ing_almond'), 'chai mới', 'chuẩn hoá ghi chú');
select tests.throws($$update public.my_pantry set amount_g = -1 where ingredient_id = 'ing_almond'$$, 'check', 'lượng âm bị chặn');
update public.my_pantry set amount_g = 80.5, opened_on = '2026-12-01' where ingredient_id = 'ing_almond';
select tests.eq((select amount_g from public.my_pantry where ingredient_id = 'ing_almond')::numeric, 80.50::numeric, 'cập nhật lượng còn lại');
select tests.throws($$update public.my_pantry set user_id = '00000000-0000-0000-0000-0000000000c2'$$, 'permission', 'không đổi chủ sở hữu');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
update public.my_pantry set amount_g = 1;
select tests.eq((select count(*) from public.my_pantry)::int, 0, 'không thấy tủ người khác');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select amount_g from public.my_pantry where ingredient_id = 'ing_almond')::numeric, 80.50::numeric, 'người khác không sửa được');
delete from public.my_pantry;
reset role;

-- pantry_matches bỏ qua món đã dùng hết
reset role;
select set_config('request.jwt.claims', '', false);
select (select ri.recipe_id from public.recipe_items ri join public.recipes r on r.id = ri.recipe_id and r.status = 'published' and r.visibility = 'public'
        where not ri.is_optional and ri.ingredient_id <> 'ing_aqua' group by ri.recipe_id order by ri.recipe_id limit 1) as rid \gset
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.my_pantry (ingredient_id)
  select distinct ingredient_id from public.recipe_items where recipe_id = :'rid' and not is_optional and ingredient_id <> 'ing_aqua';
select tests.eq((select required - have from public.pantry_matches(0) where recipe_id = :'rid')::int, 0, 'đủ nguyên liệu khi không ghi lượng');
update public.my_pantry set amount_g = 0 where ingredient_id = (select min(ingredient_id) from public.my_pantry);
select tests.eq((select required - have from public.pantry_matches(3) where recipe_id = :'rid')::int, 1, 'món hết (0 g) tính là thiếu');
delete from public.my_pantry;
reset role;
