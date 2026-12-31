-- Kiểm thử gói Business: kích hoạt, khuyến mãi của cửa hàng, tiếp thị liên kết, hoa hồng, quyền xem.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.act(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000fcc%s","role":"authenticated"}', p), true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000fcc' || n)::uuid, 'ch' || n || '@test', '{}' from unnest(array['a1','b1','b2','c1','c2','d1']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000fcca1';
update public.premium_plans set active = true where tier = 'business';
select id as rid from public.recipes where status = 'published' and visibility = 'public' order by id limit 1 \gset

-- b1 mua Business: có cả Pro
set local role authenticated;
select pg_temp.act('b1');
select tests.throws($$insert into public.shop_promos (channel, title_vi, percent) values ('kits', 'Chưa mua gói', 10)$$, 'row-level security', 'chưa có Business không tạo được khuyến mãi');
select tests.throws($$insert into public.shop_programs (commission_pct) values (10)$$, 'row-level security', 'chưa có Business không mở được tiếp thị');
select (public.create_premium_order('business_1')).id as o1 \gset
select pg_temp.act('a1');
select public.update_premium_order(:'o1', 'confirm_paid');
select pg_temp.act('b1');
select tests.ok(public.is_business() and public.is_premium(), 'Business gồm cả Pro');
select tests.ok(public.my_business_until() between now() + interval '27 days' and now() + interval '32 days', 'hạn một tháng');
select tests.throws($$select public.create_premium_order('business_12')$$, 'đang dùng gói Business', 'còn hạn Business thì không mua thêm Business');
select tests.throws($$select public.create_premium_order('month_1')$$, 'đang dùng gói Business', 'còn hạn Business thì không mua Pro');
reset role;
select tests.throws($$update public.profiles set business_until = now() + interval '9 years' where id = '00000000-0000-0000-0000-0000000fccb1'$$, 'chỉ thay đổi qua thanh toán', 'không tự đặt hạn Business');
-- b2 chỉ có Pro
select set_config('request.jwt.claims', '', true);
update public.profiles set premium_until = now() + interval '9 days' where id = '00000000-0000-0000-0000-0000000fccb2';
set local role authenticated;
select pg_temp.act('b2');
select tests.ok(public.is_premium() and not public.is_business(), 'Pro không phải Business');
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province) values (:'rid', 'Kit của b2', 100, 100000, 'ha-noi');

-- b1 bán kit, tạo khuyến mãi
select pg_temp.act('b1');
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, ship_fee_vnd, province) values (:'rid', 'Kit của b1', 100, 100000, 20000, 'ha-noi') returning id as k1 \gset
insert into public.shop_promos (channel, title_vi, percent) values ('kits', 'Giảm 5% mọi đơn', 5);
insert into public.shop_promos (channel, title_vi, code, percent, min_order_vnd, max_uses, per_member) values ('kits', 'Mừng khai trương', 'KHAI20', 20, 200000, 2, 1) returning id as p20 \gset
insert into public.shop_promos (channel, title_vi, code, amount_vnd, listed) values ('kits', 'Mã riêng', 'RIENG90K', 90000, false);
select tests.throws($$insert into public.shop_promos (channel, title_vi, percent) values ('kits', 'Quá tay', 60)$$, 'percent', 'không giảm quá 50%');
select tests.throws($$insert into public.shop_promos (channel, title_vi, percent) values ('store', 'Thiếu cửa hàng', 10)$$, 'check', 'kênh cửa hàng cần chọn cửa hàng');
select tests.throws($$update public.shop_promos set hidden_reason = null$$, 'permission denied', 'cửa hàng không tự bỏ ẩn');
insert into public.shop_programs (commission_pct, hold_days, terms) values (10, 7, 'Không chạy quảng cáo tên thương hiệu');
select tests.throws($$select public.join_shop('00000000-0000-0000-0000-0000000fccb1', 'VCB 0123456789 B1')$$, 'chính mình', 'không tự tiếp thị cho mình');

