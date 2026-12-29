-- Kiểm thử quy tắc kiểm duyệt, RLS và soạn công thức.
-- Chạy bằng scripts/test-db.sh (cần CSDL trống). Mọi assert thất bại sẽ dừng với "FAIL: ...".
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

-- Các bộ kiểm thử khác không xét quy tắc cộng đồng: người dùng thử coi như đã đồng ý. Phần này kiểm riêng ở 99_zz_zz_community_rules.
alter table public.profiles alter column rules_agreed_at set default now();
-- Người dùng thử
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test', '{"display_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'mod@test',   '{"display_name":"Mod"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'mem@test',   '{"display_name":"Member"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'mem2@test',  '{}');
update public.profiles set role = 'admin'     where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000000b1';

select tests.eq((select count(*) from public.profiles)::int, 4, 'trigger tạo hồ sơ cho mỗi tài khoản');
select tests.eq((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Admin', 'lấy tên hiển thị từ metadata');

-- ---------------------------------------------------------------- dữ liệu mẫu
select tests.eq((select count(*) from public.recipes)::int, 37, 'seed: 37 công thức');
select tests.eq((select count(*) from public.ingredients)::int, 4391, 'seed: 4391 nguyên liệu');
select tests.eq((select count(*) from public.safety_warnings where status = 'pending_review')::int, 68, 'seed: 68 cảnh báo mẫu chờ duyệt');
select tests.eq((select count(*) from public.recipes where status = 'published')::int, 0, 'seed không xuất bản công thức nào');
select tests.eq((select count(*) from public.recipes r, public.validate_recipe(r.id) v where v.level = 'error')::int, 0, 'mọi công thức mẫu đạt validate_recipe');
select tests.eq((select count(*) from public.recipe_legal_states(array(select id from public.recipes)) where state <> 'pass')::int, 0, 'mọi công thức mẫu đạt pháp lý VN, ASEAN, EU');
-- Khu vực pháp lý bắt buộc trước khi gửi duyệt. Các bộ kiểm thử không xét pháp lý lấy sẵn Việt Nam; cổng pháp lý kiểm riêng ở 99_zz_zz_legal_gate.
alter table public.recipes alter column target_regions set default '{VN}';
select tests.eq(public.recipe_publish_blockers('rcp_lip_balm'), array['wrn_i_almond'], 'blocker son môi qua nguyên liệu hạnh nhân');
select tests.eq(public.recipe_publish_blockers('rcp_body_lotion'), array['wrn_r_lotion_preserve'], 'blocker lotion qua cảnh báo bảo quản');
select tests.eq(public.recipe_publish_blockers('rcp_sugar_scrub'), '{}'::text[], 'tẩy da chết đường không có blocker');

-- Trường tự sinh tính lại phải khớp build_seed.py
create temp table snap as
  select id, inci_label, allergen_flags, is_vegan, requires_heating, preservative_system, requires_allergen_labelling, search_text,
         (select array_agg(tag_id order by tag_id) from public.recipe_tags t where t.recipe_id = r.id) as tags
  from public.recipes r;
select public.refresh_recipe_derived(id) from public.recipes;
select tests.eq((select count(*) from snap s join public.recipes r using (id)
                 where s.inci_label = r.inci_label and s.allergen_flags = r.allergen_flags and s.is_vegan = r.is_vegan
                   and s.requires_heating = r.requires_heating and s.preservative_system = r.preservative_system
                   and s.requires_allergen_labelling = r.requires_allergen_labelling and s.search_text = r.search_text
                   and s.tags = (select array_agg(tag_id order by tag_id) from public.recipe_tags t where t.recipe_id = r.id))::int,
                37, 'refresh_recipe_derived khớp build_seed.py trên 37 công thức');

select tests.eq(public.unique_recipe_slug('Xịt khoáng hoa hồng Đà Lạt'), 'xit-khoang-hoa-hong-da-lat', 'slug tiếng Việt không dấu');
select tests.eq(public.unique_recipe_slug('Son dưỡng môi sáp ong'), 'son-duong-moi-sap-ong-2', 'slug trùng được thêm hậu tố');

-- ---------------------------------------------------------------- khách
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.recipes)::int, 0, 'khách không thấy công thức chưa xuất bản');
select tests.eq((select count(*) from public.safety_warnings where status = 'pending_review')::int, 19, 'khách thấy 19 cảnh báo nguy hiểm đang chờ (kèm nhãn)');
select tests.eq((select count(*) from public.safety_warnings where status = 'approved' and id like 'wrn_i_%' and target_id in ('ing_methylparaben', 'ing_ylang_ylang_oil'))::int, 2, 'khách thấy cảnh báo pháp lý đã duyệt của nguyên liệu mới');
select tests.eq((select count(*) from public.ingredients)::int, 4391, 'khách đọc được dữ liệu tham chiếu');
select tests.throws($$select public.save_recipe('{"title_vi":"abc"}')$$, 'permission denied', 'khách không gọi được save_recipe');
select tests.throws($$select public.review_warning('wrn_i_almond','approved')$$, 'permission denied', 'khách không gọi được review_warning');
select tests.throws($$select * from public.validate_recipe('rcp_lip_balm')$$, 'permission denied', 'khách không xem kiểm tra của bản chưa xuất bản');
select tests.throws($$select count(*) from public.moderation_events$$, 'permission denied', 'khách không đọc lịch sử kiểm duyệt');
reset role;

-- ---------------------------------------------------------------- thành viên
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$update public.profiles set role = 'admin' where id = auth.uid()$$, 'Chỉ quản trị viên', 'thành viên không tự nâng vai trò');
select tests.throws($$select public.review_warning('wrn_i_almond','approved')$$, 'Chỉ điều hành viên', 'thành viên không duyệt cảnh báo');
select tests.throws($$select public.set_recipe_status('rcp_sugar_scrub','published')$$, 'không có quyền', 'thành viên không xuất bản công thức người khác');
select tests.throws($$update public.safety_warnings set status = 'approved' where id = 'wrn_i_almond'$$, 'permission denied', 'không đổi trạng thái cảnh báo trực tiếp qua API');
with u as (update public.safety_warnings set text_vi = 'Thành viên sửa cảnh báo của người khác' where id = 'wrn_i_almond' returning 1)
select tests.eq(count(*)::int, 0, 'RLS: thành viên sửa trực tiếp cảnh báo người khác không ảnh hưởng dòng nào') from u;

