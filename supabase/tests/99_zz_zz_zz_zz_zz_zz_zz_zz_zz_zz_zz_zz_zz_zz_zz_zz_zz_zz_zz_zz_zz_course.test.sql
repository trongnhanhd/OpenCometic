-- Kiểm thử tiến độ khoá học miễn phí: ai ghi được gì, và số tổng của ban quản trị.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000e%s","role":"authenticated"}', p), true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000e' || n)::uuid, 'kh' || n || '@test', '{}' from unnest(array['8a01','8b01','8c01']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000e8a01';
delete from public.course_progress;

set local role authenticated;
select pg_temp.la('8b01');
insert into public.course_progress (lesson) values (1), (2);
insert into public.course_progress (user_id, lesson) values (auth.uid(), 2) on conflict do nothing;
select tests.eq((select count(*) from public.course_progress), 2::bigint, 'mỗi bài chỉ một dòng');
select tests.throws($$insert into public.course_progress (lesson) values (100)$$, 'course_progress_lesson_check', 'số bài phải nằm trong khoảng cho phép');
select tests.throws($$insert into public.course_progress (user_id, lesson) values ('00000000-0000-0000-0000-0000000e8c01', 3)$$, 'row-level security', 'không ghi hộ người khác');
select tests.throws($$insert into public.course_progress (lesson, done_at) values (4, now() - interval '1 year')$$, 'permission denied', 'không tự chọn ngày học');
select tests.throws($$update public.course_progress set lesson = 9$$, 'permission denied', 'không sửa dòng đã ghi');
select tests.throws($$select public.course_stats()$$, 'Chỉ quản trị viên', 'thành viên không xem được số tổng');

select pg_temp.la('8c01');
select tests.eq((select count(*) from public.course_progress), 0::bigint, 'không thấy tiến độ của người khác');
insert into public.course_progress (lesson) values (1);
delete from public.course_progress where lesson = 2;

select pg_temp.la('8b01');
select tests.eq((select count(*) from public.course_progress), 2::bigint, 'người khác không xoá được bài của mình');

select pg_temp.la('8a01');
insert into public.course_progress (lesson) values (1), (12);
select tests.eq(public.course_stats(), '{"learners":2,"active":2,"lessons":{"1":2,"2":1}}'::jsonb, 'số tổng không tính ban quản trị');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws($$select * from public.course_progress$$, 'permission denied', 'khách không đọc được');
select tests.throws($$insert into public.course_progress (lesson) values (1)$$, 'permission denied', 'khách không ghi được');
select tests.throws($$select public.course_stats()$$, 'permission denied', 'khách không xem được số tổng');
reset role;
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = '00000000-0000-0000-0000-0000000e8b01';
select tests.eq((select count(*) from public.course_progress where user_id = '00000000-0000-0000-0000-0000000e8b01'), 0::bigint, 'xoá tài khoản là xoá tiến độ');
rollback;
\o
\echo 'ok course'
