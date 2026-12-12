-- Kiểm thử chuyên gia thẩm định và số liệu minh bạch kiểm duyệt.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_endorsements;
delete from public.notifications;
update public.profiles set expert_title = null;
create temp table _st9 as select id, status, author_id from public.recipes where id in ('rcp_sugar_scrub', 'rcp_body_lotion');
update public.recipes set status = 'published', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';
update public.recipes set status = 'draft' where id = 'rcp_body_lotion';
grant select on _st9 to authenticated;

set role authenticated;
-- Thành viên không tự phong chuyên gia
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$update public.profiles set expert_title = 'Dược sĩ' where id = auth.uid()$$, 'quản trị viên', 'thành viên không tự cấp danh hiệu');
select tests.throws($$select public.set_expert(auth.uid(), 'Dược sĩ')$$, 'quản trị viên', 'thành viên không gọi set_expert');
select tests.throws($$insert into public.recipe_endorsements (recipe_id, note) values ('rcp_sugar_scrub', 'Công thức hợp lý, chất bảo quản đủ phổ')$$, 'Chỉ chuyên gia', 'chưa là chuyên gia thì không thẩm định');

-- Quản trị viên cấp danh hiệu
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.set_expert('00000000-0000-0000-0000-0000000000c2', 'Dược sĩ');
select public.set_expert('00000000-0000-0000-0000-0000000000c1', 'Kỹ sư hoá');
select tests.eq((select expert_title from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'), 'Dược sĩ', 'quản trị viên cấp danh hiệu');

-- Chuyên gia thẩm định
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.recipe_endorsements (recipe_id, note) values ('rcp_sugar_scrub', 'Công thức hợp lý, chất bảo quản đủ phổ');
select tests.eq((select version from public.recipe_endorsements), (select version from public.recipes where id = 'rcp_sugar_scrub'), 'ghi phiên bản công thức lúc thẩm định');
select tests.throws($$insert into public.recipe_endorsements (recipe_id, note) values ('rcp_sugar_scrub', 'Thẩm định lần hai cho cùng công thức')$$, 'unique', 'mỗi chuyên gia thẩm định một lần');
select tests.throws($$insert into public.recipe_endorsements (recipe_id, note) values ('rcp_sugar_scrub', 'ngắn')$$, 'check', 'nhận xét tối thiểu 20 ký tự');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.recipe_endorsements (recipe_id, note) values ('rcp_sugar_scrub', 'Tự thẩm định công thức của chính mình')$$, 'Không tự thẩm định', 'không tự thẩm định');
select tests.throws($$insert into public.recipe_endorsements (recipe_id, note) values ('rcp_body_lotion', 'Thẩm định công thức chưa xuất bản')$$, 'đã xuất bản', 'chỉ thẩm định công thức đã xuất bản');
select tests.ok(exists (select 1 from public.notifications where link like '/recipes/%#tham-dinh' and title like '%Dược sĩ%'), 'tác giả nhận thông báo thẩm định');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.recipe_endorsements)::int, 1, 'khách thấy thẩm định');
select tests.ok((select count(*) from public.moderation_queue_sizes()) = 6, 'khách đọc được kích thước hàng đợi');
select tests.ok(not exists (select 1 from public.moderation_stats(30) where entity_type = 'profile'), 'số liệu không gồm sự kiện hồ sơ');

-- Thu hồi danh hiệu
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.set_expert('00000000-0000-0000-0000-0000000000c1', '');
select tests.eq((select expert_title from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), null, 'thu hồi danh hiệu');

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_endorsements;
delete from public.notifications;
update public.profiles set expert_title = null;
update public.recipes r set status = s.status, author_id = s.author_id from _st9 s where s.id = r.id;
