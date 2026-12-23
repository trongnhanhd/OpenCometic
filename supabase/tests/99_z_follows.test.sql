-- Kiểm thử theo dõi tác giả và bộ sưu tập.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.author_follows;
delete from public.collections;
delete from public.notifications;
create temp table _st12 as select id, status, author_id, visibility from public.recipes where id in ('rcp_sugar_scrub', 'rcp_body_lotion');
update public.recipes set status = 'published', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';
update public.recipes set status = 'draft' where id = 'rcp_body_lotion';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.author_follows (author_id) values ('00000000-0000-0000-0000-0000000000c1');
select tests.eq(public.follower_count('00000000-0000-0000-0000-0000000000c1'), 1, 'đếm người theo dõi');
select tests.throws($$insert into public.author_follows (author_id) values ('00000000-0000-0000-0000-0000000000c2')$$, 'chính mình', 'không tự theo dõi');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.author_follows)::int, 0, 'tác giả không đọc danh sách người theo dõi');

-- Xuất bản → người theo dõi nhận thông báo
reset role;
-- Đăng lần đầu mới báo: bỏ lần đăng do tệp trước tạo
delete from public.moderation_events where entity_id = 'rcp_sugar_scrub' and to_status = 'published';
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id)
values ('recipe', 'rcp_sugar_scrub', 'pending_review', 'published', '00000000-0000-0000-0000-0000000000b1');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-0000000000c2' and kind = 'follow' and link like '/recipes/%'), 'người theo dõi nhận thông báo công thức mới');
delete from public.notifications;
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id)
values ('recipe', 'rcp_sugar_scrub', 'published', 'published', '00000000-0000-0000-0000-0000000000b1');
select tests.ok(not exists (select 1 from public.notifications where kind = 'follow'), 'không báo lại khi công thức đã xuất bản sẵn');

-- Bộ sưu tập
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.collections (title) values ('Dưỡng da mùa đông');
select (select id from public.collections limit 1)::text as col \gset
insert into public.collection_items (collection_id, recipe_id, note) values (:col, 'rcp_sugar_scrub', 'Làm cuối tuần');
select tests.throws(format($$insert into public.collection_items (collection_id, recipe_id) values (%s, 'rcp_body_lotion')$$, :col), 'row-level security', 'không thêm công thức chưa xuất bản');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.collections)::int, 0, 'bộ riêng tư người khác không thấy');
select tests.throws(format($$insert into public.collection_items (collection_id, recipe_id) values (%s, 'rcp_sugar_scrub')$$, :col), 'row-level security', 'không thêm vào bộ của người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
update public.collections set is_public = true where id = :col;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.collection_items where collection_id = :col)::int, 1, 'khách xem bộ công khai');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.author_follows;
delete from public.collections;
delete from public.notifications;
update public.recipes r set status = s.status, author_id = s.author_id, visibility = s.visibility from _st12 s where s.id = r.id;
