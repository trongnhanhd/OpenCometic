-- Kiểm thử số liệu chỉnh giới hạn ba gói: ghi tính năng Pro được bấm, tổng hợp người chạm mức cho quản trị viên.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
-- stat: 'người|lượt' của một dòng tổng hợp
create function pg_temp.stat(p_kind text, p_key text, p_plan text) returns text language sql as
  $$select people || '|' || times from public.plan_limit_stats(30) where kind = p_kind and key = p_key and plan = p_plan$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, 'sig' || n || '@test', '{}' from unnest(array['5a01','5b01','5c01','5d01','5e01']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f5a01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000f5e01';
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000f5b01';
-- Bỏ dữ liệu có sẵn để đếm đúng
delete from public.upgrade_asks;
delete from public.label_usage;

-- Ghi: thành viên Miễn phí, mỗi tính năng mỗi ngày một lần; Pro và ban quản trị không ghi
set local role authenticated;
select pg_temp.la('5c01');
select public.note_upgrade_ask('compare'); select public.note_upgrade_ask('compare'); select public.note_upgrade_ask('recipe');
select tests.eq((select string_agg(ask, ',' order by ask) from public.upgrade_asks), 'compare,recipe', 'mỗi tính năng một dòng mỗi ngày');
select tests.throws($$select public.note_upgrade_ask('la-gi-do')$$, 'upgrade_asks_ask_check', 'không ghi mã lạ');
select tests.throws($$insert into public.upgrade_asks values (auth.uid(), current_date, 'kit')$$, 'permission denied', 'không ghi thẳng vào bảng');
select pg_temp.la('5d01');
select public.note_upgrade_ask('compare');
select tests.eq((select count(*) from public.upgrade_asks), 1::bigint, 'chỉ thấy dòng của mình');
select pg_temp.la('5b01');
select public.note_upgrade_ask('compare');
select pg_temp.la('5e01');
select public.note_upgrade_ask('compare');
reset role;
select tests.eq((select count(*) from public.upgrade_asks), 3::bigint, 'Pro và ban quản trị không ghi');

-- Dòng cũ hơn 180 ngày bị xoá ở lần ghi sau; dòng ngoài khoảng xem không được đếm
insert into public.upgrade_asks values ('00000000-0000-0000-0000-0000000f5c01', current_date - 200, 'pif'), ('00000000-0000-0000-0000-0000000f5c01', current_date - 60, 'compare');
set local role authenticated;
select pg_temp.la('5c01');
select public.note_upgrade_ask('label');
select tests.eq((select count(*) from public.upgrade_asks where ask = 'pif'), 0::bigint, 'xoá dòng quá 180 ngày');
reset role;

-- Chạm mức: người Miễn phí 3 nhãn trong ngày, hai ngày; người khác mới 2 nhãn; Pro 30 lượt; ban quản trị không tính
insert into public.label_usage (user_id, day, uses) values
  ('00000000-0000-0000-0000-0000000f5c01', current_date, 3), ('00000000-0000-0000-0000-0000000f5c01', current_date - 1, 3),
  ('00000000-0000-0000-0000-0000000f5c01', current_date - 60, 3), ('00000000-0000-0000-0000-0000000f5d01', current_date, 2),
  ('00000000-0000-0000-0000-0000000f5b01', current_date, 30), ('00000000-0000-0000-0000-0000000f5a01', current_date, 99);
insert into public.skin_profiles (user_id, name, skin_type) select '00000000-0000-0000-0000-0000000f5d01', 'Da ' || n, 'oily' from generate_series(1, 3) n;

set local role authenticated;
select pg_temp.la('5a01');
select tests.eq(pg_temp.stat('limit', 'labels', 'free'), '1|2', 'một người chạm 3 nhãn trong hai ngày');
select tests.eq(pg_temp.stat('limit', 'labels', 'pro'), '1|1', 'một người Pro chạm 30 lượt');
select tests.eq(pg_temp.stat('limit', 'skin', 'free'), '1|1', 'một người đủ 3 hồ sơ da');
select tests.eq(pg_temp.stat('limit', 'pif', 'business'), '0|0', 'chưa ai chạm vẫn có dòng');
select tests.eq(pg_temp.stat('ask', 'compare', 'free'), '2|2', 'hai người bấm So sánh trong 30 ngày');
select tests.eq((select sum(people) from public.plan_limit_stats(90) where kind = 'ask' and key = 'compare'), 2::bigint, 'xem 90 ngày vẫn đếm mỗi người một lần');
select tests.eq((select times from public.plan_limit_stats(90) where kind = 'ask' and key = 'compare'), 3, 'xem 90 ngày thấy thêm lượt cũ');

-- Chỉ quản trị viên xem được; khách không gọi được
select pg_temp.la('5e01');
select tests.throws('select * from public.plan_limit_stats(30)', 'Chỉ quản trị viên', 'điều hành viên không xem được');
select pg_temp.la('5c01');
select tests.throws('select * from public.plan_limit_stats(30)', 'Chỉ quản trị viên', 'thành viên không xem được');
reset role;
set local role anon;
select tests.throws('select * from public.plan_limit_stats(30)', 'permission denied', 'khách không xem được');
select tests.throws($$select public.note_upgrade_ask('pro')$$, 'permission denied', 'khách không ghi được');
reset role;

-- Xoá tài khoản thì dòng của người đó mất theo
delete from auth.users where id = '00000000-0000-0000-0000-0000000f5d01';
select tests.eq((select count(*) from public.upgrade_asks where user_id = '00000000-0000-0000-0000-0000000f5d01'), 0::bigint, 'xoá theo tài khoản');
rollback;
\o
\echo 'Số liệu nâng cấp: đạt'