-- d1 tham gia tiếp thị
select pg_temp.act('d1');
select tests.eq((select count(*) from public.shop_promos)::int, 0, 'người ngoài không đọc bảng khuyến mãi');
select tests.throws($$select public.join_shop('00000000-0000-0000-0000-0000000fccb1', 'ngắn')$$, 'số tài khoản', 'cần thông tin nhận tiền');
select tests.throws($$select public.join_shop('00000000-0000-0000-0000-0000000fccb2', 'VCB 0123456789 D1')$$, 'không nhận', 'cửa hàng không có chương trình');
select public.join_shop('00000000-0000-0000-0000-0000000fccb1', 'VCB 0123456789 NGUYEN D') as code \gset
select tests.eq(public.join_shop('00000000-0000-0000-0000-0000000fccb1', 'ACB 9876543210 NGUYEN D'), :'code', 'sửa thông tin nhận tiền giữ nguyên mã');
select tests.throws($$update public.shop_affiliates set clicks = 99$$, 'permission denied', 'không tự sửa lượt mở');
select set_config('request.jwt.claims', '', true);
set local role anon;
select tests.eq(public.affiliate_visit(:'code')::text, '00000000-0000-0000-0000-0000000fccb1', 'khách mở liên kết');
select tests.ok(public.affiliate_visit('TLSAI') is null, 'mã sai');
select tests.eq((select count(*) from public.shop_offers('00000000-0000-0000-0000-0000000fccb1'))::int, 2, 'khách thấy khuyến mãi công khai, không thấy mã riêng');
select tests.throws($$select * from public.shop_affiliates$$, 'permission denied', 'khách không xem người tiếp thị');
set local role authenticated;

-- c1 đặt mua
select pg_temp.act('c1');
select tests.eq((select discount_vnd || '|' || label from public.quote_kit(:k1, 1)), '5000|Giảm 5% mọi đơn', 'tự áp dụng khuyến mãi không mã');
select tests.eq((select discount_vnd from public.quote_kit(:k1, 2, ' khai20 ')), 40000, 'mã lợi hơn khuyến mãi tự động');
select tests.ok((select error like '%đơn từ%' and discount_vnd = 5000 from public.quote_kit(:k1, 1, 'KHAI20')), 'chưa đủ tiền hàng');
select tests.eq((select discount_vnd from public.quote_kit(:k1, 1, 'RIENG90K')), 50000, 'không giảm quá nửa tiền hàng');
select tests.ok((select error like '%không có mã%' from public.quote_kit(:k1, 1, 'BAYBA')), 'mã không có');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, promo_code, affiliate_code)
  values (:k1, 2, 'Lan', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod', 'KHAI20', :'code') returning id as r1 \gset
select tests.eq((select discount_vnd || '|' || commission_pct from public.kit_requests where id = :r1), '40000|10', 'đơn chốt mức giảm và hoa hồng');
select tests.throws($$update public.kit_requests set discount_vnd = 200000$$, 'permission denied', 'người mua không tự sửa mức giảm');
update public.kit_requests set quantity = 1 where id = :r1;
select tests.eq((select discount_vnd from public.kit_requests where id = :r1), 0, 'giảm số bộ dưới mức tối thiểu thì mất ưu đãi');
update public.kit_requests set quantity = 2 where id = :r1;
select tests.ok((select error like '%hết lượt%' from public.quote_kit(:k1, 2, 'KHAI20')), 'mỗi người một lượt');
-- d1 tự mua qua liên kết của mình: không có hoa hồng
select pg_temp.act('d1');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, promo_code, affiliate_code)
  values (:k1, 2, 'Dũng', '0901234568', 'ha-noi', '13 Cầu Giấy', 'cod', 'KHAI20', :'code');
select tests.ok((select affiliate_id is null and commission_pct = 0 and discount_vnd = 40000 from public.kit_requests), 'tự mua không có hoa hồng');
select pg_temp.act('c2');
select tests.ok((select error like '%hết lượt%' from public.quote_kit(:k1, 2, 'KHAI20')), 'hết tổng số lượt');

