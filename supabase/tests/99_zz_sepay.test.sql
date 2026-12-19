-- Kiểm thử thanh toán tự động qua webhook SePay: khoá API, khớp mã đơn, cộng dồn, chống ghi trùng.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c2';
select tests.throws($$select public.set_sepay_api_key('ngan')$$, 'ít nhất 32', 'khoá SePay quá ngắn bị từ chối');
select public.set_sepay_api_key('khoa-thu-nghiem-sepay-0123456789abcdef');

-- c2 tạo đơn Pro
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$select public.set_sepay_api_key('khoa-cua-thanh-vien-0123456789abcdef')$$, 'Chỉ admin', 'thành viên không đặt khoá SePay');
select (public.create_premium_order('month_1')).payment_code as pc \gset
select tests.throws($$select count(*) from public.payment_secrets$$, 'permission denied', 'thành viên không đọc bảng khoá');
select tests.eq((select count(*) from public.bank_transactions)::int, 0, 'thành viên không thấy giao dịch ngân hàng');

-- Webhook chạy với vai trò anon
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select public.sepay_ingest('sai-khoa', '{"id":1,"transferType":"in","transferAmount":49000}')$$, 'forbidden', 'sai khoá bị từ chối');
select tests.throws($$select count(*) from public.bank_transactions$$, 'permission denied', 'khách không đọc giao dịch');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  '{"id":9001,"transferType":"out","transferAmount":49000,"content":"x"}'), 'ignored', 'tiền ra bị bỏ qua');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  jsonb_build_object('id', 9002, 'transferType', 'in', 'transferAmount', 20000, 'gateway', 'MBBank',
                     'transactionDate', '2026-12-19 10:00:00', 'content', 'MBVCB.123.' || lower(:'pc') || '.CT tu NGUYEN VAN A', 'code', null)),
  'partial', 'chuyển thiếu được ghi, chưa kích hoạt');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  jsonb_build_object('id', 9003, 'transferType', 'in', 'transferAmount', 29000, 'content', 'IBFT ' || :'pc', 'code', :'pc')),
  'applied', 'chuyển lần hai đủ tiền thì kích hoạt');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  jsonb_build_object('id', 9003, 'transferType', 'in', 'transferAmount', 29000, 'content', 'IBFT ' || :'pc')),
  'duplicate', 'SePay gửi lại cùng giao dịch không xử lý lần hai');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  '{"id":9004,"transferType":"in","transferAmount":100000,"content":"chuyen tien an trua"}'), 'review', 'không có mã đơn thì để admin xem');
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  jsonb_build_object('id', 9005, 'transferType', 'in', 'transferAmount', 49000, 'content', :'pc')),
  'review', 'đơn đã kích hoạt mà có tiền nữa thì để admin xem');

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select status from public.premium_orders where payment_code = :'pc'), 'paid', 'đơn Pro đã thanh toán');
select tests.ok((select premium_until > now() + interval '27 days' from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'), 'thành viên được cộng một tháng Pro');
select tests.eq((select count(*) from public.notifications where kind = 'payment' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 1, 'thành viên nhận một thông báo kích hoạt');
select tests.eq((select count(*) from public.bank_transactions)::int, 4, 'mọi giao dịch tiền vào được ghi đúng một lần');

-- Yêu cầu độc quyền đã báo giá
insert into public.custom_requests (member_id, category, product_form, skin_type, goals, status, price_vnd)
values ('00000000-0000-0000-0000-0000000000c2', 'face_care', 'Serum thử SePay', 'oily', 'Giảm dầu nhờn vùng chữ T', 'quoted', 150000)
returning id as req, payment_code as oc \gset
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq(public.sepay_ingest('khoa-thu-nghiem-sepay-0123456789abcdef',
  jsonb_build_object('id', 9006, 'transferType', 'in', 'transferAmount', 150000, 'content', 'thanh toan ' || :'oc' || ' cam on')),
  'applied', 'yêu cầu đã báo giá được xác nhận thanh toán');
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select status from public.custom_requests where id = :'req'), 'paid', 'yêu cầu chuyển sang đã thanh toán');

-- Admin xem được giao dịch
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.bank_transactions where result = 'review')::int, 2, 'admin thấy giao dịch cần xem');
reset role;
select set_config('request.jwt.claims', '', false);
