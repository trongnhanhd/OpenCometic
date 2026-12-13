-- Kiểm thử nguồn địa phương và chia lẻ nguyên liệu trong cộng đồng.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.vn_provinces)::int, 34, 'đủ 34 tỉnh thành');
delete from public.ingredient_offers;
delete from public.notifications where kind = 'sharing';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.member_areas (province) values ('ha-noi');
select tests.eq((select province from public.member_areas), 'ha-noi', 'lưu khu vực của tôi');
select tests.throws($$insert into public.ingredient_offers (ingredient_id, kind, amount_g, province, expires_on) values ('ing_glycerin', 'give', 50, 'ha-noi', '2020-01-01')$$, 'hết hạn', 'chặn nguyên liệu đã hết hạn');
select tests.throws($$insert into public.ingredient_offers (ingredient_id, kind, amount_g, price_vnd, province) values ('ing_glycerin', 'give', 50, 10000, 'ha-noi')$$, 'check', 'tin tặng không ghi giá');
insert into public.ingredient_offers (ingredient_id, kind, amount_g, price_vnd, province, note) values ('ing_glycerin', 'share', 100, 15000, 'ha-noi', '  chiết chai mới ');
select (select id from public.ingredient_offers)::text as oid \gset
select tests.eq((select note || status from public.ingredient_offers), 'chiết chai mớiopen', 'đăng tin chia lẻ');
update public.ingredient_offers set status = 'hidden';
select tests.eq((select status from public.ingredient_offers), 'open', 'chủ tin không tự ẩn');
select tests.throws(format($$insert into public.offer_requests (offer_id, message) values (%s, 'cho mình xin')$$, :oid), 'chính bạn', 'không tự gửi yêu cầu cho tin mình');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.member_areas)::int, 0, 'không thấy khu vực người khác');
insert into public.offer_requests (offer_id, message, contact) values (:oid, 'Mình ở Cầu Giấy, nhận 50 g được không?', 'Zalo 09xx');
update public.ingredient_offers set amount_g = 1;
select tests.eq((select amount_g from public.ingredient_offers)::numeric, 100.00::numeric, 'không sửa tin người khác');
update public.offer_requests set status = 'accepted';
select tests.eq((select status from public.offer_requests), 'pending', 'người gửi không tự đồng ý');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c1')::int, 1, 'báo chủ tin có yêu cầu');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select contact from public.offer_requests), 'Zalo 09xx', 'chủ tin thấy cách liên hệ');
update public.offer_requests set status = 'accepted', owner_reply = 'Hẹn bạn 18h ở Cầu Giấy', message = 'sửa';
select tests.eq((select status || '|' || message from public.offer_requests), 'accepted|Mình ở Cầu Giấy, nhận 50 g được không?', 'chủ tin đồng ý, không sửa lời nhắn');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 1, 'báo người gửi khi được đồng ý');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select count(*) from public.offer_requests$$, 'permission', 'khách không đọc được yêu cầu');
select tests.eq((select accepted from public.offer_request_counts)::int, 1, 'đếm yêu cầu công khai');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$update public.ingredient_offers set status = 'hidden'$$, 'lý do', 'ẩn tin cần lý do');
update public.ingredient_offers set status = 'hidden', hidden_reason = 'Nguyên liệu không rõ nguồn gốc';
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ingredient_offers)::int, 0, 'tin bị ẩn không hiện công khai');

reset role;
delete from public.ingredient_offers;
delete from public.member_areas;
delete from public.notifications where kind = 'sharing';
