-- Thanh toán PayPal: giá USD lấy từ CSDL, khoá, kích hoạt đúng một lần, đơn đã huỷ, sai số tiền, hoàn tiền.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
\set key 'khoa-paypal-thu-nghiem-0123456789abcdef'
\set c2 '00000000-0000-0000-0000-0000000000c2'
update public.profiles set premium_until = null, business_until = null where id = :'c2';
update public.premium_orders set status = 'cancelled' where member_id = :'c2' and status = 'pending';
update public.promo_codes set active = false;
update public.premium_plans set price_usd = case id when 'month_1' then 7.99 when 'business_1' then 19.99 end;
update public.premium_plans set active = true where id in ('month_1', 'month_12', 'business_1');
create function pg_temp.cap(p_id text, p_value text, p_status text default 'COMPLETED', p_cur text default 'USD') returns jsonb language sql as $$
  select jsonb_build_object('purchase_units', jsonb_build_array(jsonb_build_object('payments', jsonb_build_object('captures', jsonb_build_array(
    jsonb_build_object('id', p_id, 'status', p_status, 'amount', jsonb_build_object('value', p_value, 'currency_code', p_cur)))))))
$$;
create function pg_temp.hook(p_id text, p_value text) returns jsonb language sql as $$
  select jsonb_build_object('event_type', 'PAYMENT.CAPTURE.COMPLETED', 'resource', pg_temp.cap(p_id, p_value) #> '{purchase_units,0,payments,captures,0}')
$$;
select tests.throws($$select public.set_paypal_db_key('ngan')$$, 'ít nhất 32', 'khoá ngắn bị từ chối');
select tests.throws($$select public.paypal_ready('x', 'PP1')$$, 'forbidden', 'chưa đặt khoá thì từ chối');
select public.set_paypal_db_key(:'key');

set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.throws($$select public.set_paypal_db_key('khoa-cua-thanh-vien-0123456789abcdef')$$, 'Chỉ admin', 'thành viên không đặt được khoá');
select tests.throws($$select public.fn_complete_paypal_payment('PP1', 'CAP1', '{}')$$, 'permission denied', 'không ai tự gọi được hàm kích hoạt');
select tests.throws($$select public.paypal_complete('sai', 'PP1', 'CAP1', '{}')$$, 'forbidden', 'sai khoá không kích hoạt được');
select tests.throws($$select public.paypal_record('sai', gen_random_uuid(), 'PP1', 0.01, '{}')$$, 'forbidden', 'sai khoá không ghi được lệnh');
select tests.throws($$insert into public.payment_transactions (paypal_order_id, amount) values ('X', 1)$$, 'permission denied', 'không ghi thẳng vào bảng');
select tests.throws($$select raw_payload from public.payment_transactions$$, 'permission denied', 'không đọc được dữ liệu gốc của PayPal');
select tests.throws($$select public.paypal_begin('month_12')$$, 'chưa bán qua PayPal', 'gói chưa có giá USD thì không bán');
select tests.throws($$select public.paypal_begin('khong-co')$$, 'chưa bán qua PayPal', 'gói lạ bị từ chối');
select public.paypal_begin('month_1') as b \gset
select tests.eq(:'b'::jsonb ->> 'amount', '7.99', 'giá USD lấy từ bảng gói');
select tests.eq(:'b'::jsonb ->> 'paypal_order_id', null, 'chưa có lệnh PayPal');
select tests.eq(public.paypal_begin('month_1'), :'b'::jsonb, 'bấm lại khi chưa ghi: cùng đơn, cùng khoá chống trùng');

reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select public.paypal_begin('month_1')$$, 'permission denied', 'khách chưa đăng nhập không mua được');
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP1', 7.99, '{"id":"PP1"}');
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP1', 7.99, '{"id":"PP1"}');
select tests.eq(public.paypal_ready(:'key', 'PP1', :'c2'), 'ready', 'chủ đơn thu được');
select tests.eq(public.paypal_ready(:'key', 'PP1'), 'ready', 'webhook thu được');
select tests.eq(public.paypal_ready(:'key', 'PP1', '00000000-0000-0000-0000-0000000000a1'), 'missing', 'người khác không thu hộ được');
select tests.throws(format('select public.paypal_complete(%L, %L, %L, %L)', :'key', 'PP1', 'CAP1', pg_temp.cap('CAP1', '7.99', 'PENDING')), 'không có khoản thu', 'khoản thu còn treo thì chưa kích hoạt');
select tests.throws(format('select public.paypal_complete(%L, %L, %L, %L)', :'key', 'PP1', 'CAP1', pg_temp.cap('CAP9', '7.99')), 'không có khoản thu', 'mã khoản thu phải có trong dữ liệu');
select tests.eq(public.paypal_complete(:'key', 'PP1', 'CAP1', pg_temp.cap('CAP1', '7.99')), 'applied', 'đủ tiền thì kích hoạt');
select tests.eq(public.paypal_complete(:'key', 'PP1', 'CAP1', pg_temp.hook('CAP1', '7.99')), 'duplicate', 'webhook tới sau không xử lý lần hai');
select tests.eq(public.paypal_complete(:'key', 'LA', 'CAP2', pg_temp.hook('CAP2', '7.99')), 'unknown', 'lệnh không phải của trang thì bỏ qua');
select tests.eq(public.paypal_ready(:'key', 'PP1', :'c2'), 'paid', 'bấm lại sau khi trả: báo đã trả');

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select status from public.premium_orders where id = (:'b'::jsonb ->> 'order_id')::uuid), 'paid', 'đơn đã trả');
select tests.ok((select premium_until between now() + interval '27 days' and now() + interval '32 days' from public.profiles where id = :'c2'), 'cộng đúng một tháng');
select tests.eq((select count(*) from public.payment_transactions where paypal_order_id = 'PP1' and status = 'COMPLETED' and paypal_capture_id = 'CAP1'), 1::bigint, 'một dòng giao dịch');
select tests.eq((select data ->> 'usd' from public.email_outbox where template = 'plan_paid' and ref = :'b'::jsonb ->> 'order_id'), '7.99', 'thư ghi số USD đã trả');

