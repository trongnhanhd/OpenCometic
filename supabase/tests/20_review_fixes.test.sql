-- Kiểm thử cho các lỗi tìm thấy khi review (migration 20261211020000_review_fixes.sql)
-- và mô hình phiên bản mới / bản phái sinh. Chạy sau 10_moderation.test.sql (dùng lại dữ liệu của file đó).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

\set water_ok '{"title_vi":"Toner thử","category":"face_care","product_type":"leave_on","contains_water":true,"ph_min":"4.5","ph_max":"5.5","steps":["Sát khuẩn dụng cụ","Trộn đều"],"phases":[{"code":"A","items":[{"ingredient_id":"ing_aqua","percentage":"96.4","is_qs":true},{"ingredient_id":"ing_glycerin","percentage":"3"},{"ingredient_id":"ing_sodium_benzoate","percentage":"0.5"},{"ingredient_id":"ing_potassium_sorbate","percentage":"0.1"}]}]}'

-- ---------------------------------------------------------------- hồ sơ
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c3', 'mem3@test', jsonb_build_object('display_name', repeat('a', 120)));
select tests.eq((select char_length(display_name) from public.profiles where id = '00000000-0000-0000-0000-0000000000c3'), 80,
                'tên hiển thị quá dài được cắt còn 80 ký tự, không làm hỏng đăng ký');

-- ---------------------------------------------------------------- kiểm tra công thức
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);

select public.save_recipe('{"title_vi":"Trùng phenoxyethanol","category":"skin_care","product_type":"leave_on","contains_water":true,"ph_min":"5","ph_max":"5.5","steps":["x"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_aqua","percentage":"98.8","is_qs":true}]},
            {"code":"B","items":[{"ingredient_id":"ing_phenoxyethanol","percentage":"0.6"}]},
            {"code":"C","items":[{"ingredient_id":"ing_phenoxyethanol","percentage":"0.6"}]}]}'::jsonb) ->> 'id' as dup \gset
select tests.eq((select count(*) from public.validate_recipe(:'dup') where code = 'regulatory_limit')::int, 2,
                'giới hạn EU + ASEAN cộng dồn phenoxyethanol ở hai pha (0,6% + 0,6% > 1%)');
select tests.ok((select bool_and(message like '%tổng 2 dòng%') from public.validate_recipe(:'dup') where code = 'regulatory_limit'),
                'thông báo ghi rõ là tổng của nhiều dòng');

select public.save_recipe('{"title_vi":"Chỉ kali sorbat liều thấp","category":"skin_care","product_type":"leave_on","contains_water":true,"ph_min":"4.5","ph_max":"5.5","steps":["x"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_aqua","percentage":"99.95","is_qs":true},{"ingredient_id":"ing_potassium_sorbate","percentage":"0.05"}]}]}'::jsonb) ->> 'id' as sorb \gset
select tests.eq((select array_agg(code order by code) from public.validate_recipe(:'sorb') where level = 'error'),
                array['preservative_dose', 'preservative_spectrum'], 'kali sorbat 0,05% một mình: dưới liều và không phủ vi khuẩn');

select public.save_recipe('{"title_vi":"Chỉ kali sorbat","category":"skin_care","product_type":"leave_on","contains_water":true,"ph_min":"4.5","ph_max":"5.5","steps":["x"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_aqua","percentage":"99.8","is_qs":true},{"ingredient_id":"ing_potassium_sorbate","percentage":"0.2"}]}]}'::jsonb) ->> 'id' as sorb2 \gset
select tests.eq((select array_agg(code order by code) from public.validate_recipe(:'sorb2') where level = 'error'),
                array['preservative_spectrum'], 'kali sorbat đủ liều nhưng một mình vẫn không đạt');

select tests.eq((public.save_recipe('{"title_vi":"Nháp có nước chưa có pH","category":"skin_care","product_type":"leave_on","contains_water":true}'::jsonb)) ->> 'status',
                'draft', 'lưu được bản nháp có nước khi chưa nhập pH');

-- ---------------------------------------------------------------- không ghi tắt qua API
select tests.throws($$insert into public.recipes (slug, title_vi, category, product_type, status) values ('tat', 'Đi tắt', 'other', 'leave_on', 'pending_review')$$,
                    'permission denied', 'thành viên không chèn công thức trực tiếp');
select tests.throws(format($$update public.recipes set status = 'pending_review' where id = %L$$, :'sorb'),
                    'permission denied', 'thành viên không tự gửi duyệt bằng UPDATE (bỏ qua kiểm tra)');
