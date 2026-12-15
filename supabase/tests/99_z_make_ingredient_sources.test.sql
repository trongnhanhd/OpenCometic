-- Kiểm thử nguồn nguyên liệu của từng mẻ.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.make_ingredient_sources;
delete from public.my_ingredient_sources;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_makes (recipe_id, batch_g) values ('rcp_lip_balm', 30);
insert into public.my_ingredient_sources (name, ingredient_id, kind) values ('Sáp ong nhà nuôi', 'ing_beeswax', 'other');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.recipe_makes (recipe_id, batch_g) values ('rcp_lip_balm', 50);
insert into public.my_ingredient_sources (name, ingredient_id) values ('Sáp của c2', 'ing_beeswax');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
create temp table ids as select
  (select id from public.recipe_makes where user_id = '00000000-0000-0000-0000-0000000000c1' order by id desc limit 1) as mine,
  (select id from public.recipe_makes where user_id = '00000000-0000-0000-0000-0000000000c2' order by id desc limit 1) as theirs,
  (select id from public.my_ingredient_sources where name = 'Sáp ong nhà nuôi') as src;
reset role;
grant select on ids to authenticated;
insert into ids select null, null, (select id from public.my_ingredient_sources where name = 'Sáp của c2');
set role authenticated;

insert into public.make_ingredient_sources (make_id, ingredient_id, source_id, lot_note)
  select mine, 'ing_beeswax', src, 'lô tháng 12' from ids where mine is not null;
select tests.eq((select count(*) from public.make_ingredient_sources)::int, 1, 'ghi nguồn cho mẻ của mình');
select tests.throws($$insert into public.make_ingredient_sources (make_id, ingredient_id) select theirs, 'ing_beeswax' from ids where theirs is not null$$, 'mẻ của bạn', 'không ghi vào mẻ người khác');
select tests.throws($$insert into public.make_ingredient_sources (make_id, ingredient_id, source_id) select (select mine from ids where mine is not null), 'ing_shea', src from ids where mine is null$$, 'sổ của bạn', 'không dùng nguồn trong sổ người khác');
update public.make_ingredient_sources set lot_note = 'lô 2';
select tests.eq((select lot_note from public.make_ingredient_sources), 'lô 2', 'sửa được ghi chú lô');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.make_ingredient_sources)::int, 0, 'người khác không thấy');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
delete from public.my_ingredient_sources where name = 'Sáp ong nhà nuôi';
select tests.eq((select count(*) from public.make_ingredient_sources where source_id is null)::int, 1, 'xoá nguồn thì mẻ vẫn giữ dòng, bỏ liên kết');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.make_ingredient_sources$$, 'permission', 'khách không đọc được');

reset role;
delete from public.make_ingredient_sources;
delete from public.my_ingredient_sources;
delete from public.recipe_makes where batch_g in (30, 50) and recipe_id = 'rcp_lip_balm' and user_id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2') and created_at > now() - interval '1 minute';
drop table ids;
\o
