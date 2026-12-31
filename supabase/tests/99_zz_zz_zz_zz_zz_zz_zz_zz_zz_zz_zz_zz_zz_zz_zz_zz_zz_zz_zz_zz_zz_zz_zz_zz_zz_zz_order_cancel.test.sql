-- Huỷ đơn thì báo khách kèm lý do; khách đã chuyển tiền gửi khiếu nại hoàn tiền, quản trị viên hoàn hoặc từ chối.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, m, '{"display_name":"Người thử"}' from (values ('ca01', 'hh-admin@test.vn'), ('cb01', 'hh-khach@test.vn'), ('cc01', 'hh-khac@test.vn'), ('cd01', 'hh-ban@test.vn')) v(n, m);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000fca01';
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', case when p = '' then '' else format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p) end, true)$$;
create function pg_temp.bao(p text, p_who text default 'cb01') returns text language sql security definer as
  $$select string_agg(concat_ws(' / ', title, body, link), E'\n' order by id) from public.notifications where user_id = ('00000000-0000-0000-0000-0000000f' || p_who)::uuid and title like '%' || p || '%'$$;
create function pg_temp.don(p_code text, p_pay text, p_status text, p_paid boolean, p_hold interval default null) returns void language sql as
  $$insert into public.kit_orders (user_id, recipe_title, batch_size_gram, recipient, phone, province, address, goods_total_vnd, ship_fee_vnd, payment_method, payment_code, status, paid_at, hold_until)
    values ('00000000-0000-0000-0000-0000000fcb01', 'Kem thử', 100, 'Lan', '0912345678', (select code from public.vn_provinces order by code limit 1), '12 Lê Lợi', 100000, 20000, p_pay, p_code, p_status, case when p_paid then now() end, now() + p_hold)$$;
select pg_temp.don('OCKIT900001', 'VIETQR', 'PAID', true), pg_temp.don('OCKIT900002', 'VIETQR', 'PENDING_PAYMENT', false), pg_temp.don('OCKIT900003', 'COD', 'PENDING_PAYMENT', false),
       pg_temp.don('OCKIT900004', 'VIETQR', 'PENDING_PAYMENT', false), pg_temp.don('OCKIT900005', 'VIETQR', 'PENDING_PAYMENT', false, '-2 hours'), pg_temp.don('OCKIT900006', 'VIETQR', 'SHIPPING', true);
insert into public.premium_orders (member_id, plan_id, months, price_vnd, payment_code)
select '00000000-0000-0000-0000-0000000fcb01', id, months, 99000, 'OCPRO900001' from public.premium_plans order by id limit 1;

