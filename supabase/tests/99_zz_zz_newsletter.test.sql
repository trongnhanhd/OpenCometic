-- Kiểm thử đăng ký bản tin: mặc định tắt, chỉ tự đăng ký cho mình, không sửa được lúc đồng ý.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.newsletter_subscriptions)::int, 0, 'mặc định không ai nhận bản tin');
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.newsletter_subscriptions$$, 'permission denied', 'khách không đọc danh sách bản tin');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$insert into public.newsletter_subscriptions (user_id) values ('00000000-0000-0000-0000-0000000000a1')$$, 'row-level security', 'không đăng ký thay người khác');
select tests.throws($$insert into public.newsletter_subscriptions (user_id, created_at) values ('00000000-0000-0000-0000-0000000000c2', '2020-01-01')$$, 'permission denied', 'không tự đặt lúc đồng ý');
insert into public.newsletter_subscriptions (user_id) values ('00000000-0000-0000-0000-0000000000c2');
insert into public.newsletter_subscriptions (user_id) values ('00000000-0000-0000-0000-0000000000c2') on conflict do nothing;
select tests.eq((select count(*) from public.newsletter_subscriptions)::int, 1, 'đăng ký được cho mình');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.newsletter_subscriptions)::int, 0, 'người khác, kể cả admin, không thấy qua API');
delete from public.newsletter_subscriptions;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.newsletter_subscriptions)::int, 1, 'người khác không huỷ thay được');
delete from public.newsletter_subscriptions where user_id = '00000000-0000-0000-0000-0000000000c2';
select tests.eq((select count(*) from public.newsletter_subscriptions)::int, 0, 'tự huỷ được');
reset role;
select set_config('request.jwt.claims', '', false);
