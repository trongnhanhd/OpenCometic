-- Kiểm thử đánh giá nguyên liệu (sao, tiêu chí, ẩn / hiện, RLS, điểm trung bình) và ghi chú duyệt cho tác giả công thức.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.ingredient_reviews;
insert into public.ingredients (id, name_vi, inci_name, status) values ('ing_zz_pending', 'Nguyên liệu chờ duyệt', 'Zz Pending', 'pending_review')
  on conflict (id) do nothing;

-- Thành viên đánh giá nguyên liệu đã duyệt: hiện ngay; mỗi người một đánh giá
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_reviews (ingredient_id, stars, quality, ease, scent, where_to_buy, body)
  values ('ing_niacinamide', 5, 5, 4, null, 'Cửa hàng nguyên liệu online', 'Tan tốt trong nước, không mùi.');
select tests.eq((select status from public.ingredient_reviews where ingredient_id = 'ing_niacinamide'), 'visible', 'đánh giá của thành viên hiện ngay');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_niacinamide', 4)$$, 'ingredient_reviews_one_per_user', 'mỗi người một đánh giá cho mỗi nguyên liệu');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_glycerin', 6)$$, 'check', 'sao từ 1 đến 5');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars, quality) values ('ing_glycerin', 4, 0)$$, 'check', 'tiêu chí từ 1 đến 5');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_zz_pending', 4)$$, 'row-level security', 'không đánh giá nguyên liệu chưa duyệt');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars, status) values ('ing_glycerin', 4, 'hidden')$$, 'permission denied', 'không tự đặt trạng thái khi đăng');
select tests.throws($$update public.ingredient_reviews set status = 'hidden'$$, 'permission denied', 'thành viên không tự ẩn qua cột trạng thái');
update public.ingredient_reviews set stars = 4, body = 'Sửa lại: hơi châm chích ở 10%.' where ingredient_id = 'ing_niacinamide';
select tests.eq((select stars from public.ingredient_reviews where ingredient_id = 'ing_niacinamide')::int, 4, 'người viết sửa được đánh giá của mình');

-- Thành viên khác: không sửa được đánh giá của người khác, không kiểm duyệt được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.ingredient_reviews (ingredient_id, stars, scent) values ('ing_niacinamide', 2, 3);
update public.ingredient_reviews set stars = 1 where user_id = '00000000-0000-0000-0000-0000000000c1';
select tests.throws($$select public.moderate_ingredient_review((select id from public.ingredient_reviews limit 1), 'hidden')$$, 'Chỉ điều hành viên', 'thành viên không kiểm duyệt được');
reset role;
select tests.eq((select stars from public.ingredient_reviews where user_id = '00000000-0000-0000-0000-0000000000c1')::int, 4, 'không sửa được đánh giá của người khác');
select tests.eq((select avg_stars from public.ingredient_review_stats where ingredient_id = 'ing_niacinamide'), 3.00::numeric, 'điểm trung bình hai đánh giá');
select tests.eq((select review_count from public.ingredient_review_stats where ingredient_id = 'ing_niacinamide'), 2, 'đếm đánh giá');

-- Khách đọc được đánh giá đang hiện, không ghi được
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ingredient_reviews)::int, 2, 'khách đọc được đánh giá đang hiện');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_glycerin', 5)$$, 'permission denied', 'khách không đánh giá được');

-- Điều hành viên ẩn đánh giá: không còn được tính, ghi lịch sử kiểm duyệt
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_ingredient_review((select id from public.ingredient_reviews where user_id = '00000000-0000-0000-0000-0000000000c2'), 'hidden', 'nội dung quảng cáo');
select tests.eq((select avg_stars from public.ingredient_review_stats where ingredient_id = 'ing_niacinamide'), 4.00::numeric, 'đánh giá bị ẩn không được tính');
select tests.eq((select count(*) from public.moderation_events where entity_type = 'ingredient_review')::int, 1, 'ghi lịch sử kiểm duyệt');
select tests.throws($$select public.moderate_ingredient_review(1, 'pending')$$, 'không hợp lệ', 'trạng thái ngoài danh sách bị từ chối');

-- Người viết vẫn thấy đánh giá bị ẩn của mình; người khác thì không
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ingredient_reviews)::int, 2, 'người viết thấy đánh giá bị ẩn của mình');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ingredient_reviews)::int, 1, 'người khác không thấy đánh giá bị ẩn');

-- Ghi chú duyệt công thức: tác giả và điều hành viên đọc được, người khác không
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.recipes (id, slug, title_vi, category, product_type, status, author_id)
  values ('rcp_zz_notes', 'zz-notes', 'Thử ghi chú duyệt', 'skin_care', 'leave_on', 'rejected', '00000000-0000-0000-0000-0000000000c1');
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', 'rcp_zz_notes', 'pending_review', 'rejected', '00000000-0000-0000-0000-0000000000b1', 'Thiếu chất bảo quản phổ rộng');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select note from public.recipe_review_notes('rcp_zz_notes') limit 1), 'Thiếu chất bảo quản phổ rộng', 'tác giả đọc được ghi chú duyệt');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_review_notes('rcp_zz_notes'))::int, 0, 'người khác không đọc được ghi chú duyệt');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_review_notes('rcp_zz_notes'))::int, 1, 'điều hành viên đọc được ghi chú duyệt');
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.recipe_review_notes('rcp_zz_notes')$$, 'permission denied', 'khách không gọi được hàm ghi chú duyệt');

-- Dọn dẹp
reset role;
delete from public.moderation_events where entity_type = 'ingredient_review' or entity_id = 'rcp_zz_notes';
delete from public.recipes where id = 'rcp_zz_notes';
delete from public.ingredient_reviews;
delete from public.ingredients where id = 'ing_zz_pending';
