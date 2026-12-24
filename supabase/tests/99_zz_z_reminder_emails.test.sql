-- Thư nhắc hạn (20270114000000_reminder_emails.sql)
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000fee01', 'shop@test.vn', '{"full_name":"Cửa hàng"}'), ('00000000-0000-0000-0000-0000000fee02', 'ctv@test.vn', '{"full_name":"Tiếp thị"}');
create function pg_temp.act(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000fee' || p, 'role', 'authenticated')::text, true) $$;
create function pg_temp.titles(j jsonb, p_email text) returns text language sql as $$
  select string_agg(i ->> 'title', ',' order by i ->> 'title') from jsonb_array_elements(j) m, jsonb_array_elements(m -> 'items') i where m ->> 'email' = p_email $$;
insert into public.shop_commissions (owner_id, member_id, base_vnd, pct, amount_vnd, status, available_at, paid_at) values
  ('00000000-0000-0000-0000-0000000fee01', '00000000-0000-0000-0000-0000000fee02', 100000, 10, 10000, 'pending', now() - interval '1 day', null),
  ('00000000-0000-0000-0000-0000000fee01', '00000000-0000-0000-0000-0000000fee02', 200000, 10, 20000, 'paid', now() - interval '9 days', now() - interval '3 days');
select set_config('opencosmetic.premium_grant', 'on', true);
update public.profiles set business_until = now() + interval '3 days' where id = '00000000-0000-0000-0000-0000000fee01';
update public.profiles set premium_until = now() + interval '3 days' where id = '00000000-0000-0000-0000-0000000fee02';
select set_config('opencosmetic.premium_grant', 'off', true);

-- Trong trang: nhắc như cũ, kể cả gói Pro
set local role authenticated;
select pg_temp.act('02');
select public.unread_notifications();
select tests.eq((select string_agg(title, ',' order by title) from public.notifications where kind = 'reminder'), 'Bạn đã nhận được hoa hồng chưa?,Gói Pro sắp hết hạn', 'nhắc trong trang vẫn đủ');
select tests.throws($$select public.claim_reminder_emails()$$, 'permission denied', 'thành viên không lấy được danh sách email');
select tests.throws($$select * from public.shop_reminders('00000000-0000-0000-0000-0000000fee01')$$, 'permission denied', 'không đọc nhắc của người khác');
select tests.throws($$select * from public.reminder_emails$$, 'permission denied', 'bảng thư là nội bộ');
reset role;

select public.claim_reminder_emails() as j \gset
select tests.eq(pg_temp.titles(:'j', 'shop@test.vn'), 'Có hoa hồng tới hạn trả,Gói Business sắp hết hạn', 'cửa hàng: một thư gom hai việc');
select tests.eq(pg_temp.titles(:'j', 'ctv@test.vn'), 'Bạn đã nhận được hoa hồng chưa?', 'người tiếp thị: không gửi thư về gói Pro');
select tests.eq(public.claim_reminder_emails()::text, '[]', 'chạy trùng thì không lấy lại');

-- Một thư gửi được, một thư hỏng
select m ->> 'mail' as shop_mail from jsonb_array_elements(:'j'::jsonb) m where m ->> 'email' = 'shop@test.vn' \gset
select m ->> 'mail' as ctv_mail from jsonb_array_elements(:'j'::jsonb) m where m ->> 'email' = 'ctv@test.vn' \gset
select public.finish_reminder_emails(array[:'shop_mail']::uuid[], array[:'ctv_mail']::uuid[]);
select public.claim_reminder_emails() as j2 \gset
select tests.ok(pg_temp.titles(:'j2', 'shop@test.vn') is null and pg_temp.titles(:'j2', 'ctv@test.vn') is not null, 'chỉ gửi lại thư hỏng');
-- Tác vụ chết giữa chừng: sau 20 giờ lấy lại
update public.reminder_emails set claimed_at = now() - interval '21 hours' where sent_at is null;
select tests.eq(jsonb_array_length(public.claim_reminder_emails()), 1, 'chỗ giữ quá lâu thì lấy lại');
-- Hôm sau: việc cũ không gửi lại
update public.reminder_emails set sent_at = now() - interval '25 hours', claimed_at = now() - interval '25 hours';
select tests.eq(public.claim_reminder_emails()::text, '[]', 'mỗi việc chỉ gửi một lần');

-- Tắt thư
delete from public.reminder_emails where user_id = '00000000-0000-0000-0000-0000000fee02';
set local role anon;
select public.stop_reminder_emails(:'shop_mail');
select public.stop_reminder_emails(gen_random_uuid());
select tests.throws($$select * from public.reminder_email_optouts$$, 'permission denied', 'khách không đọc danh sách tắt thư');
set local role authenticated;
select pg_temp.act('01');
select tests.eq((select count(*) from public.reminder_email_optouts)::int, 1, 'tắt bằng mã trong thư');
select pg_temp.act('02');
select tests.eq((select count(*) from public.reminder_email_optouts)::int, 0, 'không thấy lựa chọn của người khác');
select tests.throws($$insert into public.reminder_email_optouts (user_id) values ('00000000-0000-0000-0000-0000000fee01')$$, 'row-level security', 'không tắt thay người khác');
insert into public.reminder_email_optouts default values;
reset role;
select tests.eq(public.claim_reminder_emails()::text, '[]', 'đã tắt thì không gửi');
set local role authenticated;
delete from public.reminder_email_optouts where user_id = '00000000-0000-0000-0000-0000000fee02';
reset role;
select tests.eq(jsonb_array_length(public.claim_reminder_emails()), 1, 'bật lại thì gửi tiếp');
rollback;