-- ---------------------------------------------------------------- Ai huỷ, báo gì
set local role authenticated;
select pg_temp.la('cb01');
select tests.throws($$select public.cancel_order('OCKIT900001', 'thử')$$, 'Chỉ quản trị viên', 'khách không dùng được đường huỷ của quản trị');
select public.update_kit_order((select id from public.kit_orders where payment_code = 'OCKIT900004'), 'CANCELLED');
select tests.ok(pg_temp.bao('OCKIT900004') is null, 'tự huỷ thì không báo lại');
select tests.throws($$select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123456789', 'LAN')$$, 'Không tìm thấy đơn đã huỷ', 'đơn chưa huỷ thì chưa khiếu nại hoàn tiền');

select pg_temp.la('ca01');
select tests.throws($$select public.cancel_order('OCKIT900001', '  ')$$, 'lý do', 'huỷ phải kèm lý do');
select public.cancel_order('OCKIT900001', 'Hết nguyên liệu.');
select public.cancel_order('OCKIT900002', 'Khách nhắn đổi ý');
select public.cancel_order('OCKIT900003', 'Không gọi được khách');
select public.cancel_order('OCPRO900001', 'Tạo nhầm gói');
select tests.throws($$select public.cancel_order('OCKIT900001', 'lần nữa')$$, 'không huỷ được', 'không huỷ hai lần');
reset role;
select tests.eq((select string_agg(status, ',' order by payment_code) from public.kit_orders where payment_code like 'OCKIT90000_'), 'CANCELLED,CANCELLED,CANCELLED,CANCELLED,PENDING_PAYMENT,SHIPPING', 'bốn đơn đã huỷ');
select id as d1 from public.kit_orders where payment_code = 'OCKIT900001' \gset
select tests.eq(pg_temp.bao('OCKIT900001'), 'Đơn bộ kit OCKIT900001 đã huỷ / Lý do: Hết nguyên liệu. Bạn đã chuyển 120.000 đ. Mở đơn và bấm Khiếu nại hoàn tiền để nhận lại. / /cua-toi/don-hang/' || :'d1' || '#hoan-tien-OCKIT900001', 'đơn đã trả: một lời báo, có lý do, số tiền và link');
select tests.ok(pg_temp.bao('OCKIT900002') like '%Đừng chuyển tiền cho mã này nữa. Nếu đã chuyển%', 'chưa thấy tiền thì chỉ cách làm nếu đã chuyển');
select tests.ok(pg_temp.bao('OCKIT900003') like '%Bạn không phải trả tiền%' and pg_temp.bao('OCKIT900003') not like '%hoàn tiền%', 'đơn COD không nhắc hoàn tiền');
select tests.ok(pg_temp.bao('OCPRO900001') like '%Tạo nhầm gói%/nang-cap?huy=OCPRO900001#hoan-tien-OCPRO900001', 'đơn gói cũng được báo');
select tests.eq((select count(*)::int from public.email_outbox where template = 'order_cancelled'), 4, 'quản trị viên huỷ thì gửi thêm email');
select pg_temp.la('');
update public.kit_orders set status = 'CANCELLED', cancelled_at = now(), hold_until = null where payment_code = 'OCKIT900005';
select tests.ok(pg_temp.bao('OCKIT900005') like '%đã huỷ vì quá hạn trả tiền%', 'đơn tự huỷ vì quá hạn cũng được báo');

-- ---------------------------------------------------------------- Khiếu nại hoàn tiền
set local role authenticated;
select pg_temp.la('cb01');
select tests.eq((select string_agg(code || ':' || seen, ',' order by code) from public.my_refunds()), 'OCKIT900001:120000,OCKIT900002:0,OCKIT900004:0,OCKIT900005:0,OCPRO900001:0', 'đơn chuyển khoản đã huỷ có nút, đơn COD thì không');
select tests.throws($$select public.open_refund_claim('OCKIT900002', 120000, 'Vietcombank', '0123456789', 'LAN')$$, 'ảnh biên lai', 'trang chưa thấy tiền thì phải có biên lai');
select tests.throws($$select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', 'abc', 'LAN')$$, 'số tài khoản', 'số tài khoản sai');
select tests.throws($$select public.open_refund_claim('OCKIT900002', 120000, 'Vietcombank', '0123456789', 'LAN', null, 'nguoi-khac/a.jpg')$$, 'Ảnh không hợp lệ', 'không gắn ảnh của người khác');
select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123 456 789', 'NGUYEN THI LAN', 'Chuyển sáng nay');
select tests.throws($$select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123456789', 'LAN')$$, 'đã có khiếu nại', 'mỗi đơn một khiếu nại đang chờ');
select tests.throws($$insert into public.refund_claims (payment_code, user_id, amount_vnd, bank_name, account_number, account_name) values ('x', auth.uid(), 5000, 'ab', '1234', 'ab')$$, 'permission denied', 'không ghi thẳng vào bảng');
select tests.throws($$select public.decide_refund_claim((select id from public.refund_claims), true)$$, 'Chỉ quản trị viên', 'khách không tự duyệt');
select tests.eq((select account_number from public.refund_claims), '0123456789', 'bỏ dấu cách trong số tài khoản');
select pg_temp.la('cc01');
select tests.eq((select count(*)::int from public.refund_claims), 0, 'người khác không đọc được số tài khoản');
select tests.throws($$select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123456789', 'LAN')$$, 'Không tìm thấy', 'không khiếu nại đơn của người khác');
select pg_temp.la('ca01');
select tests.ok(pg_temp.bao('Khiếu nại hoàn tiền', 'ca01') like '%120.000 đ%/admin/don-hang?loai=hoan-tien', 'quản trị viên được báo');
select tests.eq((public.staff_work() ->> 'refunds')::int, 1, 'tính vào việc cần làm');
select id as c1 from public.refund_claims \gset
select tests.throws(format('select public.decide_refund_claim(%s, false)', :'c1'), 'lý do', 'từ chối phải có lý do');
select public.decide_refund_claim(:'c1', false, 'Tên tài khoản chưa khớp');
select tests.ok(pg_temp.bao('chưa được chấp nhận') like '%Tên tài khoản chưa khớp%', 'khách biết lý do từ chối');
select pg_temp.la('cb01');
select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123456789', 'NGUYEN THI LAN');
select pg_temp.la('ca01');
select public.decide_refund_claim((select max(id) from public.refund_claims), true, 'Mã GD 77');
select tests.ok(pg_temp.bao('Đã hoàn 120.000 đ') like '%tài khoản đuôi 6789. Mã GD 77%', 'khách được báo đã hoàn');
select tests.eq((public.staff_work() ->> 'refunds')::int, 0, 'xử lý xong thì hết báo');
select tests.throws($$select public.decide_refund_claim((select max(id) from public.refund_claims), true)$$, 'đã được xử lý', 'không hoàn hai lần');
select pg_temp.la('cb01');
select tests.throws($$select public.open_refund_claim('OCKIT900001', 120000, 'Vietcombank', '0123456789', 'LAN')$$, 'đã có khiếu nại', 'đã hoàn thì không đòi lần nữa');

-- ---------------------------------------------------------------- Tiền về sau khi huỷ
reset role;
select pg_temp.la('');
select tests.eq(public.sepay_apply(jsonb_build_object('id', 'hh-1', 'transferType', 'in', 'transferAmount', 120000, 'content', 'OC KIT 900002', 'transactionDate', '2026-12-25 10:00:00')), 'review', 'tiền về trễ cần xem');
select tests.ok(pg_temp.bao('Đã nhận 120.000 đ cho đơn OCKIT900002 đã huỷ') is not null, 'khách được báo cách nhận lại');
set local role authenticated;
select pg_temp.la('cb01');
select public.open_refund_claim('OCKIT900002', 120000, 'MB Bank', '99990000', 'NGUYEN THI LAN');
select tests.eq((select seen_vnd from public.refund_claims where payment_code = 'OCKIT900002'), 120000::bigint, 'đã thấy tiền thì không bắt gửi biên lai');
rollback;
\o
\echo 'Huỷ đơn và hoàn tiền: đạt'
