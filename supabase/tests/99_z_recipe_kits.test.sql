-- Kiểm thử bộ kit bán kèm công thức: chỉ gói Pro đăng bán, nhiều bộ kit một công thức, đặt mua, ẩn khi hết Pro.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_kits;
delete from public.notifications where kind = 'sharing';
update public.profiles set premium_until = null
 where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c3');
select id as rid from public.recipes where status = 'published' and visibility = 'public' order by id limit 1 \gset
select id as xid from public.recipes where status <> 'published' order by id limit 1 \gset

set role authenticated;
-- c1 gói Miễn phí: không đăng bán được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province) values (%L, 'Kit thử', 100, 90000, 'ha-noi')$$, :'rid'),
  'gói Pro', 'gói Miễn phí không đăng bán bộ kit');

-- c1, c2 lên Pro
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days'
 where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province) values (%L, 'Kit nháp', 100, 90000, 'ha-noi')$$, :'xid'),
  'đã xuất bản', 'không đăng kit cho công thức chưa xuất bản');
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province, excluded_ids, includes_packaging)
  values (:'rid', '  Kit 100 g cân sẵn ', 100, 120000, 'ha-noi', '{ing_aqua}', true);
select id::text as k1 from public.recipe_kits \gset
select tests.eq((select title || '|' || status from public.recipe_kits), 'Kit 100 g cân sẵn|open', 'Pro đăng bán bộ kit');
update public.recipe_kits set status = 'hidden';
select tests.eq((select status from public.recipe_kits where id = :k1), 'open', 'người bán không tự ẩn');

-- c2 cũng đăng kit cho cùng công thức
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province) values (:'rid', 'Kit 50 g', 50, 0, 'ho-chi-minh');
update public.recipe_kits set price_vnd = 1 where id = :k1;
select tests.eq((select price_vnd from public.recipe_kits where id = :k1)::int, 120000, 'không sửa kit người khác');

-- c3 gói Miễn phí xem được cả hai và đặt mua
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_kits where recipe_id = :'rid')::int, 2, 'một công thức có nhiều bộ kit');
select tests.throws(format($$insert into public.kit_requests (kit_id, quantity) values (%s, 1)$$, :k1), 'địa chỉ', 'đơn cần thông tin giao hàng');
select tests.throws(format($$insert into public.kit_requests (kit_id, recipient, phone, province, address, payment) values (%s, 'Lan', '0901234567', 'ha-noi', '12 Cầu Giấy', 'bank')$$, :k1), 'không nhận', 'cách thanh toán phải hợp lệ');
insert into public.kit_requests (kit_id, quantity, message, recipient, phone, province, address, payment)
  values (:k1, 2, 'Gửi giờ hành chính', 'Lan', '0901 234 567', 'ha-noi', '12 Cầu Giấy, Hà Nội', 'cod');
select tests.eq((select unit_price_vnd from public.kit_requests)::int, 120000, 'chốt giá lúc đặt');
select tests.throws(format($$insert into public.kit_requests (kit_id, recipient, phone, province, address, payment) values (%s, 'Lan', '0901234567', 'ha-noi', '12 Cầu Giấy', 'cod')$$, :k1), 'duplicate', 'mỗi lúc một đơn chờ cho cùng bộ kit');
update public.kit_requests set status = 'accepted';
select tests.eq((select status from public.kit_requests), 'pending', 'người đặt không tự nhận đơn');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c1')::int, 1, 'báo người bán có đơn');
select tests.eq((select n.link from public.notifications n where n.kind = 'sharing' and n.user_id = '00000000-0000-0000-0000-0000000000c1'), (select format('/cua-toi/don-hang?ban=1&don=%s#don-%s', id, id) from public.kit_requests), 'thông báo mở thẳng đơn bán');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.kit_requests (kit_id, message) values (%s, 'mua')$$, :k1), 'chính bạn', 'không tự đặt kit mình');
select tests.eq((select phone from public.kit_requests), '0901 234 567', 'người bán thấy số điện thoại');
update public.kit_requests set status = 'shipped';
select tests.eq((select status from public.kit_requests), 'pending', 'chưa xác nhận thì chưa gửi được');
update public.kit_requests set status = 'accepted', seller_reply = 'Tổng 250k gồm ship', quantity = 9, address = 'khác';
select tests.eq((select status || '|' || quantity || '|' || address from public.kit_requests), 'accepted|2|12 Cầu Giấy, Hà Nội', 'người bán xác nhận đơn, không sửa số bộ, địa chỉ');
update public.kit_requests set status = 'shipped', tracking_code = 'GHN123';
select tests.ok((select status = 'shipped' and tracking_code = 'GHN123' and shipped_at is not null from public.kit_requests), 'người bán báo đã gửi kèm mã vận đơn');
update public.kit_requests set status = 'received';
select tests.eq((select status from public.kit_requests), 'shipped', 'người bán không tự báo đã nhận');
insert into public.exchange_feedback (kind, ref_id, to_user, positive) values ('kit', :k1, '00000000-0000-0000-0000-0000000000c3', true);
select tests.eq((select count(*) from public.exchange_feedback where kind = 'kit')::int, 1, 'đánh giá sau giao dịch bộ kit');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', false);
update public.kit_requests set status = 'withdrawn';
select tests.eq((select status from public.kit_requests), 'shipped', 'đã gửi thì không huỷ được');
update public.kit_requests set status = 'received';
select tests.ok((select status = 'received' and received_at is not null from public.kit_requests), 'người mua báo đã nhận hàng');
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c3')::int, 3, 'báo người mua khi xác nhận, khi gửi và khi được đánh giá');
select tests.eq((select count(*) from public.notifications n join public.kit_requests k on n.link = format('/cua-toi/don-hang?don=%s#don-%s', k.id, k.id) where n.user_id = '00000000-0000-0000-0000-0000000000c3')::int, 2, 'người mua được dẫn tới đơn đã mua');
set role authenticated;

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select accepted from public.kit_request_counts where kit_id = :k1)::int, 1, 'đếm đơn công khai');
select tests.throws($$select count(*) from public.kit_requests$$, 'permission', 'khách không đọc được đơn');

-- c1 hết Pro: kit không hiện công khai, không mở bán lại được
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000000c1';
set role anon;
select tests.eq((select count(*) from public.recipe_kits)::int, 1, 'kit của người hết Pro tự ẩn');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_kits where seller_id = auth.uid())::int, 1, 'người bán vẫn thấy kit của mình');
update public.recipe_kits set status = 'paused' where id = :k1;
select tests.throws(format($$update public.recipe_kits set status = 'open' where id = %s$$, :k1), 'hết hạn', 'hết Pro không mở bán lại');

-- Điều hành viên ẩn kit cần lý do
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$update public.recipe_kits set status = 'hidden' where title = 'Kit 50 g'$$, 'lý do', 'ẩn kit cần lý do');
update public.recipe_kits set status = 'hidden', hidden_reason = 'Không ghi nguồn nguyên liệu' where title = 'Kit 50 g';
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.recipe_kits)::int, 0, 'kit bị ẩn không hiện công khai');

reset role;
delete from public.exchange_feedback where kind = 'kit';
delete from public.recipe_kits;
delete from public.notifications where kind = 'sharing' or link like '/kits/%';
update public.profiles set premium_until = null
 where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');