-- Mức hoa hồng riêng (20270113000000_commission_rates.sql)
savepoint rates;
create function pg_temp.order_pct(p_kit bigint, p_code text) returns int language plpgsql as $$
declare v int;
begin
  insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, affiliate_code)
  values (p_kit, 1, 'Mai', '0901234569', 'ha-noi', '14 Cầu Giấy', 'cod', p_code) returning commission_pct into v;
  delete from public.kit_requests where user_id = auth.uid() and status = 'pending' and recipient = 'Mai';
  return v;
end $$;
select tests.throws(format('select public.set_kit_rate(%s, 5)', :k1), 'Không tìm thấy', 'người khác không đặt mức cho bộ kit');
select tests.throws($$select public.set_affiliate_rate((select id from public.shop_affiliates), 40)$$, 'Không tìm thấy', 'người khác không đặt mức cho người tiếp thị');
select tests.eq(pg_temp.order_pct(:k1, :'code'), 10, 'mặc định theo mức chung');
select pg_temp.act('d1');
select tests.throws($$select public.set_affiliate_rate((select id from public.shop_affiliates), 40)$$, 'Không tìm thấy', 'không tự nâng mức của mình');
select tests.throws($$update public.shop_affiliates set commission_pct = 40$$, 'permission denied', 'không tự sửa thẳng mức');
select pg_temp.act('b1');
select tests.throws($$update public.shop_affiliates set commission_pct = 40$$, 'permission denied', 'cửa hàng đổi mức qua hàm để người tiếp thị được báo');
select tests.throws($$select public.set_affiliate_rate((select id from public.shop_affiliates), 51)$$, '1 đến 50', 'mức quá cao');
select public.set_affiliate_rate((select id from public.shop_affiliates), 20);
select public.set_affiliate_rate((select id from public.shop_affiliates), 20);
select pg_temp.act('c2');
select tests.eq(pg_temp.order_pct(:k1, :'code'), 20, 'mức riêng của người tiếp thị');
select pg_temp.act('d1');
select tests.eq((select count(*) from public.notifications where title like '%thành 20\%')::int, 1, 'đổi mức thì báo một lần');
select tests.ok((select commission_pct = 20 and own_rate and kit_rates is null from public.affiliate_shops()), 'người tiếp thị thấy mức của mình');
select pg_temp.act('b1');
select public.set_kit_rate(:k1, 5);
select pg_temp.act('c2');
select tests.eq(pg_temp.order_pct(:k1, :'code'), 5, 'mức của bộ kit đứng trước');
select tests.eq((select count(*) from public.shop_kit_rates)::int, 0, 'người ngoài không đọc bảng mức');
select tests.ok((select commission_pct = 10 and not own_rate and kit_rates -> 0 ->> 'pct' = '5' from public.affiliate_shops()), 'người chưa tham gia thấy mức chung và mức bộ kit');
select tests.eq((select count(*) from public.my_kit_link(:k1))::int, 0, 'người chưa tham gia không có liên kết');
select pg_temp.act('d1');
select tests.eq((select code || '|' || commission_pct from public.my_kit_link(:k1)), :'code' || '|5', 'trang bộ kit hiện đúng mức');
select pg_temp.act('b1');
select tests.eq((select commission_pct from public.kit_requests where id = :r1), 10, 'đơn đã đặt giữ mức cũ');
select public.set_kit_rate(:k1, null);
select public.set_affiliate_rate((select id from public.shop_affiliates), null);
select pg_temp.act('c2');
select tests.eq(pg_temp.order_pct(:k1, :'code'), 10, 'bỏ mức riêng thì về mức chung');
rollback to savepoint rates;

