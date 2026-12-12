-- Kiểm thử đánh giá công thức chi tiết (tiêu chí, loại da, ẩn / hiện, điểm chỉ tính đánh giá đang hiện) và công thức yêu thích.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select status from public.recipes where id = 'rcp_lip_balm'), 'published', 'công thức son môi đã xuất bản từ kiểm thử trước');
delete from public.ratings where recipe_id = 'rcp_lip_balm';
delete from public.recipe_favorites;

-- Thành viên đánh giá chi tiết
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ratings (recipe_id, stars, ease, feel, stability, used_weeks, skin_type, body)
  values ('rcp_lip_balm', 5, 5, 4, 4, 6, 'dry', 'Môi mềm, sau 6 tuần không đổi mùi.');
select tests.eq((select status from public.ratings where recipe_id = 'rcp_lip_balm'), 'visible', 'đánh giá hiện ngay');
select tests.throws($$insert into public.ratings (recipe_id, stars, ease) values ('rcp_lip_balm', 4, 6)$$, 'check', 'tiêu chí từ 1 đến 5');
select tests.throws($$update public.ratings set status = 'hidden'$$, 'permission denied', 'thành viên không tự ẩn đánh giá');
select tests.throws($$update public.ratings set skin_type = 'alien'$$, 'check', 'loại da ngoài danh sách bị từ chối');
-- Cách ghi cũ (on conflict) vẫn chạy
insert into public.ratings (recipe_id, stars) values ('rcp_lip_balm', 4) on conflict (recipe_id, user_id) do update set stars = excluded.stars;
select tests.eq((select stars from public.ratings where recipe_id = 'rcp_lip_balm')::int, 4, 'cập nhật số sao bằng on conflict');
select tests.eq((select body from public.ratings where recipe_id = 'rcp_lip_balm'), 'Môi mềm, sau 6 tuần không đổi mùi.', 'giữ nguyên nhận xét khi chỉ đổi số sao');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.ratings (recipe_id, stars, ease, skin_type, body) values ('rcp_lip_balm', 2, 3, 'oily', 'Quảng cáo: mua ở shop X');
update public.ratings set stars = 1 where user_id = '00000000-0000-0000-0000-0000000000c1';
select tests.throws($$select public.moderate_rating('rcp_lip_balm', '00000000-0000-0000-0000-0000000000c2', 'hidden')$$, 'Chỉ điều hành viên', 'thành viên không kiểm duyệt được');
reset role;
select tests.eq((select stars from public.ratings where user_id = '00000000-0000-0000-0000-0000000000c1' and recipe_id = 'rcp_lip_balm')::int, 4, 'không sửa được đánh giá của người khác');
select tests.eq((select avg_stars from public.recipe_stats where recipe_id = 'rcp_lip_balm'), 3.00::numeric, 'điểm trung bình hai đánh giá');
select tests.eq((select avg_ease from public.recipe_stats where recipe_id = 'rcp_lip_balm'), 4.00::numeric, 'điểm dễ làm trung bình');
select tests.eq((select review_count from public.recipe_stats where recipe_id = 'rcp_lip_balm')::int, 2, 'đếm đánh giá có nhận xét');

-- Điều hành viên ẩn đánh giá: không còn được tính
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_rating('rcp_lip_balm', '00000000-0000-0000-0000-0000000000c2', 'hidden', 'quảng cáo');
select tests.eq((select avg_stars from public.recipe_stats where recipe_id = 'rcp_lip_balm'), 4.00::numeric, 'đánh giá bị ẩn không được tính');
select tests.eq((select rating_count from public.recipe_stats where recipe_id = 'rcp_lip_balm')::int, 1, 'đếm chỉ đánh giá đang hiện');
select tests.ok(exists (select 1 from public.moderation_events where entity_type = 'rating' and to_status = 'hidden'), 'ghi lịch sử kiểm duyệt');
select tests.throws($$select public.moderate_rating('rcp_lip_balm', '00000000-0000-0000-0000-0000000000c2', 'pending')$$, 'không hợp lệ', 'trạng thái ngoài danh sách bị từ chối');

-- Người viết vẫn thấy đánh giá bị ẩn của mình; người khác và khách thì không
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ratings where recipe_id = 'rcp_lip_balm')::int, 2, 'người viết thấy đánh giá bị ẩn của mình');
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ratings where recipe_id = 'rcp_lip_balm')::int, 1, 'khách không thấy đánh giá bị ẩn');

-- Yêu thích: chỉ của mình, chỉ công thức xem được
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_favorites (recipe_id) values ('rcp_lip_balm');
select tests.throws($$insert into public.recipe_favorites (recipe_id) values ('rcp_lip_balm')$$, 'duplicate', 'không lưu trùng');
select tests.throws($$insert into public.recipe_favorites (recipe_id, user_id) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2')$$, 'permission denied', 'không lưu hộ người khác');
reset role;
insert into public.recipes (id, slug, title_vi, category, product_type, status, author_id)
  values ('rcp_zz_fav_draft', 'zz-fav-draft', 'Nháp của người khác', 'skin_care', 'leave_on', 'draft', '00000000-0000-0000-0000-0000000000c2');
set role authenticated;
select tests.throws($$insert into public.recipe_favorites (recipe_id) values ('rcp_zz_fav_draft')$$, 'row-level security', 'không lưu công thức chưa xuất bản của người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_favorites)::int, 0, 'không thấy yêu thích của người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
delete from public.recipe_favorites where recipe_id = 'rcp_lip_balm';
select tests.eq((select count(*) from public.recipe_favorites)::int, 0, 'bỏ yêu thích');
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.recipe_favorites$$, 'permission denied', 'khách không đọc được danh sách yêu thích');

-- Dọn dẹp
reset role;
delete from public.moderation_events where entity_type = 'rating';
delete from public.ratings where recipe_id = 'rcp_lip_balm';
delete from public.recipes where id = 'rcp_zz_fav_draft';
