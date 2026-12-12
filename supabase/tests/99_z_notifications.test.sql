-- Kiểm thử thông báo trong trang và hồ sơ công khai.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.notifications;
create temp table _st2 as select id, status, author_id from public.recipes where id = 'rcp_sugar_scrub';
update public.recipes set status = 'published', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';

-- Bình luận của người khác → tác giả công thức nhận thông báo; tự bình luận thì không
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.comments (recipe_id, body) values ('rcp_sugar_scrub', 'Mình làm thử thấy rất mịn.');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.comments (recipe_id, body) values ('rcp_sugar_scrub', 'Cảm ơn bạn!');
select tests.eq((select count(*) from public.notifications)::int, 1, 'tác giả thấy 1 thông báo bình luận, không tự thông báo cho mình');
select tests.eq((select kind from public.notifications), 'comment', 'loại thông báo bình luận');
select tests.ok((select link from public.notifications) like '/recipes/%#cong-dong', 'thông báo có liên kết tới bình luận');
select tests.throws($$insert into public.notifications (user_id, kind, title) values (auth.uid(), 'comment', 'giả')$$, 'permission denied', 'không tự tạo thông báo');
select tests.throws($$select public.notify(auth.uid(), 'comment', 'giả', null, null)$$, 'permission denied', 'không gọi trực tiếp hàm notify');

-- Người khác không thấy thông báo của c1
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.notifications)::int, 0, 'không thấy thông báo của người khác');
select tests.eq(public.mark_notifications_read(), 0, 'không đánh dấu được thông báo của người khác');

-- Điều hành viên ẩn bình luận của c2 → c2 nhận thông báo kèm lý do
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_comment((select id from public.comments where body like 'Mình làm thử%'), 'hidden', 'trùng lặp');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select title from public.notifications), 'Bình luận của bạn đã bị ẩn', 'thông báo kiểm duyệt cho người viết');
select tests.eq((select body from public.notifications), 'trùng lặp', 'kèm ghi chú của người duyệt');

-- Kiểm duyệt công thức → tác giả
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
values ('recipe', 'rcp_sugar_scrub', 'pending_review', 'published', '00000000-0000-0000-0000-0000000000b1', null);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(exists (select 1 from public.notifications where kind = 'moderation' and title like '%đã được xuất bản'), 'tác giả nhận thông báo công thức được xuất bản');
select tests.eq((select count(*) from public.notifications where read_at is null)::int, 2, 'hai thông báo chưa đọc');
select tests.eq(public.mark_notifications_read(array[(select min(id) from public.notifications)]), 1, 'đánh dấu đã đọc một thông báo');
select tests.eq(public.mark_notifications_read(), 1, 'đánh dấu đã đọc tất cả');
select tests.throws($$update public.notifications set title = 'sửa'$$, 'permission denied', 'không sửa nội dung thông báo');
delete from public.notifications where kind = 'comment';
select tests.eq((select count(*) from public.notifications)::int, 1, 'xoá được thông báo của mình');

-- Hồ sơ công khai: tự sửa giới thiệu; khách đọc được
update public.profiles set bio = 'Thích làm son dưỡng.' where id = auth.uid();
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select bio from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'Thích làm son dưỡng.', 'khách đọc được giới thiệu');
select tests.throws($$select premium_until from public.profiles$$, 'permission denied', 'khách vẫn không đọc được hạn premium');
select tests.throws($$select * from public.notifications$$, 'permission denied', 'khách không đọc thông báo');

-- Dọn dẹp
reset role;
delete from public.notifications;
delete from public.comments where recipe_id = 'rcp_sugar_scrub';
delete from public.moderation_events where entity_type in ('recipe', 'comment') and entity_id in ('rcp_sugar_scrub') ;
update public.profiles set bio = null where id = '00000000-0000-0000-0000-0000000000c1';
update public.recipes r set status = s.status, author_id = s.author_id from _st2 s where s.id = r.id;