-- b1 gửi hàng: ghi hoa hồng; c1 nhận hàng: tới hạn sớm hơn
select pg_temp.act('b1');
update public.shop_programs set commission_pct = 50;
update public.kit_requests set status = 'accepted' where id = :r1;
select tests.eq((select count(*) from public.shop_commissions)::int, 0, 'chưa gửi thì chưa có hoa hồng');
update public.kit_requests set status = 'shipped' where id = :r1;
select tests.eq((select base_vnd || '|' || amount_vnd || '|' || (available_at > now() + interval '27 days') from public.shop_commissions), '160000|16000|true', '10% sau giảm giá, giữ mức lúc đặt, chưa tính phí gửi');
select pg_temp.act('c1');
update public.kit_requests set status = 'received' where id = :r1;
select tests.eq((select count(*) from public.shop_commissions)::int, 0, 'người mua không thấy hoa hồng');
select pg_temp.act('d1');
select tests.ok((select available_at < now() + interval '8 days' from public.shop_commissions), 'nhận hàng xong chờ 7 ngày');
select tests.eq((select orders || '|' || clicks || '|' || holding_vnd from public.affiliate_shops() where code is not null), '1|1|16000', 'số liệu của người tiếp thị');
select tests.throws($$select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', true)$$, 'Không có khoản', 'chưa chuyển thì chưa xác nhận');

-- Trả hoa hồng
select pg_temp.act('b1');
select tests.throws($$select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 16000)$$, 'Không có khoản', 'chưa tới hạn');
reset role;
update public.shop_commissions set available_at = now() - interval '8 days';
set local role authenticated;
select tests.throws($$select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 15000)$$, '16.000 đ', 'số tiền phải khớp');
select pg_temp.act('c2');
select tests.throws($$select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 16000)$$, 'Không có khoản', 'người khác không đánh dấu thay');
select tests.eq((select overdue from public.affiliate_shops()), 1, 'người khác thấy cửa hàng đang trả chậm');
select tests.throws($$select * from public.admin_shops()$$, 'Chỉ ban quản trị', 'thành viên không xem bảng quản trị');
select tests.throws(format($$select public.hide_shop_promo(%s, 'x')$$, :p20), 'Chỉ ban quản trị', 'thành viên không ẩn được khuyến mãi');
select pg_temp.act('b1');
select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 16000, 'FT001');
select pg_temp.act('d1');
select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false);
select tests.eq((select status from public.shop_commissions), 'pending', 'báo chưa nhận thì khoản quay lại tới hạn');
select pg_temp.act('b1');
select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 16000, 'FT002');
select tests.throws($$select public.void_shop_commission((select id from public.shop_commissions), 'đổi ý')$$, 'đã trả', 'đã trả thì không huỷ');
select pg_temp.act('d1');
select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', true);
select tests.eq((select received_vnd from public.affiliate_shops())::int, 16000, 'đã nhận');

-- Tự xác nhận sau 14 ngày (20270112000000_commission_auto_confirm.sql)
savepoint auto_confirm;
reset role;
create function pg_temp.paid(p_days int, p_denied boolean default false) returns void language sql security definer as $$
  update public.shop_commissions set status = 'paid', paid_at = now() - make_interval(days => p_days), denied_at = case when p_denied then now() - interval '90 days' end $$;
create function pg_temp.book() returns text language sql as $$ select sent_vnd || '|' || received_vnd || '|' || due_vnd from public.affiliate_shops() $$;
create function pg_temp.remind() returns text language sql as $$
  select public.unread_notifications();
  select coalesce(string_agg(title, ',' order by id), '') from public.notifications where kind = 'reminder' and title like '%hoa hồng%' $$;