select tests.throws(format($$update public.recipes set allergen_flags = '{}' where id = %L$$, :'sorb'),
                    'permission denied', 'thành viên không sửa trường tự sinh');
select tests.throws(format($$select public.set_recipe_status(%L, 'pending_review')$$, :'sorb'), 'chưa đạt kiểm tra', 'gửi duyệt vẫn phải qua kiểm tra');

-- ---------------------------------------------------------------- đề xuất cảnh báo của thành viên
select tests.throws($$insert into public.safety_warnings (scope, target_id, severity, category, text_vi) values ('ingredient', 'ing_aqua', 'danger', 'usage', 'Phá hoại: cảnh báo cho nước')$$,
                    'chỉ đề xuất cảnh báo cho một công thức', 'thành viên không đề xuất cảnh báo cho nguyên liệu dùng chung');
insert into public.safety_warnings (scope, target_id, severity, category, text_vi)
select 'recipe', 'rcp_lip_balm', 'danger', 'usage', 'Đề xuất của thành viên số ' || g from generate_series(1, 5) g;
select tests.throws($$insert into public.safety_warnings (scope, target_id, severity, category, text_vi) values ('recipe', 'rcp_lip_balm', 'danger', 'usage', 'Đề xuất thứ sáu trong ngày')$$,
                    '5 đề xuất', 'tối đa 5 đề xuất mỗi 24 giờ');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.safety_warnings where text_vi like 'Đề xuất của thành viên%')::int, 0,
                'đề xuất nguy hiểm của thành viên không hiện công khai trước khi duyệt');
select tests.ok((select count(*) from public.safety_warnings where created_by is null and severity = 'danger' and status = 'pending_review') > 0,
                'cảnh báo nguy hiểm của hệ thống/biên tập vẫn hiện công khai khi đang chờ');
reset role;

-- ---------------------------------------------------------------- cấm tự duyệt, xoá cảnh báo
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
insert into public.safety_warnings (scope, target_id, severity, category, text_vi)
values ('recipe', 'rcp_sugar_scrub', 'danger', 'usage', 'Cảnh báo do admin tự viết để thử');
select tests.throws($$update public.safety_warnings set created_by = '00000000-0000-0000-0000-0000000000c1' where text_vi = 'Cảnh báo do admin tự viết để thử'$$,
                    'permission denied', 'admin không đổi được người tạo cảnh báo để tự duyệt');
select tests.throws($$select public.review_warning(id, 'approved') from public.safety_warnings where text_vi = 'Cảnh báo do admin tự viết để thử'$$,
                    'không được tự duyệt', 'admin không tự duyệt cảnh báo của mình');
select tests.throws($$delete from public.safety_warnings where text_vi = 'Cảnh báo do admin tự viết để thử'$$,
                    'Không xoá cảnh báo nguy hiểm đang chờ', 'không xoá cảnh báo nguy hiểm đang chờ để gỡ chặn xuất bản');
delete from public.safety_warnings where id = 'wrn_i_almond';
select tests.eq((select to_status from public.moderation_events where entity_id = 'wrn_i_almond' order by id desc limit 1), 'deleted',
                'xoá cảnh báo được ghi vào lịch sử kiểm duyệt');

-- Điều hành viên viết công thức của mình
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.save_recipe(:'water_ok'::jsonb) ->> 'id' as modr \gset
select public.set_recipe_status(:'modr', 'pending_review', null);
select tests.throws(format($$select public.review_warning(id, 'approved') from public.safety_warnings where target_id = %L$$, :'modr'),
                    'không được tự duyệt', 'điều hành viên không duyệt cảnh báo hệ thống của công thức mình');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.review_warning(id, 'approved', null) from public.safety_warnings where target_id = :'modr';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.set_recipe_status(%L, 'published')$$, :'modr'), 'tự xuất bản', 'điều hành viên không tự xuất bản công thức của mình');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((public.set_recipe_status(:'modr', 'published', null)).status, 'published', 'người khác xuất bản được');

-- Công thức có nước không có cảnh báo bảo quản đã duyệt thì không xuất bản được (dù gọi thẳng 'published')
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select public.save_recipe(:'water_ok'::jsonb) ->> 'id' as nowarn \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws(format($$select public.set_recipe_status(%L, 'published')$$, :'nowarn'), 'cảnh báo bảo quản',
                    'xuất bản thẳng từ nháp bị chặn khi thiếu cảnh báo bảo quản đã duyệt');