insert into public.safety_warnings (scope, target_id, severity, category, text_vi, status)
values ('recipe', 'rcp_sugar_scrub', 'danger', 'usage', 'Đề xuất cảnh báo thử nghiệm từ thành viên', 'approved');
select tests.eq((select status from public.safety_warnings where created_by = auth.uid()), 'pending_review', 'đề xuất mới luôn ở trạng thái chờ duyệt');
select tests.throws($$insert into public.comments (recipe_id, body) values ('rcp_lip_balm', 'x')$$, 'row-level security', 'không bình luận được công thức chưa xuất bản');
reset role;

-- ---------------------------------------------------------------- chặn xuất bản
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws($$select public.set_recipe_status('rcp_lip_balm','published')$$, 'Không thể xuất bản', 'admin cũng không xuất bản được khi còn cảnh báo nguy hiểm');
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_lip_balm'$$, 'permission denied', 'không đổi trạng thái công thức trực tiếp qua API, kể cả admin');
reset role;
select set_config('request.jwt.claims', '', false);
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_lip_balm'$$, 'Không thể xuất bản', 'trigger chặn cả khi cập nhật bằng SQL');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws($$select public.set_recipe_status('rcp_sugar_scrub','published')$$, 'Không thể xuất bản', 'đề xuất nguy hiểm của thành viên cũng chặn xuất bản');
select tests.eq((public.review_warning('wrn_i_almond', 'approved', 'đã đối chiếu')).status, 'approved', 'admin duyệt cảnh báo hạnh nhân');
select tests.eq((public.set_recipe_status('rcp_lip_balm', 'published', null)).status, 'published', 'xuất bản được sau khi duyệt');
select tests.eq((public.review_warning(id, 'rejected', 'không đúng')).status, 'rejected', 'từ chối đề xuất sai')
  from public.safety_warnings where created_by = '00000000-0000-0000-0000-0000000000c1';