delete from public.notifications where kind = 'reminder';
select pg_temp.paid(13);
set local role authenticated;
select tests.eq(pg_temp.book(), '16000|0|0', 'chưa đủ 14 ngày thì còn chờ');
select tests.eq(pg_temp.remind(), 'Khoản hoa hồng sắp tự xác nhận', 'nhắc trước khi tự xác nhận');
select pg_temp.paid(14);
select tests.eq(pg_temp.book(), '0|16000|0', 'đủ 14 ngày thì tính là đã nhận');
select tests.eq(pg_temp.remind(), 'Khoản hoa hồng sắp tự xác nhận,Khoản hoa hồng đã tự xác nhận', 'báo khi đã tự xác nhận');
select tests.throws($$select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false)$$, 'Không có khoản', 'khoản đã tự xác nhận phải chỉ rõ lần chuyển');
select tests.throws($$select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false, now())$$, 'Không có khoản', 'sai lần chuyển');
select pg_temp.act('c2');
select tests.throws($$select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false, now() - interval '14 days')$$, 'Không có khoản', 'người khác không trả lời thay');
select pg_temp.act('d1');
select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false, now() - interval '14 days');
select tests.eq(pg_temp.book(), '0|0|16000', 'vẫn báo chưa nhận được sau khi tự xác nhận');
select pg_temp.act('b1');
select public.pay_shop_commissions('00000000-0000-0000-0000-0000000fccd1', 16000, 'FT003');
select tests.ok((select denied_at is not null and status = 'paid' from public.shop_commissions), 'báo chuyển lại vẫn nhớ lần bị báo thiếu');
select tests.throws($$update public.shop_commissions set denied_at = null$$, 'permission denied', 'cửa hàng không xoá được dấu báo thiếu');
select pg_temp.act('d1');
select pg_temp.paid(60, true);
select tests.eq(pg_temp.book(), '16000|0|0', 'từng bị báo thiếu thì không tự xác nhận');
select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', true, now() - interval '60 days');
select tests.eq(pg_temp.book(), '0|16000|0', 'người tiếp thị tự xác nhận khoản đó');
select pg_temp.paid(44);
select tests.throws($$select public.answer_shop_payment('00000000-0000-0000-0000-0000000fccb1', false, now() - interval '44 days')$$, 'quá hạn báo', 'quá 44 ngày thì khép sổ');
rollback to savepoint auto_confirm;
select pg_temp.act('d1');