reset role;

-- ---------------------------------------------------------------- phiên bản mới và bản phái sinh
-- Coi như các lần gửi duyệt trước là của hôm qua (mỗi ngày chỉ được gửi một số lần)
update public.moderation_events set created_at = created_at - interval '1 day' where to_status = 'pending_review';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select id as v1, slug as v1slug from public.recipes where title_vi = 'Xịt khoáng thử' and status = 'published' \gset
select tests.throws($$select public.fork_recipe('rcp_body_lotion')$$, 'đang xuất bản', 'không tạo bản sao từ công thức chưa xuất bản');
select public.fork_recipe(:'v1') as f \gset
select tests.eq((:'f'::jsonb ->> 'version')::int, 2, 'tác giả tạo phiên bản mới: phiên bản + 1');
select tests.eq(:'f'::jsonb ->> 'slug', :'v1slug' || '-v2', 'slug của phiên bản mới có hậu tố -v2');
select (:'f'::jsonb ->> 'id') as v2 \gset
select tests.eq((select array[status, forked_from, is_new_version::text] from public.recipes where id = :'v2'), array['draft', :'v1', 'true'],
                'phiên bản mới là bản nháp, trỏ về bản cũ');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'v2')::int, (select count(*) from public.recipe_items where recipe_id = :'v1')::int,
                'sao chép đủ nguyên liệu');
select tests.eq(public.fork_recipe(:'v1') ->> 'id', :'v2', 'tạo lại thì mở bản đang soạn, không tạo thêm');
select public.save_recipe(jsonb_build_object('id', :'v2') || (:'water_ok'::jsonb - 'title_vi') || '{"title_vi":"Xịt khoáng thử"}'::jsonb);
select tests.eq((select version from public.recipes where id = :'v2'), 2, 'sửa bản nháp không đổi số phiên bản');
select public.set_recipe_status(:'v2', 'pending_review', null);
select tests.eq((select status from public.recipes where id = :'v1'), 'published', 'bản cũ vẫn xuất bản trong khi bản mới chờ duyệt');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.review_warning(id, 'approved', null) from public.safety_warnings where target_id = :'v2';
select tests.eq((public.set_recipe_status(:'v2', 'published', null)).status, 'published', 'xuất bản phiên bản mới');
select tests.eq((select array[status, superseded_by] from public.recipes where id = :'v1'), array['archived', :'v2'],
                'bản cũ chuyển sang lưu trữ và trỏ tới bản mới');
reset role;

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select status from public.recipes where id = :'v1'), 'archived', 'khách vẫn mở được phiên bản cũ');
select tests.ok((select count(*) from public.recipe_items where recipe_id = :'v1') > 0, 'khách đọc được thành phần của phiên bản cũ');
reset role;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$select public.fork_recipe(%L)$$, :'v1'), 'đang xuất bản', 'không tạo bản sao từ phiên bản đã lưu trữ');
select public.fork_recipe(:'v2') as d \gset
select tests.eq((:'d'::jsonb ->> 'version')::int, 1, 'người khác tạo bản phái sinh: phiên bản 1');
select tests.eq((select array[author_id::text, forked_from, is_new_version::text] from public.recipes where id = :'d'::jsonb ->> 'id'),
                array['00000000-0000-0000-0000-0000000000c2', :'v2', 'false'], 'bản phái sinh thuộc người tạo, ghi nguồn bản gốc');
select tests.throws(format($$select public.set_recipe_status(%L, 'pending_review', null)$$, :'d'::jsonb ->> 'id'), 'Đã có công thức tên', 'bản phái sinh giữ nguyên tên và thành phần thì chưa gửi duyệt được');
select public.save_recipe(jsonb_build_object('id', :'d'::jsonb ->> 'id') || replace(replace(:'water_ok', '"96.4"', '"89.4"'), '"percentage":"3"', '"percentage":"10"')::jsonb || '{"title_vi":"Xịt khoáng thêm ẩm"}'::jsonb);
select public.set_recipe_status(:'d'::jsonb ->> 'id', 'pending_review', null);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.review_warning(id, 'approved', null) from public.safety_warnings where target_id = :'d'::jsonb ->> 'id';
select public.set_recipe_status(:'d'::jsonb ->> 'id', 'published', null);
select tests.eq((select status from public.recipes where id = :'v2'), 'published', 'xuất bản bản phái sinh không lưu trữ bản gốc');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (SỬA LỖI REVIEW) ĐẠT'
