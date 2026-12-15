-- Kiểm thử dụng cụ tự thêm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.user_custom_equipment;

set role anon;
select tests.throws($$insert into public.user_custom_equipment (name) values ('Nồi')$$, 'permission denied', 'khách không thêm được');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.user_custom_equipment (name) values ('  Máy   đánh trứng mini '), ('Khuôn silicon');
select tests.eq((select name from public.user_custom_equipment order by id limit 1), 'Máy đánh trứng mini', 'gộp khoảng trắng');
select tests.throws($$insert into public.user_custom_equipment (name) values ('máy đánh trứng mini')$$, 'duplicate', 'không trùng tên');
select tests.throws($$insert into public.user_custom_equipment (name) values ('x')$$, 'check', 'tên quá ngắn');
select tests.throws($$insert into public.user_custom_equipment (user_id, name) values ('00000000-0000-0000-0000-0000000000c2', 'Nồi')$$, 'permission', 'không thêm hộ người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.user_custom_equipment)::int, 0, 'không thấy dụng cụ của người khác');
delete from public.user_custom_equipment;
reset role;
select tests.eq((select count(*) from public.user_custom_equipment)::int, 2, 'không xoá được của người khác');
delete from public.user_custom_equipment;

\o
select 'TẤT CẢ KIỂM THỬ (DỤNG CỤ TỰ THÊM) ĐẠT';
