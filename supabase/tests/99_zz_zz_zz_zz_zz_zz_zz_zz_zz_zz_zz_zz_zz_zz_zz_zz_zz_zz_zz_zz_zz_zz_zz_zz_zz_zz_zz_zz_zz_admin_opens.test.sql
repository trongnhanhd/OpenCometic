-- Đếm lượt mở trang quản trị: chỉ ban quản trị ghi được, không ai đọc thẳng, tên trang lạ bị bỏ.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000fd01', 'ao-admin@test', '{"display_name":"Quản trị"}'),
  ('00000000-0000-0000-0000-00000000fd02', 'ao-mod@test', '{"display_name":"Điều hành"}'),
  ('00000000-0000-0000-0000-00000000fd03', 'ao-user@test', '{"display_name":"Thành viên"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000fd01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000fd02';
delete from public.admin_page_opens;
insert into public.admin_page_opens (day, page, n) values (current_date - 200, '/admin/kho', 5);
create function pg_temp.act(p_who text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000fd0' || p_who)::text, true) $$;

set local role anon;
select tests.throws($$select public.note_admin_open('/admin')$$, 'permission denied', 'khách không ghi được');
set local role authenticated;
select pg_temp.act('3');
select tests.throws($$select public.note_admin_open('/admin')$$, 'Chỉ ban quản trị', 'thành viên không ghi được');
select tests.throws($$select * from public.admin_page_opens$$, 'permission denied', 'không đọc thẳng bảng');
select pg_temp.act('1');
select public.note_admin_open('/admin/don-hang');
select public.note_admin_open('/admin/don-hang');
select public.note_admin_open('/admin/don-hang?q=ten-khach');
select public.note_admin_open('/my/skin');
select public.note_admin_open(null);
select tests.throws($$select * from public.admin_page_opens$$, 'permission denied', 'quản trị viên cũng chỉ ghi qua hàm');
select pg_temp.act('2');
select public.note_admin_open('/admin/don-hang');
select public.note_admin_open('/admin');

reset role;
select tests.eq((select string_agg(page || '=' || n, ',' order by page) from public.admin_page_opens), '/admin=1,/admin/don-hang=3', 'cộng dồn theo trang, bỏ tên lạ, dọn số liệu quá 180 ngày');
insert into public.admin_page_opens (day, page, n) select day, '/admin/bia-' || i, 1 from generate_series(1, 98) i, (select max(day) as day from public.admin_page_opens) d;
set local role authenticated;
select public.note_admin_open('/admin/moi');
select public.note_admin_open('/admin');
reset role;
select tests.eq((select count(*) from public.admin_page_opens), 100::bigint, 'không phình quá 100 tên trong một ngày');
select tests.eq((select n from public.admin_page_opens where page = '/admin'), 2, 'trang đã có vẫn đếm tiếp');
rollback;
