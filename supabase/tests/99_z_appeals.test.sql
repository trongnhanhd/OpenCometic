-- Kiểm thử bảng giá cá nhân và kháng nghị.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.appeals;
delete from public.my_ingredient_prices;
delete from public.notifications;
create temp table _st10 as select id, status from public.recipes where id = 'rcp_sugar_scrub';
grant select on _st10 to authenticated;
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
insert into public.comments (recipe_id, user_id, body) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c1', 'Bình luận sẽ bị ẩn rồi kháng nghị');
select (select id from public.comments where body = 'Bình luận sẽ bị ẩn rồi kháng nghị')::text as cid \gset

set role authenticated;
-- Bảng giá riêng tư
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.my_ingredient_prices (ingredient_id, price_vnd, pack_g, supplier) values ('ing_almond', 120000, 500, 'Shop A');
select tests.eq((select count(*) from public.my_ingredient_prices)::int, 1, 'thành viên ghi giá của mình');
select tests.throws($$insert into public.my_ingredient_prices (ingredient_id, price_vnd, pack_g) values ('ing_aloe', 0, 100)$$, 'check', 'giá phải lớn hơn 0');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_ingredient_prices)::int, 0, 'người khác không đọc được bảng giá');

-- Điều hành viên ẩn bình luận
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_comment(:cid, 'hidden', 'spam');

-- Kháng nghị
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.appeals (entity_type, entity_id, reason) values ('comment', '%s', 'Tôi muốn kháng nghị nội dung người khác')$$, :cid), 'chính bạn', 'không kháng nghị nội dung người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(exists (select 1 from public.my_appealable() where entity_type = 'comment' and entity_id = :'cid'), 'bình luận bị ẩn có trong danh sách kháng nghị được');
insert into public.appeals (entity_type, entity_id, reason) values ('comment', :'cid', 'Bình luận không phải spam, chỉ chia sẻ kinh nghiệm');
select tests.eq((select from_status from public.appeals), 'hidden', 'ghi trạng thái bị kháng nghị');
select tests.throws(format($$insert into public.appeals (entity_type, entity_id, reason) values ('comment', '%s', 'Gửi kháng nghị lần thứ hai cho cùng nội dung')$$, :cid), 'đang chờ xét', 'một kháng nghị mở mỗi nội dung');
select tests.throws($$insert into public.appeals (entity_type, entity_id, reason) values ('recipe', 'rcp_sugar_scrub', 'Kháng nghị công thức đang xuất bản bình thường')$$, 'chính bạn', 'không kháng nghị công thức không phải của mình');

-- Điều hành viên không xét; quản trị viên xét
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$select public.decide_appeal((select id from public.appeals limit 1), true, 'ok')$$, 'quản trị viên', 'điều hành viên không xét kháng nghị');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws($$select public.decide_appeal((select id from public.appeals limit 1), true, '')$$, 'lý do', 'cần lý do quyết định');
select public.decide_appeal((select id from public.appeals limit 1), true, 'Nội dung hợp lệ');
reset role;
select tests.eq((select status from public.comments where id = :cid), 'visible', 'chấp nhận kháng nghị thì hiện lại bình luận');
select tests.eq((select status from public.appeals), 'overturned', 'kháng nghị được ghi là chấp nhận');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-0000000000c1' and title = 'Kháng nghị của bạn được chấp nhận'), 'người kháng nghị nhận thông báo');

-- Công thức bị trả về → kháng nghị được chấp nhận thì quay lại hàng chờ duyệt
create temp table _st10b as select id, status, author_id from public.recipes where id = 'rcp_body_lotion';
update public.recipes set status = 'rejected', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_body_lotion';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.appeals (entity_type, entity_id, reason) values ('recipe', 'rcp_body_lotion', 'Đã có cảnh báo bảo quản, xin xét lại công thức');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.decide_appeal((select id from public.appeals where entity_type = 'recipe'), true, 'Xét lại');
reset role;
select tests.eq((select status from public.recipes where id = 'rcp_body_lotion'), 'pending_review', 'công thức quay lại hàng chờ duyệt');
update public.recipes r set status = s.status, author_id = s.author_id from _st10b s where s.id = r.id;

-- Dọn dẹp
delete from public.appeals;
delete from public.my_ingredient_prices;
delete from public.notifications;
delete from public.comments where id = :cid;
update public.recipes r set status = s.status from _st10 s where s.id = r.id;
