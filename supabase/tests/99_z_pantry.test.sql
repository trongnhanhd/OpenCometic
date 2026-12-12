-- Kiểm thử tủ nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.my_pantry;
create temp table _st11 as select id, status from public.recipes where id = 'rcp_sugar_scrub';
grant select on _st11 to authenticated;
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
create temp table _need as
  select distinct ingredient_id from public.recipe_items where recipe_id = 'rcp_sugar_scrub' and not is_optional and ingredient_id <> 'ing_aqua';
grant select on _need to authenticated;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.my_pantry (ingredient_id) select ingredient_id from _need;
select tests.eq((select required - have from public.pantry_matches(0) where recipe_id = 'rcp_sugar_scrub'), 0, 'đủ nguyên liệu thì công thức thiếu 0');
delete from public.my_pantry where ingredient_id = (select min(ingredient_id) from _need);
select tests.eq((select cardinality(missing) from public.pantry_matches(3) where recipe_id = 'rcp_sugar_scrub'), 1, 'thiếu một nguyên liệu được liệt kê');
select tests.ok(not exists (select 1 from public.pantry_matches(0) where recipe_id = 'rcp_sugar_scrub'), 'lọc theo số nguyên liệu thiếu tối đa');
select tests.ok(not exists (select 1 from public.pantry_matches(20) where recipe_id = 'rcp_body_lotion' and (select status from public.recipes where id = 'rcp_body_lotion') <> 'published'), 'không gợi ý công thức chưa xuất bản');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_pantry)::int, 0, 'người khác không thấy tủ nguyên liệu');
select tests.throws($$insert into public.my_pantry (user_id, ingredient_id) values ('00000000-0000-0000-0000-0000000000c1', 'ing_aloe')$$, 'permission denied', 'không thêm vào tủ của người khác');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.my_pantry;
update public.recipes r set status = s.status from _st11 s where s.id = r.id;
