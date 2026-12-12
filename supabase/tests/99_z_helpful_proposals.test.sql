-- Kiểm thử nhận xét hữu ích, thống kê nguyên liệu dùng nhiều và đề xuất nguyên liệu mới.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.review_votes;
delete from public.ingredient_proposals;
delete from public.notifications;
create temp table _st3 as select id, status from public.recipes where id = 'rcp_sugar_scrub';
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
delete from public.ratings where recipe_id = 'rcp_sugar_scrub';
insert into public.ratings (recipe_id, user_id, stars, body) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c2', 4, 'Dễ làm, da mịn.');
insert into public.ratings (recipe_id, user_id, stars) values ('rcp_sugar_scrub', '00000000-0000-0000-0000-0000000000c1', 5);

-- ---------------------------------------------------------------- hữu ích
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.review_votes (entity_type, entity_id) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2');
select tests.eq((select votes from public.helpful_counts('rating', array['rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2'])), 1, 'đếm bình chọn hữu ích');
select tests.throws($$insert into public.review_votes (entity_type, entity_id) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2')$$, 'duplicate key', 'mỗi người một bình chọn');
select tests.throws($$insert into public.review_votes (entity_type, entity_id) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c1')$$, 'Không tìm thấy nhận xét', 'không bình chọn đánh giá không có nhận xét');
select tests.throws($$insert into public.review_votes (entity_type, entity_id) values ('ingredient_review', '999999')$$, 'Không tìm thấy nhận xét', 'không bình chọn nhận xét không tồn tại');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$insert into public.review_votes (entity_type, entity_id) values ('rating', 'rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2')$$, 'Không tự bình chọn', 'không tự bình chọn nhận xét của mình');
select tests.eq((select count(*) from public.review_votes)::int, 0, 'không thấy bình chọn của người khác');
delete from public.review_votes;
reset role;
select tests.eq((select count(*) from public.review_votes)::int, 1, 'không xoá được bình chọn của người khác');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select votes from public.helpful_counts('rating', array['rcp_sugar_scrub:00000000-0000-0000-0000-0000000000c2'])), 1, 'khách xem được số bình chọn');
select tests.throws($$insert into public.review_votes (entity_type, entity_id) values ('rating', 'x:y')$$, 'permission denied', 'khách không bình chọn được');
select tests.ok((select recipe_count from public.ingredient_usage where ingredient_id = (select ingredient_id from public.recipe_items where recipe_id = 'rcp_sugar_scrub' limit 1)) >= 1, 'thống kê nguyên liệu dùng trong công thức đã xuất bản');

-- ---------------------------------------------------------------- đề xuất nguyên liệu
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_proposals (name_vi, inci_name, functions, phase_hint, typical_use_min, typical_use_max, source_url)
  values ('Chiết xuất thử nghiệm', 'Zz Testium Extract', array['active'], 'water', 0.5, 5, 'https://example.org/centella');
select tests.eq((select status from public.ingredient_proposals), 'pending', 'đề xuất mới chờ duyệt');
select tests.throws($$insert into public.ingredient_proposals (name_vi, inci_name) values ('Glycerin', 'GLYCERIN')$$, 'đã có trong thư viện', 'không đề xuất nguyên liệu đã có');
select tests.throws($$insert into public.ingredient_proposals (name_vi, inci_name) values ('Rau má', 'zz testium extract')$$, 'đang chờ duyệt', 'không đề xuất trùng khi đang chờ');
select tests.throws($$insert into public.ingredient_proposals (name_vi, inci_name, status) values ('X', 'Xx Yy', 'approved')$$, 'permission denied', 'không tự duyệt đề xuất');
select tests.throws($$select public.review_ingredient_proposal((select id from public.ingredient_proposals), true, 'ing_centella')$$, 'Chỉ điều hành viên', 'thành viên không duyệt được');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ingredient_proposals)::int, 0, 'không thấy đề xuất của người khác');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$select public.review_ingredient_proposal((select id from public.ingredient_proposals), true, 'Centella')$$, 'dạng ing_', 'mã nguyên liệu phải đúng dạng');
select tests.throws($$select public.review_ingredient_proposal((select id from public.ingredient_proposals), true, 'ing_glycerin')$$, 'đã tồn tại', 'không ghi đè nguyên liệu có sẵn');
select tests.throws($$select public.review_ingredient_proposal((select id from public.ingredient_proposals), false, null, ' ')$$, 'lý do từ chối', 'từ chối phải có lý do');
select tests.eq(public.review_ingredient_proposal((select id from public.ingredient_proposals), true, 'ing_zz_centella', 'đã kiểm tra CosIng'), 'ing_zz_centella', 'duyệt tạo nguyên liệu mới');
select tests.eq((select status from public.ingredients where id = 'ing_zz_centella'), 'approved', 'nguyên liệu mới ở trạng thái đã duyệt');
select tests.eq((select typical_use_max from public.ingredients where id = 'ing_zz_centella'), 5::numeric, 'chép liều dùng từ đề xuất');
select tests.throws($$select public.review_ingredient_proposal((select id from public.ingredient_proposals), false, null, 'lại')$$, 'đã được xử lý', 'không xử lý lại đề xuất đã duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(exists (select 1 from public.notifications where link = '/ingredients/ing_zz_centella'), 'người đề xuất nhận thông báo kèm liên kết');
select tests.eq((select ingredient_id from public.ingredient_proposals), 'ing_zz_centella', 'đề xuất ghi mã nguyên liệu đã tạo');

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.review_votes;
delete from public.ingredient_proposals;
delete from public.notifications;
delete from public.moderation_events where entity_type = 'ingredient_proposal';
delete from public.ingredients where id = 'ing_zz_centella';
delete from public.ratings where recipe_id = 'rcp_sugar_scrub';
update public.recipes r set status = s.status from _st3 s where s.id = r.id;
