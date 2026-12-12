-- Kiểm thử đánh giá độ phù hợp công thức với hồ sơ da (tự động và ghi nhận của người dùng).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c1';
select id as prem from public.recipes where visibility = 'premium' and status = 'published' limit 1 \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.skin_profiles (name, skin_type, concerns) values ('Da khô', 'dry', '{dehydration}') returning id as p_dry \gset
insert into public.skin_profiles (name, skin_type, sensitivity, preferences, allergies)
  values ('Da nhạy cảm', 'sensitive', 'high', '{fragrance_free}', 'dầu dừa; tinh dầu cam') returning id as p_sens \gset
insert into public.skin_profiles (name, skin_type, pregnant_or_nursing) values ('Mang thai', 'oily', true) returning id as p_preg \gset

-- Chấm tự động
select tests.ok((select score from public.profile_recipe_fit('rcp_sugar_scrub', :'p_dry')) >= 65, 'hồ sơ da khô: tẩy da chết đường ở mức phù hợp');
select tests.eq((select matched from public.profile_recipe_fit('rcp_sugar_scrub', :'p_dry')), '{}'::text[], 'không có vấn đề da nào được hỗ trợ khi không khớp đặc tính');
select tests.ok((select conflicts[1] from public.profile_recipe_fit('rcp_sugar_scrub', :'p_sens')) like '%dị ứng bạn đã ghi: Dầu dừa%', 'phát hiện thành phần trùng dị ứng tự ghi');
select tests.ok((select score from public.profile_recipe_fit('rcp_sugar_scrub', :'p_sens')) <= 40, 'có xung đột thì tối đa 40 điểm');
select tests.eq((select count(*) from public.profile_recipe_fit('rcp_lip_balm', :'p_dry'))::int, 0, 'không chấm công thức môi');
-- Gợi ý bỏ công thức có xung đột
select tests.eq((select count(*) from public.suggest_recipes_for_profile(:'p_sens', 50) where recipe_id = 'rcp_sugar_scrub')::int, 0, 'gợi ý bỏ công thức có xung đột');
select tests.ok((select count(*) from public.suggest_recipes_for_profile(:'p_dry', 50) where recipe_id = 'rcp_sugar_scrub') = 1, 'gợi ý giữ công thức không xung đột');

-- Retinoid khi mang thai (công thức nháp của chính c1)
select public.save_recipe('{"title_vi":"Serum retinol thử","category":"face_care","product_type":"leave_on","steps":["Cân","Trộn"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_squalane","percentage":"99.7"},{"ingredient_id":"ing_retinol","percentage":"0.3"}]}]}'::jsonb) ->> 'id' as ret \gset
select tests.ok((select conflicts::text from public.profile_recipe_fit(:'ret', :'p_preg')) like '%retinoid%', 'cảnh báo retinoid khi mang thai');

-- Không dùng hồ sơ của người khác
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.profile_recipe_fit('rcp_sugar_scrub', :'p_dry'))::int, 0, 'không chấm theo hồ sơ của người khác');
select tests.throws(format($$select public.set_recipe_skin_feedback('rcp_sugar_scrub', %L, 1::smallint)$$, :'p_dry'), 'Không tìm thấy hồ sơ', 'không ghi nhận bằng hồ sơ của người khác');

-- Ghi nhận của người dùng
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.set_recipe_skin_feedback('rcp_sugar_scrub', :'p_dry', 1::smallint, 'Da mềm hơn');
select public.set_recipe_skin_feedback('rcp_sugar_scrub', :'p_sens', -1::smallint, null);
select tests.eq((select count(*) from public.recipe_skin_feedback)::int, 2, 'lưu ghi nhận cho từng hồ sơ');
select public.set_recipe_skin_feedback('rcp_sugar_scrub', :'p_dry', 0::smallint, null);
select tests.eq((select verdict::int from public.recipe_skin_feedback where profile_id = :'p_dry'), 0, 'đổi ghi nhận');
select tests.throws($$select public.set_recipe_skin_feedback('rcp_sugar_scrub', gen_random_uuid(), 1::smallint)$$, 'Không tìm thấy hồ sơ', 'hồ sơ không tồn tại');
select tests.throws(format($$select public.set_recipe_skin_feedback(%L, %L, 1::smallint)$$, :'ret', :'p_dry'), 'đã xuất bản', 'không ghi nhận công thức chưa xuất bản');
select tests.throws(format($$select public.set_recipe_skin_feedback('rcp_sugar_scrub', %L, 2::smallint)$$, :'p_dry'), 'không hợp lệ', 'mức đánh giá ngoài -1..1 bị từ chối');
select tests.throws($$insert into public.recipe_skin_feedback (recipe_id, profile_id, skin_type, sensitivity, verdict) values ('rcp_sugar_scrub', gen_random_uuid(), 'dry', 'low', 1)$$,
  'permission', 'không chèn trực tiếp');

-- Người khác chỉ thấy tổng hợp, không thấy ghi chú
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_skin_feedback)::int, 0, 'không đọc ghi nhận của người khác');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select good || '/' || neutral || '/' || bad from public.recipe_skin_feedback_summary('rcp_sugar_scrub') where skin_type = 'dry'), '0/1/0', 'tổng hợp ẩn danh theo loại da');
select tests.eq((select bad from public.recipe_skin_feedback_summary('rcp_sugar_scrub') where skin_type = 'sensitive'), 1, 'đếm không hợp');
select tests.throws($$select * from public.profile_recipe_fit('rcp_sugar_scrub', gen_random_uuid())$$, 'permission', 'khách không gọi hàm chấm theo hồ sơ');

-- Xoá hồ sơ thì xoá ghi nhận
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.set_recipe_skin_feedback('rcp_sugar_scrub', :'p_sens', null);
select tests.eq((select count(*) from public.recipe_skin_feedback)::int, 1, 'xoá ghi nhận');
delete from public.skin_profiles;
select tests.eq((select count(*) from public.recipe_skin_feedback)::int, 0, 'xoá hồ sơ thì xoá ghi nhận');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c1';
