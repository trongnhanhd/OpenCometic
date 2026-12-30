-- Kiểm thử khuyến mãi: mã giảm giá, mã giới thiệu, hoa hồng, rút tiền, quyền xem.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.act(p text) returns void language sql as
  $$select set_config('request.jwt.claims', case when p = '' then '' else format('{"sub":"00000000-0000-0000-0000-0000000fee%s","role":"authenticated"}', p) end, true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000fee' || n)::uuid, 'km' || n || '@test', '{}' from unnest(array['a1','b1','c1','c2','c3','e1']) n;
create temp table _adm as select id from public.profiles where role = 'admin';
update public.profiles set role = 'moderator' where role = 'admin';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000feea1';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000feeb1';
update public.profiles set expert_title = 'Dược sĩ' where id = '00000000-0000-0000-0000-0000000feee1';
update public.premium_plans set price_vnd = 49000, active = true where id = 'month_1';
update public.premium_plans set price_vnd = 490000, active = true where id = 'month_12';
grant select on _adm to authenticated;

-- Quyền tạo mã
set local role authenticated;
select pg_temp.act('c1');
select tests.throws($$insert into public.promo_codes (code, title_vi, percent) values ('LAUMA', 'Lậu mã', 50)$$, 'row-level security', 'thành viên không tạo được mã');
select tests.eq((select count(*) from public.promo_codes)::int, 0, 'thành viên không đọc được danh sách mã');
select tests.throws($$select public.premium_discount(auth.uid(), null, null)$$, 'permission denied', 'không gọi thẳng hàm tính giảm giá');
select tests.throws($$select * from public.admin_commissions()$$, 'Chỉ quản trị viên', 'thành viên không xem hoa hồng của mọi người');
update public.promo_settings set member_commission_pct = 50;
select tests.eq((select member_commission_pct from public.promo_settings), 10, 'thành viên không đổi được tỷ lệ');
select pg_temp.act('b1');
select tests.throws($$insert into public.promo_codes (code, title_vi, percent) values ('MODMA', 'Mã mod', 10)$$, 'row-level security', 'điều hành viên không tạo được mã');

select pg_temp.act('a1');
insert into public.promo_codes (code, title_vi, percent, max_uses, featured, ends_at) values ('TET20', 'Mừng Tết', 20, 1, true, now() + interval '5 days');
insert into public.promo_codes (code, title_vi, amount_vnd, plan_ids, audience) values ('GIAM90K', 'Giảm 90 nghìn', 90000, '{month_12}', 'new');
insert into public.promo_codes (code, title_vi, amount_vnd) values ('GIAMTO', 'Giảm quá tay', 400000);
insert into public.promo_codes (code, title_vi, percent, starts_at, ends_at) values ('HETHAN', 'Hết hạn rồi', 20, now() - interval '9 days', now() - interval '1 day');
select tests.throws($$insert into public.promo_codes (code, title_vi, percent) values ('QUA50', 'Quá 50', 60)$$, 'percent', 'không giảm quá 50%');
select tests.throws($$insert into public.promo_codes (code, title_vi, percent, amount_vnd) values ('HAIKIEU', 'Hai kiểu', 10, 1000)$$, 'check', 'chỉ một kiểu giảm');

-- Báo giá
select pg_temp.act('c1');
select tests.eq((select price_vnd from public.quote_premium() where plan_id = 'month_1'), 49000, 'không mã: giá gốc');
select tests.eq((select price_vnd from public.quote_premium(' tet20 ') where plan_id = 'month_12'), 392000, 'giảm 20%, không phân biệt hoa thường và khoảng trắng');
select tests.ok((select error like '%không áp dụng cho gói này%' and price_vnd = 49000 from public.quote_premium('GIAM90K') where plan_id = 'month_1'), 'mã chỉ cho gói 12 tháng');
select tests.eq((select price_vnd from public.quote_premium('GIAMTO') where plan_id = 'month_12'), 245000, 'giảm theo số tiền cũng không quá nửa giá');
select tests.ok((select error like '%hết hạn%' from public.quote_premium('HETHAN') where plan_id = 'month_1'), 'mã hết hạn');
select tests.ok((select error like '%Không có mã%' from public.quote_premium('KHONGCO') where plan_id = 'month_1'), 'mã không tồn tại');
select tests.throws($$select public.create_premium_order('month_1', 'KHONGCO')$$, 'Không có mã', 'không tạo đơn với mã sai');

-- Đơn có mã, giới hạn lượt
select (public.create_premium_order('month_1', 'tet20')).payment_code as p1 \gset
select tests.eq((select price_vnd || '/' || discount_vnd from public.premium_orders where payment_code = :'p1'), '39200/9800', 'đơn chốt giá sau giảm');
select tests.eq((public.create_premium_order('month_1', 'TET20')).payment_code, :'p1', 'bấm lại thì dùng đơn cũ');
select tests.throws($$select public.create_premium_order('month_12', 'TET20')$$, 'hết lượt', 'mã một lượt không dùng cho đơn thứ hai');
select pg_temp.act('c2');
select tests.throws($$select public.create_premium_order('month_1', 'TET20')$$, 'hết lượt', 'người khác không dùng được khi hết lượt');
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.eq((select count(*) from public.active_promotions() where code = 'TET20')::int, 0, 'mã hết lượt không còn quảng bá');
select tests.throws($$select * from public.quote_premium('TET20')$$, 'permission denied', 'khách không dò mã được');
select tests.throws($$select * from public.promo_codes$$, 'permission denied', 'khách không đọc bảng mã');
reset role;
select pg_temp.act('');
update public.premium_orders set created_at = now() - interval '4 days' where payment_code = :'p1';
select tests.eq((select count(*) from public.active_promotions() where code = 'TET20')::int, 1, 'đơn chờ quá 3 ngày nhả lượt');

-- Giới thiệu: tắt sẵn, bật rồi mới dùng
set local role authenticated;
select pg_temp.act('e1');
select tests.eq(public.set_my_referral_code('duocsi lan'), 'DUOCSILAN', 'chuyên gia tự đặt mã');
select tests.throws($$select public.set_my_referral_code('TET20')$$, 'đã có người dùng', 'không trùng mã giảm giá');
select tests.eq((select price_vnd from public.quote_premium() where plan_id = 'month_12'), 490000, 'chưa bật chương trình: chuyên gia chưa có ưu đãi');
select pg_temp.act('c2');
select tests.throws($$select public.set_my_referral_code('TUDAT')$$, 'Chỉ chuyên gia', 'thành viên thường không tự đặt mã');
select tests.ok((select code ~ '^GT[0-9A-F]{6}$' and commission_pct = 10 from public.my_referral()), 'thành viên có mã tự sinh, hoa hồng 10%');
select tests.eq((select count(*) from public.referral_codes)::int, 1, 'chỉ thấy mã của mình');
select tests.throws($$select public.create_premium_order('month_12', 'DUOCSILAN')$$, 'Không có mã', 'chưa bật thì mã giới thiệu chưa dùng được');
select pg_temp.act('a1');
select tests.throws($$insert into public.promo_codes (code, title_vi, percent) values ('DUOCSILAN', 'Trùng mã', 10)$$, 'mã giới thiệu', 'mã giảm giá không trùng mã giới thiệu');
update public.promo_settings set referral_enabled = true;
select pg_temp.act('e1');
select tests.eq((select commission_pct from public.my_referral()), 20, 'chuyên gia hưởng 20%');
select tests.eq((select price_vnd from public.quote_premium() where plan_id = 'month_12'), 392000, 'chuyên gia tự được giảm 20%');
select tests.throws($$select public.create_premium_order('month_12', 'DUOCSILAN')$$, 'chính mình', 'không dùng mã của chính mình');

select pg_temp.act('c2');
select (public.create_premium_order('month_12', 'DUOCSILAN')).payment_code as p2 \gset
select (public.create_premium_order('month_1', 'DUOCSILAN')).payment_code as p3 \gset
select tests.eq((select price_vnd from public.premium_orders where payment_code = :'p2'), 441000, 'người mới được giảm 10%');
select pg_temp.act('a1');
select (public.update_premium_order((select id from public.premium_orders where payment_code = :'p2'), 'confirm_paid')).status;
select (public.update_premium_order((select id from public.premium_orders where payment_code = :'p3'), 'confirm_paid')).status;
select pg_temp.act('e1');
select tests.eq((select count(*) || '/' || sum(amount_vnd) from public.referral_commissions), '1/88200', 'hoa hồng 20% của số tiền thật thu, chỉ cho đơn đầu tiên');
select tests.throws($$select referee_id from public.referral_commissions$$, 'permission denied', 'người giới thiệu không thấy ai đã mua');
select tests.ok((select holding_vnd = 88200 and available_vnd = 0 and people = 1 from public.my_referral()), 'hoa hồng đang chờ đủ ngày');
select tests.throws($$select public.request_payout('VietinBank', '0123456789', 'Nguyen Lan')$$, 'Cần có ít nhất', 'chưa rút được khi còn chờ');
select pg_temp.act('c2');
-- Hết hạn gói rồi mua lại (còn hạn thì đã bị chặn từ trước khi xét mã)
reset role;
select pg_temp.act('');
update public.profiles set premium_until = now() - interval '1 minute' where id = '00000000-0000-0000-0000-0000000feec2';
set local role authenticated;
select pg_temp.act('c2');
select tests.throws($$select public.create_premium_order('month_1', 'DUOCSILAN')$$, 'đầu tiên', 'đã mua rồi thì không dùng mã giới thiệu');
select tests.eq((select count(*) from public.referral_commissions)::int, 0, 'người khác không thấy hoa hồng');

-- Có hai quản trị viên thì không ai tự xác nhận đơn mang mã của mình
reset role;
select pg_temp.act('');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000feeb1';
set local role authenticated;
select pg_temp.act('b1');
select code as mb from public.my_referral() \gset
select pg_temp.act('c3');
select (public.create_premium_order('month_12', :'mb')).id as o3 \gset
select pg_temp.act('b1');
select tests.throws(format('select public.update_premium_order(%L, ''confirm_paid'')', :'o3'), 'mã giới thiệu của bạn', 'không tự xác nhận đơn mang mã của mình');

-- Rút tiền
reset role;
select pg_temp.act('');
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000feeb1';
update public.referral_commissions set available_at = now();
update public.promo_settings set min_payout_vnd = 50000;
set local role authenticated;
select pg_temp.act('e1');
select tests.throws($$select public.request_payout('V', '12', 'x')$$, 'chưa đúng', 'thông tin ngân hàng sai');
select public.request_payout('VietinBank', '0123 456 789', 'Nguyen Lan') as w1 \gset
select tests.throws($$select public.request_payout('VietinBank', '0123456789', 'Nguyen Lan')$$, 'chờ xử lý', 'mỗi lúc một yêu cầu');
select tests.throws(format('select public.process_payout(%s, ''paid'')', :'w1'), 'Chỉ quản trị viên', 'không tự duyệt');
select pg_temp.act('b1');
select tests.eq((select count(*) from public.referral_payouts)::int, 0, 'điều hành viên không thấy số tài khoản');
select pg_temp.act('a1');
select tests.throws(format('select public.void_commission(%s, ''Hoàn tiền'')', (select id from public.admin_commissions() where amount_vnd = 88200)), 'đang nằm trong', 'không huỷ khoản đang rút');
select public.process_payout(:w1, 'rejected', 'Sai tên');
select pg_temp.act('e1');
select tests.eq((select available_vnd from public.my_referral()), 88200::bigint, 'từ chối thì tiền trở lại');
select public.request_payout('VietinBank', '0123456789', 'Nguyen Lan') as w2 \gset
select pg_temp.act('a1');
select public.process_payout(:w2, 'paid', 'FT123');
select tests.throws(format('select public.process_payout(%s, ''paid'')', :'w2'), 'không còn chờ', 'không trả hai lần');
select pg_temp.act('e1');
select tests.ok((select paid_vnd = 88200 and available_vnd = 0 from public.my_referral()), 'đã nhận hoa hồng');

-- Xoá tài khoản: giữ số tiền, bỏ thông tin ngân hàng
select public.delete_my_account();
reset role;
select pg_temp.act('');
select tests.ok((select member_id is null and account_no is null and amount_vnd = 88200 and status = 'paid' from public.referral_payouts where id = :w2), 'xoá tài khoản thì xoá số tài khoản ngân hàng');
rollback;
\o
