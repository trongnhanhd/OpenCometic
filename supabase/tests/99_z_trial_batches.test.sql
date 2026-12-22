-- Mẻ thử của công thức chưa xuất bản: tác giả ghi được, người khác không ghi và không thấy.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
create temp table _tb as select id, status, author_id from public.recipes where id = 'rcp_sugar_scrub';
delete from public.recipe_makes where recipe_id = 'rcp_sugar_scrub';
set session_replication_role = replica;
update public.recipes set status = 'pending_review', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';
set session_replication_role = origin;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_makes (recipe_id, batch_g) values ('rcp_sugar_scrub', 50);
select (select id from public.recipe_makes where recipe_id = 'rcp_sugar_scrub')::text as mid \gset
insert into public.make_checks (make_id, week, note) values (:mid, 1, 'riêng tư');
select tests.eq((select count(*) from public.recipe_makes where id = :mid)::int, 1, 'tác giả ghi được mẻ khi chờ duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_makes where id = :mid)::int, 0, 'người khác không thấy mẻ của công thức chưa xuất bản');
select tests.eq((select count(*) from public.make_checks where make_id = :mid)::int, 0, 'người khác không thấy nhật ký của mẻ đó');
select tests.throws($$insert into public.recipe_makes (recipe_id) values ('rcp_sugar_scrub')$$, 'row-level security', 'người khác không ghi mẻ vào công thức chưa xuất bản');
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.recipe_makes where id = :mid)::int, 0, 'khách không thấy mẻ của công thức chưa xuất bản');

-- Xuất bản rồi thì mẻ góp vào tổng hợp như trước
reset role;
set session_replication_role = replica;
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
set session_replication_role = origin;
set role anon;
select tests.eq((select count(*) from public.recipe_makes where id = :mid)::int, 1, 'xuất bản rồi thì khách đọc được');

-- Bản đã lưu trữ: không ghi mẻ mới
reset role;
set session_replication_role = replica;
update public.recipes set status = 'archived' where id = 'rcp_sugar_scrub';
set session_replication_role = origin;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.recipe_makes (recipe_id) values ('rcp_sugar_scrub')$$, 'row-level security', 'không ghi mẻ cho bản đã lưu trữ');

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_makes where recipe_id = 'rcp_sugar_scrub';
set session_replication_role = replica;
update public.recipes r set status = s.status, author_id = s.author_id from _tb s where s.id = r.id;
set session_replication_role = origin;
