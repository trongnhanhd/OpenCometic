-- Kiểm thử uy tín trao đổi nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.exchange_feedback;
delete from public.ingredient_offers;
delete from public.notifications where kind = 'sharing';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_offers (ingredient_id, kind, amount_g, province) values ('ing_glycerin', 'give', 50, 'ha-noi');
select (select id from public.ingredient_offers)::text as oid \gset

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.offer_requests (offer_id, message) values (:oid, 'Cho mình xin nhé');
select tests.throws(format($$insert into public.exchange_feedback (kind, ref_id, to_user, positive) values ('offer', %s, '00000000-0000-0000-0000-0000000000c1', true)$$, :oid), 'trao đổi xong', 'chưa được đồng ý thì chưa đánh giá');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
update public.offer_requests set status = 'accepted';
insert into public.exchange_feedback (kind, ref_id, to_user, positive, comment) values ('offer', :oid, '00000000-0000-0000-0000-0000000000c2', true, '  Đến đúng hẹn ');
select tests.eq((select comment from public.exchange_feedback), 'Đến đúng hẹn', 'chủ tin đánh giá người nhận');
select tests.throws(format($$insert into public.exchange_feedback (kind, ref_id, to_user, positive) values ('offer', %s, '00000000-0000-0000-0000-0000000000c2', false)$$, :oid), 'unique', 'mỗi lần trao đổi đánh giá một lần');
select tests.throws(format($$insert into public.exchange_feedback (kind, ref_id, to_user, positive) values ('offer', %s, '00000000-0000-0000-0000-0000000000b1', true)$$, :oid), 'trao đổi xong', 'không đánh giá người ngoài');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.exchange_feedback (kind, ref_id, to_user, positive, comment) values ('offer', :oid, '00000000-0000-0000-0000-0000000000c1', true, 'Chiết sạch, nhãn rõ');
update public.exchange_feedback set positive = false where from_user = '00000000-0000-0000-0000-0000000000c1';
select tests.eq((select positive from public.exchange_feedback where from_user = '00000000-0000-0000-0000-0000000000c1'), true, 'không sửa đánh giá người khác');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'sharing' and title like '%đánh giá%')::int, 2, 'báo người được đánh giá');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select positive || '/' || people from public.member_trust where user_id = '00000000-0000-0000-0000-0000000000c2'), '1/1', 'uy tín công khai');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$update public.exchange_feedback set status = 'hidden' where from_user = '00000000-0000-0000-0000-0000000000c2'$$, 'lý do', 'ẩn cần lý do');
update public.exchange_feedback set status = 'hidden', hidden_reason = 'Lời lẽ không phù hợp', positive = false where from_user = '00000000-0000-0000-0000-0000000000c2';
select tests.eq((select positive from public.exchange_feedback where from_user = '00000000-0000-0000-0000-0000000000c2'), true, 'điều hành viên không đổi nội dung');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.member_trust where user_id = '00000000-0000-0000-0000-0000000000c1')::int, 0, 'đánh giá bị ẩn không tính');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$update public.exchange_feedback set comment = 'sửa' where from_user = '00000000-0000-0000-0000-0000000000c2'$$, 'bị ẩn', 'đánh giá bị ẩn không sửa được');

reset role;
delete from public.exchange_feedback;
delete from public.ingredient_offers;
delete from public.notifications where kind = 'sharing';