-- Còn hạn Pro: không mua Pro nữa, vẫn lên được Business; giảm 25% giá đồng thì giảm 25% giá USD
insert into public.premium_orders (member_id, plan_id, months, price_vnd) values (:'c2', 'month_1', 1, 1000) returning id as old \gset
select public.paypal_record(:'key', :'old', 'PP2', 7.99, '{}');
select tests.eq(public.paypal_ready(:'key', 'PP2', :'c2'), 'closed', 'còn hạn Pro thì không thu tiền đơn Pro cũ');
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.throws($$select public.paypal_begin('month_1')$$, 'Bạn đang dùng gói Pro', 'còn hạn Pro thì không bán Pro');
select public.paypal_begin('business_1') as b \gset
reset role;
select set_config('request.jwt.claims', '', false);
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP3', 19.99, '{}');
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.eq(public.paypal_begin('business_1') ->> 'paypal_order_id', 'PP3', 'bấm lại thì dùng lại lệnh PayPal đang mở');
select tests.eq((select count(id) from public.payment_transactions), 3::bigint, 'thành viên xem được giao dịch của mình');
reset role;
select set_config('request.jwt.claims', '', false);
select public.paypal_pending(:'key', 'PP3', 'CAP3', '{}');
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.throws($$select public.paypal_begin('business_1')$$, 'PayPal đang xử lý', 'khoản tiền đang xét duyệt thì không mời trả lần nữa');
reset role;
select set_config('request.jwt.claims', '', false);
select public.paypal_failed(:'key', 'PP3', '{"x":1}');
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.ok((select x ->> 'paypal_order_id' is null and x ->> 'request_id' <> :'b'::jsonb ->> 'request_id' from public.paypal_begin('business_1') x), 'lệnh hỏng thì lần sau tạo lệnh mới, khoá chống trùng mới');
reset role;
select set_config('request.jwt.claims', '', false);