select tests.eq((public.set_recipe_status('rcp_sugar_scrub', 'published', null)).status, 'published', 'cảnh báo bị từ chối không còn chặn');

-- sửa nội dung cảnh báo đã duyệt → về chờ duyệt
update public.safety_warnings set text_vi = text_vi || ' (sửa)' where id = 'wrn_i_almond';
select tests.eq((select status from public.safety_warnings where id = 'wrn_i_almond'), 'pending_review', 'sửa nội dung cảnh báo đã duyệt thì phải duyệt lại');
select public.review_warning('wrn_i_almond', 'approved', null);
reset role;

-- ---------------------------------------------------------------- cấm tự duyệt
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
insert into public.safety_warnings (scope, target_id, severity, category, text_vi)
values ('ingredient', 'ing_coconut', 'warning', 'allergy', 'Cảnh báo do điều hành viên tạo');
select tests.throws($$select public.review_warning(id, 'approved') from public.safety_warnings where created_by = auth.uid()$$, 'không được tự duyệt', 'điều hành viên không tự duyệt cảnh báo của mình');
reset role;

-- ---------------------------------------------------------------- cộng đồng
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.comments (recipe_id, body) values ('rcp_lip_balm', 'Dễ làm lắm!');
insert into public.ratings (recipe_id, stars) values ('rcp_lip_balm', 5);
insert into public.ratings (recipe_id, stars) values ('rcp_lip_balm', 4) on conflict (recipe_id, user_id) do update set stars = excluded.stars;
insert into public.recipe_makes (recipe_id, batch_g, note) values ('rcp_lip_balm', 30, 'ổn');
select tests.throws($$insert into public.ratings (recipe_id, stars) values ('rcp_sugar_scrub', 6)$$, 'check', 'số sao phải từ 1 đến 5');
select tests.throws($$update public.comments set status = 'hidden'$$, 'permission denied', 'thành viên không tự ẩn/hiện bình luận');
select tests.throws($$update public.comments set recipe_id = 'rcp_body_lotion'$$, 'permission denied', 'không chuyển bình luận sang công thức khác');
select tests.eq((select rating_count from public.recipe_stats where recipe_id = 'rcp_lip_balm')::int, 1, 'mỗi người một đánh giá');
select tests.eq((select avg_stars from public.recipe_stats where recipe_id = 'rcp_lip_balm'), 4.00::numeric, 'đánh giá được cập nhật');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
with u as (delete from public.comments returning 1)
select tests.eq(count(*)::int, 0, 'không xoá được bình luận của người khác') from u;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_comment(id, 'hidden', 'thử') from public.comments limit 1;
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.comments)::int, 0, 'bình luận bị ẩn không hiện với khách');
select tests.eq((select count(*) from public.recipes)::int, 2, 'khách thấy 2 công thức đã xuất bản');
reset role;

-- ---------------------------------------------------------------- soạn công thức
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.save_recipe('{"title_vi":"Xịt khoáng thử","category":"face_care","product_type":"leave_on","contains_water":true,"ph_min":"5","ph_max":"6",
  "phases":[{"code":"A","name_vi":"Pha nước","items":[{"ingredient_id":"ing_aqua","percentage":"90","is_qs":true},{"ingredient_id":"ing_glycerin","percentage":"3"}]},
            {"code":"B","name_vi":"Pha nguội","items":[{"ingredient_id":"ing_sodium_benzoate","percentage":"0.8"}]}],
  "steps":["Sát khuẩn dụng cụ","","Trộn đều"],"tag_ids":["beginner"]}'::jsonb) ->> 'id' as rid \gset
