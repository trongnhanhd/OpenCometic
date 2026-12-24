-- Kiểm thử hàng đợi email: khoá, sự kiện vào hàng đợi, không gửi trùng, thử lại, không lộ email.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.email_outbox;
update auth.users set email = 'c2@example.com' where id = '00000000-0000-0000-0000-0000000000c2';
select tests.throws($$select public.set_email_outbox_key('ngan')$$, 'ít nhất 32', 'khoá quá ngắn bị từ chối');
select public.set_email_outbox_key('khoa-thu-nghiem-email-0123456789abcdef');

-- Yêu cầu độc quyền: báo giá, sửa ghi chú, báo giá lại, thanh toán
insert into public.custom_requests (member_id, category, product_form, skin_type, goals)
values ('00000000-0000-0000-0000-0000000000c2', 'face_care', 'Serum thử email', 'oily', 'Giảm dầu nhờn vùng chữ T')
returning id as req \gset
select tests.eq((select count(*) from public.email_outbox)::int, 0, 'gửi yêu cầu mới chưa tạo email');
update public.custom_requests set status = 'quoted', price_vnd = 150000 where id = :'req';
update public.custom_requests set status = 'quoted', price_vnd = 150000 where id = :'req';
select tests.eq((select count(*) from public.email_outbox)::int, 1, 'báo giá cùng giá chỉ tạo một email');
update public.custom_requests set price_vnd = 120000 where id = :'req';
select tests.eq((select count(*) from public.email_outbox where template = 'request_quoted')::int, 2, 'báo giá khác tạo email mới');
update public.custom_requests set status = 'paid' where id = :'req';
select tests.eq((select count(*) from public.email_outbox where template = 'request_paid')::int, 1, 'thanh toán tạo một email');

-- Gói Pro
insert into public.premium_orders (member_id, plan_id, months, price_vnd)
values ('00000000-0000-0000-0000-0000000000c2', 'month_1', 1, 49000) returning id as ord \gset
update public.premium_orders set status = 'paid', paid_at = now() where id = :'ord';
select tests.eq((select count(*) from public.email_outbox where template = 'plan_paid')::int, 1, 'gói được thanh toán tạo một email');

-- Quyền: thành viên và khách không đọc được hàng đợi, sai khoá bị từ chối
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$select count(*) from public.email_outbox$$, 'permission denied', 'thành viên không đọc hàng đợi');
select tests.throws($$select public.set_email_outbox_key('khoa-cua-thanh-vien-0123456789abcdef')$$, 'Chỉ admin', 'thành viên không đặt khoá');
select tests.throws($$select public.check_email_outbox_key('x')$$, 'permission denied', 'hàm kiểm khoá không gọi được qua API');
select tests.ok(not public.email_outbox_ready('khoa-thu-nghiem-email-0123456789abcdef'), 'thành viên không dò được khoá');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.ok(public.email_outbox_ready('khoa-thu-nghiem-email-0123456789abcdef'), 'admin thấy email đã bật');
select tests.ok(not public.email_outbox_ready('khoa-khac'), 'đổi khoá Resend thì báo chưa bật');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.claim_emails('sai-khoa')$$, 'forbidden', 'sai khoá không lấy được email');
select tests.throws($$select * from public.claim_emails(null)$$, 'forbidden', 'thiếu khoá không lấy được email');
select tests.throws($$select public.finish_email('sai-khoa', 1)$$, 'forbidden', 'sai khoá không báo được kết quả');

select id as first_id, email as first_email from public.claim_emails('khoa-thu-nghiem-email-0123456789abcdef', 1) \gset
select tests.eq(:'first_email'::text, 'c2@example.com', 'lấy đúng email người nhận');
select tests.eq((select count(*) from public.claim_emails('khoa-thu-nghiem-email-0123456789abcdef'))::int, 3, 'email đang gửi không bị lấy lần hai');
select public.finish_email('khoa-thu-nghiem-email-0123456789abcdef', :first_id, 'lỗi mạng');
select tests.eq((select id from public.claim_emails('khoa-thu-nghiem-email-0123456789abcdef')), :first_id::bigint, 'lỗi tạm thời được gửi lại');
select public.finish_email('khoa-thu-nghiem-email-0123456789abcdef', :first_id);
reset role;
select set_config('request.jwt.claims', '', false);
select tests.ok((select sent_at is not null and last_error is null from public.email_outbox where id = :first_id), 'gửi xong được ghi lại');
update public.email_outbox set claimed_at = now() - interval '11 minutes';
select id as bad_id from public.email_outbox where sent_at is null order by id limit 1 \gset
select public.finish_email('khoa-thu-nghiem-email-0123456789abcdef', :bad_id, 'địa chỉ sai', false);
select tests.eq((select count(*) from public.claim_emails('khoa-thu-nghiem-email-0123456789abcdef'))::int, 2, 'lỗi vĩnh viễn và email đã gửi không được lấy lại');
update public.email_outbox set claimed_at = null, created_at = now() - interval '3 days';
select tests.eq((select count(*) from public.claim_emails('khoa-thu-nghiem-email-0123456789abcdef'))::int, 0, 'email quá cũ bị bỏ qua');