-- Sai số tiền: ghi nhận tiền nhưng không kích hoạt
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP4', 19.99, '{}');
select tests.eq(public.paypal_complete(:'key', 'PP4', 'CAP4', pg_temp.cap('CAP4', '0.01')), 'review', 'trả thiếu thì không kích hoạt');
select tests.eq((select status from public.premium_orders where id = (:'b'::jsonb ->> 'order_id')::uuid), 'pending', 'đơn vẫn chờ');
select tests.eq(public.paypal_complete(:'key', 'PP4', 'CAP4', pg_temp.cap('CAP4', '0.01')), 'duplicate', 'gọi lại không báo lần hai');

-- Đơn có giảm giá, trả qua webhook
update public.premium_orders set discount_vnd = (price_vnd + discount_vnd) / 4, price_vnd = (price_vnd + discount_vnd) - (price_vnd + discount_vnd) / 4, code = 'PPGIAM' where id = (:'b'::jsonb ->> 'order_id')::uuid;
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.eq((public.paypal_begin('business_1', 'ppgiam')) ->> 'amount', '14.99', 'giảm cùng tỉ lệ với giá đồng');
reset role;
select set_config('request.jwt.claims', '', false);
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP5', 14.99, '{}');
select tests.eq(public.paypal_complete(:'key', 'PP5', 'CAP5', pg_temp.hook('CAP5', '14.99')), 'applied', 'webhook kích hoạt khi khách đã đóng trình duyệt');
select tests.ok((select business_until > now() + interval '27 days' from public.profiles where id = :'c2'), 'Business được bật');

-- Đã trả bằng cách khác rồi tiền PayPal mới về
select premium_until as before from public.profiles where id = :'c2' \gset
select public.paypal_record(:'key', (:'b'::jsonb ->> 'order_id')::uuid, 'PP6', 14.99, '{}');
select tests.eq(public.paypal_complete(:'key', 'PP6', 'CAP6', pg_temp.cap('CAP6', '14.99')), 'review', 'đơn đã trả mà thu thêm thì để quản trị viên hoàn');
select tests.eq((select premium_until from public.profiles where id = :'c2'), :'before'::timestamptz, 'không cộng hạn lần hai');

-- Hoàn tiền
select tests.eq(public.paypal_refunded(:'key', 'CAP5', 5, '{}'), 'applied', 'hoàn một phần');
select tests.eq((select status || ' ' || note from public.payment_transactions where paypal_capture_id = 'CAP5'), 'COMPLETED Đã hoàn $5', 'hoàn một phần chưa đổi trạng thái');
select tests.eq(public.paypal_refunded(:'key', 'CAP5', 14.99, '{}'), 'applied', 'hoàn hết');
select tests.eq(public.paypal_refunded(:'key', 'CAP5', 14.99, '{}'), 'duplicate', 'báo hoàn lần hai thì bỏ qua');
select tests.eq((select status from public.payment_transactions where paypal_capture_id = 'CAP5'), 'REFUNDED', 'trạng thái đã hoàn');
select tests.eq(public.paypal_complete(:'key', 'PP5', 'CAP5', pg_temp.hook('CAP5', '14.99')), 'duplicate', 'đã hoàn thì webhook cũ gửi lại không kích hoạt lại');

-- Xoá đơn thì vẫn giữ dấu vết dòng tiền
delete from public.premium_orders where id = (:'b'::jsonb ->> 'order_id')::uuid;
select tests.eq((select count(*) from public.payment_transactions where paypal_order_id in ('PP3', 'PP4', 'PP5', 'PP6') and order_id is null), 4::bigint, 'xoá đơn vẫn giữ giao dịch');
\o
\echo 'TẤT CẢ KIỂM THỬ (THANH TOÁN PAYPAL) ĐẠT'
