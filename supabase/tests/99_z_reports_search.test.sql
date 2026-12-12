-- Kiểm thử tìm kiếm không dấu và báo cáo vi phạm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.content_reports;
create temp table _st as select id, status from public.recipes where id in ('rcp_sugar_scrub', 'rcp_body_lotion');
grant select on _st to authenticated;
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
update public.recipes set status = 'draft' where id = 'rcp_body_lotion';

-- ---------------------------------------------------------------- tìm kiếm không dấu
select tests.eq(public.vn_fold('Dưỡng Ẩm ĐẶC BIỆT ơ ư'), 'duong am dac biet o u', 'vn_fold bỏ dấu, đ → d, chữ thường');
select tests.ok((select search_plain from public.recipes where id = 'rcp_sugar_scrub') = public.vn_fold((select search_text from public.recipes where id = 'rcp_sugar_scrub')), 'search_plain của công thức tự sinh');
select tests.ok(exists (select 1 from public.recipes where id = 'rcp_sugar_scrub' and search_plain like '%duong%'), 'tìm "duong" ra công thức tẩy da chết đường');
select tests.ok(exists (select 1 from public.ingredients where id = 'ing_glycerin' and search_plain like '%glycerin%'), 'search_plain của nguyên liệu tự sinh');

-- ---------------------------------------------------------------- báo cáo vi phạm
reset role;
insert into public.comments (recipe_id, user_id, body) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2', 'Mua hàng giá rẻ tại spam.example');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select (select id from public.comments where body like 'Mua hàng%')::text as cid \gset
insert into public.content_reports (entity_type, entity_id, reason, note) values ('comment', :'cid', 'spam', 'Quảng cáo');
select tests.eq((select status from public.content_reports)::text, 'open', 'báo cáo mới ở trạng thái mở');
select tests.eq((select reporter_id from public.content_reports)::text, '00000000-0000-0000-0000-0000000000c1', 'ghi người báo cáo');
select tests.throws(format($$insert into public.content_reports (entity_type, entity_id, reason) values ('comment', %L, 'offensive')$$, :'cid'), 'duplicate key', 'mỗi người một báo cáo đang mở cho mỗi nội dung');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('recipe', 'rcp_body_lotion', 'unsafe')$$, 'Không tìm thấy nội dung', 'không báo cáo nội dung mình không xem được');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('comment', '999999', 'spam')$$, 'Không tìm thấy nội dung', 'không báo cáo nội dung không tồn tại');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('comment', 'abc', 'spam')$$, 'Không tìm thấy nội dung', 'mã nội dung không hợp lệ');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason, status) values ('recipe', 'rcp_sugar_scrub', 'spam', 'resolved')$$, 'permission denied', 'không tự đặt trạng thái báo cáo');
select tests.throws($$select public.resolve_report((select id from public.content_reports limit 1), 'resolved')$$, 'Chỉ điều hành viên', 'thành viên không xử lý được báo cáo');
insert into public.content_reports (entity_type, entity_id, reason) values ('recipe', 'rcp_sugar_scrub', 'unsafe');

-- Người khác cũng báo cáo bình luận đó; không thấy báo cáo của người khác
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c3', 'mem3@test') on conflict do nothing;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', false);
insert into public.content_reports (entity_type, entity_id, reason) values ('comment', :'cid', 'offensive');
select tests.eq((select count(*) from public.content_reports)::int, 1, 'chỉ thấy báo cáo của mình');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('recipe', 'rcp_sugar_scrub', 'spam')$$, 'permission denied', 'khách không báo cáo được');

-- Điều hành viên: thấy hàng đợi, xác nhận vi phạm và ẩn bình luận → đóng mọi báo cáo của bình luận đó
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.content_reports where status = 'open')::int, 3, 'điều hành viên thấy cả hàng đợi');
select tests.eq(public.resolve_report((select min(id) from public.content_reports where entity_type = 'comment'), 'resolved', true, 'quảng cáo'), 2, 'đóng cả hai báo cáo của cùng bình luận');
select tests.eq((select status from public.comments where id = :'cid'::bigint), 'hidden', 'bình luận bị ẩn');
select tests.ok(exists (select 1 from public.moderation_events where entity_type = 'report'), 'ghi lịch sử xử lý báo cáo');
select tests.throws($$select public.resolve_report((select id from public.content_reports where entity_type = 'recipe'), 'resolved', true)$$, 'trang kiểm duyệt công thức', 'không ẩn công thức qua báo cáo');
select tests.throws($$select public.resolve_report((select id from public.content_reports where entity_type = 'recipe'), 'dismissed', true)$$, 'xác nhận vi phạm', 'bỏ qua thì không ẩn');
select tests.eq(public.resolve_report((select id from public.content_reports where entity_type = 'recipe'), 'dismissed', false, 'không vi phạm'), 1, 'bỏ qua báo cáo công thức');
select tests.eq((select count(*) from public.content_reports where status = 'open')::int, 0, 'hàng đợi trống');

-- Sau khi đóng, người dùng báo cáo lại được nếu nội dung tái phạm
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.content_reports (entity_type, entity_id, reason) values ('recipe', 'rcp_sugar_scrub', 'misinformation');
select tests.eq((select count(*) from public.content_reports where status = 'open')::int, 1, 'báo cáo lại sau khi báo cáo cũ đã đóng');

-- Đánh giá công thức có nhận xét: báo cáo theo khoá ghép, ẩn qua moderate_rating
reset role;
delete from public.ratings where recipe_id = 'rcp_sugar_scrub';
insert into public.ratings (recipe_id, user_id, stars, body) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2', 5, 'Quảng cáo: mua tại spam.example');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.content_reports (entity_type, entity_id, reason) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2', 'spam');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c1', 'spam')$$, 'Không tìm thấy nội dung', 'không báo cáo đánh giá không tồn tại');
select tests.throws($$insert into public.content_reports (entity_type, entity_id, reason) values ('rating', 'rcp_sugar_scrub', 'spam')$$, 'Không tìm thấy nội dung', 'mã đánh giá phải có người đánh giá');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.resolve_report((select id from public.content_reports where entity_type = 'rating'), 'resolved', true, 'quảng cáo');
reset role;
select tests.eq((select status from public.ratings where recipe_id = 'rcp_sugar_scrub' and user_id = '00000000-0000-0000-0000-0000000000c2'), 'hidden', 'ẩn đánh giá công thức qua báo cáo');
delete from public.ratings where recipe_id = 'rcp_sugar_scrub';

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.content_reports;
delete from public.comments where id = :'cid'::bigint;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c3';
update public.recipes r set status = s.status from _st s where s.id = r.id;
