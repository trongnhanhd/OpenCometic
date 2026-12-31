-- Khoá máy tự động: ai cũng đọc được trạng thái (proxy.ts đọc bằng quyền khách), chỉ quản trị viên đóng mở được.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000bc01', 'bl-admin@test.vn'), ('00000000-0000-0000-0000-00000000bc02', 'bl-mod@test.vn');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000bc01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000bc02';

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.eq((select open from public.bot_lock), false, 'mặc định đang đóng, khách đọc được');
select tests.throws($$update public.bot_lock set open = true$$, 'permission denied', 'khách không mở được khoá');

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000bc02"}', true);
update public.bot_lock set open = true;
select tests.eq((select open from public.bot_lock), false, 'điều hành viên không mở được khoá');

select set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000bc01"}', true);
update public.bot_lock set open = true, changed_at = now();
select tests.eq((select open from public.bot_lock), true, 'quản trị viên mở được khoá');
select tests.throws($$insert into public.bot_lock (id) values (true)$$, 'permission denied', 'chỉ có một khoá');
select tests.throws($$delete from public.bot_lock$$, 'permission denied', 'không xoá được khoá');
rollback;
