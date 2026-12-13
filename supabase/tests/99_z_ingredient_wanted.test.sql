-- Kiểm thử tin cần nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.ingredient_wanted;
delete from public.ingredient_offers;
delete from public.member_areas;
delete from public.notifications where kind = 'sharing';
delete from public.my_pantry where ingredient_id = 'ing_squalane';

-- c2 và b1 ở Hà Nội, có squalane trong tủ; b1 tắt báo. a1 ở Huế có squalane.
insert into public.member_areas (user_id, province, wanted_alerts) values
  ('00000000-0000-0000-0000-0000000000c2', 'ha-noi', true),
  ('00000000-0000-0000-0000-0000000000b1', 'ha-noi', false),
  ('00000000-0000-0000-0000-0000000000a1', 'hue', true),
  ('00000000-0000-0000-0000-0000000000c1', 'ha-noi', true);
insert into public.my_pantry (user_id, ingredient_id, amount_g) values
  ('00000000-0000-0000-0000-0000000000c2', 'ing_squalane', 80),
  ('00000000-0000-0000-0000-0000000000b1', 'ing_squalane', 80),
  ('00000000-0000-0000-0000-0000000000a1', 'ing_squalane', 80),
  ('00000000-0000-0000-0000-0000000000c1', 'ing_squalane', 5);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_wanted (ingredient_id, amount_g, max_price_vnd, province, note) values ('ing_squalane', 30, 40000, 'ha-noi', '  cho mẻ serum ');
select (select id from public.ingredient_wanted)::text as wid \gset
select tests.eq((select status || '|' || note || '|' || alerted from public.ingredient_wanted), 'open|cho mẻ serum|1', 'đăng tin cần, báo đúng 1 người cùng tỉnh có trong tủ');
update public.ingredient_wanted set status = 'hidden';
select tests.eq((select status from public.ingredient_wanted), 'open', 'chủ tin không tự ẩn');
select tests.throws(format($$insert into public.wanted_replies (wanted_id, message) values (%s, 'tôi có')$$, :wid), 'chính bạn', 'không tự trả lời tin mình');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 1, 'người có trong tủ nhận báo');
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1'))::int, 0, 'người tắt báo hoặc khác tỉnh không nhận');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
insert into public.ingredient_offers (ingredient_id, kind, amount_g, province) values ('ing_glycerin', 'give', 50, 'hue');
select (select id from public.ingredient_offers)::text as oid \gset
select tests.throws(format($$insert into public.wanted_replies (wanted_id, message, offer_id) values (%s, 'có nè', %s)$$, :wid, :oid), 'cùng nguyên liệu', 'chỉ gắn tin chia lẻ cùng nguyên liệu');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.wanted_replies (wanted_id, message, contact) values (:wid, 'Mình có 80 g, chiết cho bạn 30 g', 'Zalo 09xx');
update public.wanted_replies set status = 'chosen';
select tests.eq((select status from public.wanted_replies), 'pending', 'người trả lời không tự chọn mình');
select tests.eq((select count(*) from public.ingredient_wanted where user_id <> '00000000-0000-0000-0000-0000000000c2')::int, 1, 'thấy tin đang mở');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select count(*) from public.wanted_replies$$, 'permission', 'khách không đọc được trả lời');
select tests.eq((select replies from public.wanted_reply_counts), 1, 'đếm trả lời công khai');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select contact from public.wanted_replies), 'Zalo 09xx', 'người đăng thấy cách liên hệ');
update public.wanted_replies set status = 'chosen', message = 'sửa';
select tests.eq((select status || '|' || message from public.wanted_replies), 'chosen|Mình có 80 g, chiết cho bạn 30 g', 'chọn trả lời, không sửa lời nhắn');
select tests.eq((select status from public.ingredient_wanted), 'found', 'chọn xong thì tin chuyển đã tìm được');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 2, 'báo người được chọn');
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and user_id = '00000000-0000-0000-0000-0000000000c1')::int, 1, 'báo người đăng có trả lời');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.wanted_replies (wanted_id, message) values (%s, 'muộn rồi')$$, :wid), 'không còn', 'tin đã tìm được không nhận thêm');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$update public.ingredient_wanted set status = 'hidden'$$, 'lý do', 'ẩn cần lý do');
update public.ingredient_wanted set status = 'hidden', hidden_reason = 'Spam';
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ingredient_wanted)::int, 0, 'tin bị ẩn không hiện công khai');

reset role;
delete from public.ingredient_wanted;
delete from public.ingredient_offers;
delete from public.member_areas;
delete from public.my_pantry where ingredient_id = 'ing_squalane';
delete from public.notifications where kind = 'sharing' or link like '/sharing/wanted/%';
