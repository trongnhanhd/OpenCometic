-- Kiểm thử bộ dụng cụ của tôi.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.user_equipment;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.user_equipment (equipment_id) values ('eq_scale'), ('eq_thermometer');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.user_equipment (equipment_id) values ('eq_scale');
select tests.eq((select count(*) from public.user_equipment)::int, 1, 'chỉ thấy dụng cụ của mình');
select tests.throws($$insert into public.user_equipment (user_id, equipment_id) values ('00000000-0000-0000-0000-0000000000c1', 'eq_jars')$$, 'permission', 'không ghi hộ người khác');
delete from public.user_equipment where equipment_id = 'eq_scale';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.user_equipment)::int, 2, 'xoá của người khác không ảnh hưởng');
select tests.throws($$insert into public.user_equipment (equipment_id) values ('eq_scale')$$, 'duplicate', 'không trùng dụng cụ');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.user_equipment$$, 'permission', 'khách không đọc được');

reset role;
delete from public.user_equipment;
\o
