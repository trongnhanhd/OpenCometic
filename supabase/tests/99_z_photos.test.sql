-- Kiểm thử ảnh công thức: chờ duyệt, quyền xem, gắn mẻ, duyệt / ẩn, báo cáo, thông báo.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_photos;
delete from public.notifications;
create temp table _st5 as select id, status from public.recipes where id in ('rcp_sugar_scrub', 'rcp_body_lotion');
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
update public.recipes set status = 'draft' where id = 'rcp_body_lotion';
insert into public.recipe_makes (recipe_id, user_id) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_photos (recipe_id, path, caption)
  values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c1/11111111-1111-1111-1111-111111111111.jpg', 'Mẻ đầu tiên');
select tests.eq((select status from public.recipe_photos), 'pending', 'ảnh mới chờ duyệt');
select tests.throws($$insert into public.recipe_photos (recipe_id, path) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2/22222222-2222-2222-2222-222222222222.jpg')$$, 'thư mục của bạn', 'không đăng ảnh vào thư mục người khác');
select tests.throws($$insert into public.recipe_photos (recipe_id, path) values ('rcp_sugar_scrub', '../etc/passwd')$$, 'không hợp lệ', 'đường dẫn ảnh phải đúng dạng');
select tests.throws($$insert into public.recipe_photos (recipe_id, path) values ('rcp_body_lotion', '00000000-0000-0000-0000-0000000000c1/33333333-3333-3333-3333-333333333333.png')$$, 'row-level security', 'không đăng ảnh cho công thức chưa xuất bản');
select tests.throws($$insert into public.recipe_photos (recipe_id, make_id, path) values ('rcp_sugar_scrub', (select id from public.recipe_makes where user_id = '00000000-0000-0000-0000-0000000000c2' limit 1), '00000000-0000-0000-0000-0000000000c1/44444444-4444-4444-4444-444444444444.png')$$, 'mẻ làm thử của chính bạn', 'không gắn ảnh vào mẻ của người khác');
select tests.throws($$insert into public.recipe_photos (recipe_id, path, status) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c1/55555555-5555-5555-5555-555555555555.webp', 'visible')$$, 'permission denied', 'không tự duyệt ảnh');

-- Người khác và khách chưa thấy ảnh chờ duyệt
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_photos)::int, 0, 'người khác không thấy ảnh chờ duyệt');
select tests.throws($$select public.moderate_photo((select id from public.recipe_photos limit 1), 'visible')$$, 'Chỉ điều hành viên', 'thành viên không duyệt ảnh');
reset role;
select (select id from public.recipe_photos)::text as pid \gset
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.recipe_photos)::int, 0, 'khách không thấy ảnh chờ duyệt');

-- Điều hành viên duyệt → hiện công khai, người đăng nhận thông báo
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_photo(:pid, 'visible');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.recipe_photos)::int, 1, 'khách thấy ảnh đã duyệt');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(exists (select 1 from public.notifications where link like '/recipes/%#anh' and title like 'Ảnh bạn đăng đã được hiện'), 'người đăng nhận thông báo duyệt ảnh');

-- Báo cáo ảnh → ẩn
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.content_reports (entity_type, entity_id, reason) values ('photo', :'pid', 'offensive');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.resolve_report((select id from public.content_reports where entity_type = 'photo'), 'resolved', true, 'ảnh không phù hợp');
reset role;
select tests.eq((select status from public.recipe_photos where id = :pid), 'hidden', 'ẩn ảnh qua báo cáo');

-- Dọn dẹp
delete from public.content_reports;
delete from public.notifications;
delete from public.moderation_events where entity_type in ('photo', 'report');
delete from public.recipe_photos;
delete from public.recipe_makes where recipe_id = 'rcp_sugar_scrub';
update public.recipes r set status = s.status from _st5 s where s.id = r.id;
