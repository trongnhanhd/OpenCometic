-- Kiểm thử “Kết thúc” công thức: chỉ người soạn ghi được, chỉ thấy của mình.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
create temp table _fin as select id, author_id from public.recipes where id = 'rcp_sugar_scrub';
grant select on _fin to authenticated;
update public.recipes set author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_finishes (recipe_id) values ('rcp_sugar_scrub');
select tests.eq((select count(*) from public.recipe_finishes)::int, 1, 'người soạn kết thúc được công thức của mình');
select tests.throws($$insert into public.recipe_finishes (user_id, recipe_id) values ('00000000-0000-0000-0000-0000000000c2', 'rcp_sugar_scrub')$$, 'row-level security', 'không ghi thay người khác');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_finishes)::int, 0, 'người khác không thấy');
select tests.throws($$insert into public.recipe_finishes (recipe_id) values ('rcp_sugar_scrub')$$, 'row-level security', 'không kết thúc công thức của người khác');
delete from public.recipe_finishes;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_finishes)::int, 1, 'người khác không xoá được');
delete from public.recipe_finishes where recipe_id = 'rcp_sugar_scrub';
select tests.eq((select count(*) from public.recipe_finishes)::int, 0, 'mở lại được');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select 1 from public.recipe_finishes$$, 'permission denied', 'khách không đọc được');

reset role;
update public.recipes r set author_id = f.author_id from _fin f where r.id = f.id;
drop table _fin;