-- Quy trình sau khi gửi hàng (20270109000000_shop_fixes.sql)
select pg_temp.act('b1');
insert into public.shop_promos (channel, title_vi, code, percent, per_member, kit_id) values ('kits', 'Riêng bộ này', 'RIENGKIT', 50, 1, :k1);
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province) select recipe_id, 'Bộ kit thứ hai', 100, 100000, 'ha-noi' from public.recipe_kits where id = :k1 returning id as k9 \gset
select pg_temp.act('c1');
select tests.ok((select error like '%không áp dụng cho bộ kit%' from public.quote_kit(:k9, 1, 'RIENGKIT')), 'mã riêng không dùng cho bộ kit khác');
select pg_temp.act('b1');
update public.shop_promos set title_vi = 'Tên mới', max_uses = 5, ends_at = now() + interval '9 days' where code = 'RIENGKIT';
select tests.eq((select title_vi || max_uses from public.shop_promos where code = 'RIENGKIT'), 'Tên mới5', 'cửa hàng sửa được tên, số lượt');
select tests.throws($$update public.shop_promos set percent = 10 where code = 'RIENGKIT'$$, 'permission denied', 'không đổi mức giảm đã công bố');
select tests.throws(format($$delete from public.recipe_kits where id = %s$$, :k1), 'Tạm dừng', 'bộ kit đã có đơn thì không xoá');
select pg_temp.act('d1');
select tests.throws(format($$insert into public.shop_promos (channel, title_vi, percent, kit_id) values ('kits', 'Của người khác', 10, %s)$$, :k1), 'row-level security', 'không tạo khuyến mãi cho bộ kit người khác');
select pg_temp.act('c1');
delete from public.kit_requests where id = :r1;
select tests.eq((select count(*) from public.kit_requests where id = :r1)::int, 1, 'người mua không xoá được đơn đã nhận');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, promo_code, affiliate_code)
  values (:k1, 1, 'Lan', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod', 'RIENGKIT', :'code') returning id as r9 \gset
select tests.ok((select error like '%hết lượt%' from public.quote_kit(:k1, 1, 'RIENGKIT')), 'mã một lượt đã dùng');
select pg_temp.act('b1');
update public.kit_requests set status = 'accepted' where id = :r9;
update public.kit_requests set status = 'returned' where id = :r9;
select tests.eq((select status from public.kit_requests where id = :r9), 'accepted', 'chưa gửi thì chưa hoàn hàng');
update public.kit_requests set status = 'shipped' where id = :r9;
update public.kit_requests set status = 'received' where id = :r9;
select tests.eq((select status from public.kit_requests where id = :r9), 'shipped', 'chưa đủ 7 ngày thì cửa hàng chưa tự đánh dấu giao xong');
select tests.throws($$select public.delete_my_account()$$, 'hoa hồng chưa trả', 'còn nợ hoa hồng thì chưa xoá tài khoản');
savepoint shipped;
reset role; select set_config('request.jwt.claims', '', true);
alter table public.kit_requests disable trigger user;
update public.kit_requests set shipped_at = now() - interval '8 days' where id = :r9;
alter table public.kit_requests enable trigger user;
set local role authenticated; select pg_temp.act('b1');
update public.kit_requests set status = 'received' where id = :r9;
select tests.ok((select received_at is not null from public.kit_requests where id = :r9), 'sau 7 ngày cửa hàng đánh dấu giao xong được');
rollback to shipped;
update public.kit_requests set status = 'returned' where id = :r9;
select tests.eq((select status || '|' || note from public.shop_commissions where order_id = :r9), 'void|Đơn hoàn hàng', 'hoàn hàng thì huỷ hoa hồng');
select pg_temp.act('c1');
select tests.eq((select discount_vnd from public.quote_kit(:k1, 1, 'RIENGKIT')), 50000, 'hoàn hàng thì trả lại lượt mã');
select pg_temp.act('d1');
select tests.eq((select public.affiliate_visit(:'code') is not null)::text, 'true', 'liên kết của chính mình vẫn mở được');
select tests.eq((select clicks from public.shop_affiliates), 1, 'tự mở liên kết không tính lượt');

-- Báo cáo theo kênh (20270110000000_shop_report.sql)
select pg_temp.act('c2');
select tests.throws(format($$insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, source) values (%s, 1, 'Mai', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod', 'spam')$$, :k9), 'kit_requests_source_check', 'kênh lạ bị từ chối');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, source)
  values (:k9, 2, 'Mai', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod', 'facebook') returning id as r10 \gset
select tests.eq((select count(*) from public.shop_report())::int, 0, 'người khác không thấy số liệu cửa hàng');
select tests.throws($$select * from public.shop_affiliate_visits$$, 'permission denied', 'không đọc thẳng bảng lượt mở');
select pg_temp.act('b1');
select tests.eq((select count(*) from public.shop_report() where channel = 'facebook')::int, 0, 'đơn chờ xác nhận chưa tính');
update public.kit_requests set status = 'accepted' where id = :r10;
select tests.eq((select orders || '|' || revenue_vnd from public.shop_report() where channel = 'facebook'), (select '1|' || (quantity * unit_price_vnd - discount_vnd) from public.kit_requests where id = :r10), 'doanh thu theo kênh sau giảm giá');
select tests.eq((select visits || '|' || orders || '|' || returned || '|' || revenue_vnd || '|' || commission_vnd from public.shop_report() where channel = 'tiep-thi'), '1|1|1|160000|16000', 'tiếp thị: đơn hoàn hàng không tính doanh thu và hoa hồng');

-- Khiếu nại (20270111000000_kit_disputes.sql)
select pg_temp.act('c2');
select tests.throws(format($$select public.open_kit_dispute(%s, 'hu-hong', 'Chai bị vỡ khi nhận')$$, :r10), 'Chỉ khiếu nại được', 'đơn COD chưa gửi thì chưa khiếu nại');
select pg_temp.act('c1');
select tests.throws(format($$select public.open_kit_dispute(%s, 'hu-hong', 'Chai bị vỡ khi nhận')$$, :r10), 'Không tìm thấy đơn', 'không khiếu nại đơn người khác');
insert into public.kit_requests (kit_id, quantity, recipient, phone, province, address, payment, affiliate_code)
  values (:k9, 1, 'Lan', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod', :'code') returning id as r11 \gset
select pg_temp.act('b1');
update public.kit_requests set status = 'accepted' where id = :r11;
update public.kit_requests set status = 'shipped' where id = :r11;
select pg_temp.act('c1');
update public.kit_requests set status = 'received' where id = :r11;
savepoint tu_choi;
reset role;
select set_config('request.jwt.claims', '', true);
alter table public.kit_requests disable trigger user;
update public.kit_requests set status = 'declined', payment = 'cod', updated_at = now() where id = :r11;
alter table public.kit_requests enable trigger user;
select pg_temp.act('c1');
select tests.throws(format($$select public.open_kit_dispute(%s, 'chua-hoan', 'Đã chuyển 120.000 đ sáng nay')$$, :r11), 'Chỉ khiếu nại được', 'đơn COD bị từ chối thì không có gì để hoàn');
reset role;
alter table public.kit_requests disable trigger user;
update public.kit_requests set payment = 'transfer' where id = :r11;
alter table public.kit_requests enable trigger user;
select pg_temp.act('c1');
select public.open_kit_dispute(:r11, 'chua-hoan', 'Đã chuyển 120.000 đ sáng nay') as dt \gset
select pg_temp.act('b1');
select public.reply_kit_dispute(:dt, null, true);
select tests.eq((select status from public.kit_requests where id = :r11), 'returned', 'đơn chuyển khoản bị từ chối: khiếu nại hoàn tiền được');
rollback to tu_choi;
select public.open_kit_dispute(:r11, 'hu-hong', 'Chai bị vỡ khi nhận') as d1 \gset
select tests.throws(format($$select public.open_kit_dispute(%s, 'khac', 'Gửi thêm lần nữa')$$, :r11), 'đã có khiếu nại', 'mỗi đơn một khiếu nại');
select tests.throws($$update public.kit_disputes set outcome = 'nguoi-mua', status = 'resolved'$$, 'permission denied', 'không tự sửa kết quả');
select tests.throws(format($$select public.finish_kit_dispute(%s, 'nguoi-mua', 'x', null)$$, :d1), 'permission denied', 'không gọi thẳng hàm nội bộ');
select tests.throws(format($$select public.decide_kit_dispute(%s, 'nguoi-mua', 'x')$$, :d1), 'Chỉ ban quản trị', 'người mua không tự quyết định');
select tests.throws(format($$select public.add_dispute_photo(%s, '00000000-0000-0000-0000-0000000fccd1/00000000-0000-0000-0000-000000000001.jpg')$$, :d1), 'không hợp lệ', 'không gắn ảnh của người khác');
select public.add_dispute_photo(:d1, '00000000-0000-0000-0000-0000000fccc1/00000000-0000-0000-0000-000000000001.jpg');
select tests.eq((select cardinality(photos) from public.kit_disputes where id = :d1), 1, 'gắn ảnh');
select pg_temp.act('c2');
select tests.eq((select count(*) from public.kit_disputes)::int, 0, 'người ngoài không thấy khiếu nại');
select tests.throws(format($$select public.reply_kit_dispute(%s, 'x')$$, :d1), 'không phải đơn của bạn', 'người ngoài không trả lời thay');
select pg_temp.act('b1');
select tests.ok((select available_at > now() + interval '29 days' from public.shop_commissions where order_id = :r11), 'đang khiếu nại thì hoa hồng chưa tới hạn');
select public.reply_kit_dispute(:d1, 'Tôi đã bọc chống sốc, xin gửi thêm ảnh');
savepoint dispute;
select public.reply_kit_dispute(:d1, null, true);
select tests.eq((select status from public.kit_requests where id = :r11) || '|' || (select status from public.shop_commissions where order_id = :r11), 'returned|void', 'người bán nhận hoàn tiền: đơn hoàn hàng, huỷ hoa hồng');
rollback to dispute;
select pg_temp.act('c1');
select public.withdraw_kit_dispute(:d1);
select tests.eq((select outcome from public.kit_disputes where id = :d1), 'tu-thoa-thuan', 'người mua rút khiếu nại');
select tests.eq(public.open_kit_dispute(:r11, 'khac', 'Hẹn hoàn tiền mà chưa làm')::text, :'d1', 'chưa xong thì mở lại được');
select pg_temp.act('a1');
savepoint decide;
select public.decide_kit_dispute(:d1, 'nguoi-ban', 'Ảnh cho thấy chai còn nguyên');
select pg_temp.act('b1');
select tests.ok((select status = 'received' from public.kit_requests where id = :r11) and (select available_at < now() + interval '8 days' and status = 'pending' from public.shop_commissions where order_id = :r11), 'người bán đúng: giữ đơn, trả lại hạn hoa hồng cũ');
rollback to decide;
select public.decide_kit_dispute(:d1, 'nguoi-mua', 'Ảnh cho thấy chai vỡ');
select pg_temp.act('b1');
select tests.eq((select status from public.kit_requests where id = :r11) || '|' || (select status from public.shop_commissions where order_id = :r11), 'returned|void', 'người mua đúng: đơn hoàn hàng, huỷ hoa hồng');
select pg_temp.act('a1');
select tests.throws(format($$select public.decide_kit_dispute(%s, 'nguoi-ban', 'đổi ý')$$, :d1), 'đã kết thúc', 'đã quyết định thì không đổi');
select pg_temp.act('b1');
select tests.eq((select count(*) from public.notifications where title like 'Bạn cần hoàn tiền%')::int, 1, 'báo người bán hoàn tiền');

-- Nhắc hạn
reset role; select set_config('request.jwt.claims', '', true);
update public.profiles set business_until = now() + interval '3 days', premium_until = now() + interval '3 days' where id = '00000000-0000-0000-0000-0000000fccb1';
set local role authenticated; select pg_temp.act('b1');
select public.unread_notifications(); select public.unread_notifications();
select tests.eq((select count(*) from public.notifications where kind = 'reminder' and title like 'Gói % sắp hết hạn')::int, 1, 'nhắc gói sắp hết hạn đúng một lần');

-- Ban quản trị ẩn khuyến mãi; hết hạn Business thì ngừng
select pg_temp.act('a1');
select tests.eq((select paid_vnd from public.admin_shops() where owner_id = '00000000-0000-0000-0000-0000000fccb1')::int, 16000, 'ban quản trị xem số liệu cửa hàng');
select public.hide_shop_promo((select id from public.shop_promos where title_vi = 'Giảm 5% mọi đơn'), 'Tên gây hiểu lầm');
select pg_temp.act('c2');
select tests.eq((select discount_vnd from public.quote_kit(:k1, 1)), 0, 'khuyến mãi bị ẩn không áp dụng');
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set business_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000fccb1';
set local role authenticated;
select pg_temp.act('c2');
select tests.ok((select error is not null from public.quote_kit(:k1, 1, 'RIENG90K')), 'hết Business thì mã ngừng');
select tests.ok(public.affiliate_visit(:'code') is null, 'hết Business thì liên kết ngừng');

-- Người tiếp thị xoá tài khoản: đơn và sổ hoa hồng của cửa hàng còn nguyên
select pg_temp.act('d1');
select public.delete_my_account();
reset role;
select tests.ok((select affiliate_id is null from public.kit_requests where id = :r1), 'người tiếp thị xoá được tài khoản');
select tests.ok((select member_id is null and status = 'confirmed' from public.shop_commissions where order_id = :r1), 'sổ hoa hồng giữ lại');
rollback;
