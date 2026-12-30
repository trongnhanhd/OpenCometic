-- Kiểm thử số việc đang chờ của ban quản trị: ai nhận được gì, và xử lý xong thì hết báo.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
grant execute on function pg_temp.la(text) to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, m, '{"display_name":"Người thử"}' from (values ('9a02', 'sw-admin@test.vn'), ('9b02', 'sw-mod@test.vn'), ('9c02', 'sw-khach@test.vn')) v(n, m);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f9a02';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000f9b02';
delete from public.error_reports;
delete from public.campaign_leads;
insert into public.error_reports (fingerprint, kind, message) values ('sw-1', 'server', 'Lỗi thử một'), ('sw-2', 'client', 'Lỗi thử hai');
insert into public.campaign_leads (segment, formula, name, email, phone, contact_ok, wording) values
  ('spa_brand', 'kem-duong-am-mong-nhe', 'Hoa', 'sw-hoa@test.vn', '0912345678', true, 'Tôi đồng ý lưu thông tin này'),
  ('learner', 'kem-duong-am-mong-nhe', 'Lan', 'sw-lan@test.vn', null, false, 'Tôi đồng ý lưu thông tin này');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws($$select public.staff_work()$$, 'permission denied', 'khách vãng lai không gọi được');

set local role authenticated;
select pg_temp.la('9c02');
select tests.eq(public.staff_work(), '{}'::jsonb, 'thành viên thường không thấy số nào');

select pg_temp.la('9b02');
select tests.eq((public.staff_work() ->> 'errors')::int, 2, 'điều hành viên thấy lỗi đang mở');
select tests.eq(public.staff_work() ?| array['kit_orders', 'receipts', 'leads', 'appeals'], false, 'điều hành viên không thấy mục riêng của quản trị viên');

select pg_temp.la('9a02');
select tests.eq((public.staff_work() ->> 'leads')::int, 1, 'chỉ tính khách để lại số và đồng ý cho gọi');
select tests.eq((select count(*)::int from jsonb_each(public.staff_work()) e where jsonb_typeof(e.value) <> 'number'), 0, 'mọi mục đều là con số');

reset role;
update public.error_reports set status = 'resolved' where message = 'Lỗi thử một';
update public.campaign_leads set status = 'contacted' where email = 'sw-hoa@test.vn';
set local role authenticated;
select tests.eq((public.staff_work() ->> 'errors')::int, 1, 'xử lý xong thì số giảm');
select tests.eq((public.staff_work() ->> 'leads')::int, 0, 'đã liên hệ thì hết báo');
rollback;