select tests.eq((select status from public.recipes where id = :'rid'), 'draft', 'công thức mới là bản nháp');
select tests.eq((select author_id from public.recipes where id = :'rid'), auth.uid(), 'tác giả là người tạo');
select tests.eq((select array_agg(code order by code) from public.validate_recipe(:'rid') where level = 'error'),
                array['acid_preservative_ph', 'regulatory_limit', 'regulatory_limit', 'total'], 'bắt đủ lỗi: tổng, pH, giới hạn EU + ASEAN');
select tests.eq((select count(*) from public.recipe_steps where recipe_id = :'rid')::int, 2, 'bỏ bước trống');
select tests.throws(format($$select public.set_recipe_status(%L, 'pending_review')$$, :'rid'), 'chưa đạt kiểm tra', 'không gửi duyệt được khi còn lỗi');

select public.save_recipe(jsonb_build_object('id', :'rid') || '{"title_vi":"Xịt khoáng thử","category":"face_care","product_type":"leave_on","contains_water":true,"ph_min":"4.5","ph_max":"5.5",
  "phases":[{"code":"A","name_vi":"Pha nước","items":[{"ingredient_id":"ing_aqua","percentage":"96.4","is_qs":true},{"ingredient_id":"ing_glycerin","percentage":"3"}]},
            {"code":"B","name_vi":"Pha nguội","items":[{"ingredient_id":"ing_sodium_benzoate","percentage":"0.5"},{"ingredient_id":"ing_potassium_sorbate","percentage":"0.1"}]}],
  "steps":["Sát khuẩn dụng cụ","Trộn đều"],"tag_ids":["beginner"]}'::jsonb);
select tests.eq((select count(*) from public.validate_recipe(:'rid') where level = 'error')::int, 0, 'sửa xong thì hết lỗi');
select tests.eq((select inci_label from public.recipes where id = :'rid'), array['Aqua', 'Glycerin', 'Sodium Benzoate', 'Potassium Sorbate'], 'nhãn INCI tự sinh');
select tests.ok((select bool_and(tag_id <> 'contains_water') and 'vegan' = any (array_agg(tag_id)) from public.recipe_tags where recipe_id = :'rid'), 'tag thuần chay gắn tự động');
select tests.eq((public.set_recipe_status(:'rid', 'pending_review', null)).status, 'pending_review', 'gửi duyệt thành công');
select tests.eq((select count(*) from public.safety_warnings where target_id = :'rid' and severity = 'danger' and category = 'preservation' and created_by is null)::int,
                1, 'tự thêm cảnh báo bảo quản mức nguy hiểm (do hệ thống tạo)');
select tests.throws(format($$select public.save_recipe(jsonb_build_object('id', %L, 'title_vi', 'abc', 'category', 'other', 'product_type', 'leave_on'))$$, :'rid'),
                    'chỉ sửa được', 'không sửa được khi đang chờ duyệt');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipes where id = :'rid')::int, 0, 'thành viên khác không thấy công thức chờ duyệt');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws(format($$select public.set_recipe_status(%L, 'published')$$, :'rid'), 'Không thể xuất bản', 'cảnh báo tự sinh chặn xuất bản');
select public.review_warning(id, 'approved', null) from public.safety_warnings where target_id = :'rid';
select tests.eq((public.set_recipe_status(:'rid', 'published', null)).status, 'published', 'xuất bản sau khi duyệt cảnh báo tự sinh');
select tests.throws(format($$select public.save_recipe(jsonb_build_object('id', %L, 'title_vi', 'abc', 'category', 'other', 'product_type', 'leave_on'))$$, :'rid'),
                    'không sửa trực tiếp', 'bản đã xuất bản không sửa trực tiếp, kể cả admin');
reset role;

select tests.ok((select count(*) from public.moderation_events) >= 8, 'mọi lần chuyển trạng thái được ghi vào moderation_events');
\o
\echo 'TẤT CẢ KIỂM THỬ ĐẠT'
