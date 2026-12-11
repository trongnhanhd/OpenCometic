-- Kiểm thử các sửa đổi nhỏ sau review và cấp quyền quản trị (migration 20261211030000_hardening.sql).
-- Chạy sau 20_review_fixes.test.sql.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

-- ---------------------------------------------------------------- cấp vai trò theo email
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'Quan.Tri1@Test', '{"display_name":"Quản trị 1"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'quan.tri2@test', '{"display_name":"Quản trị 2"}');
select set_config('request.jwt.claims', '', false);
select public.grant_role_by_email('quan.tri1@test', 'admin');
select public.grant_role_by_email('  QUAN.TRI2@TEST ', 'admin');
select tests.eq((select count(*) from public.profiles where id in ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2') and role = 'admin')::int,
                2, 'SQL Editor cấp quyền admin cho 2 tài khoản theo email (không phân biệt hoa thường, bỏ khoảng trắng)');
select tests.eq((select count(*) from public.moderation_events where entity_type = 'profile' and to_status = 'admin')::int, 2,
                'lần cấp quyền được ghi vào lịch sử');
select tests.throws($$select public.grant_role_by_email('chua-dang-nhap@test', 'admin')$$, 'Chưa có tài khoản', 'email chưa đăng nhập lần nào thì báo rõ');
select tests.throws($$select public.grant_role_by_email('quan.tri1@test', 'superuser')$$, 'không hợp lệ', 'vai trò không hợp lệ bị từ chối');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$select public.grant_role_by_email('mem@test', 'admin')$$, 'permission denied', 'thành viên không gọi được hàm cấp quyền qua API');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', false);
select tests.throws($$select public.grant_role_by_email('mem@test', 'admin')$$, 'permission denied', 'admin cũng không gọi qua API (dùng trang Kiểm duyệt)');
select tests.ok(public.is_admin(), 'tài khoản vừa cấp quyền là admin khi đăng nhập');

-- ---------------------------------------------------------------- hàm tra cứu
select tests.ok((select count(*) from public.recipe_publish_blockers_all()) > 0, 'admin lấy blocker của mọi công thức chưa xuất bản trong một lần gọi');
select tests.eq((select blockers from public.recipe_publish_blockers_all() where recipe_id = 'rcp_body_lotion'),
                public.recipe_publish_blockers('rcp_body_lotion'), 'kết quả khớp hàm từng công thức');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipe_publish_blockers_all())::int, 0, 'thành viên không lấy được danh sách blocker');
select tests.eq(public.recipe_publish_blockers('rcp_body_lotion'), '{}'::text[], 'thành viên không dò được cảnh báo của công thức chưa xuất bản');
select tests.throws($$select public.unique_recipe_slug('abc')$$, 'permission denied', 'không dò slug qua API');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select public.recipe_publish_blockers('rcp_body_lotion')$$, 'permission denied', 'khách không gọi recipe_publish_blockers');
reset role;

-- ---------------------------------------------------------------- nhãn INCI cộng dồn
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select public.save_recipe('{"title_vi":"Thử nhãn INCI","category":"body_care","product_type":"leave_on",
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"30"},{"ingredient_id":"ing_coconut","percentage":"40"}]},
            {"code":"B","items":[{"ingredient_id":"ing_shea","percentage":"30"}]}]}'::jsonb) ->> 'id' as inci \gset
select tests.eq((select inci_label from public.recipes where id = :'inci'),
                array['Butyrospermum Parkii Butter', 'Cocos Nucifera Oil'], 'bơ shea 30% + 30% = 60% đứng trước dầu dừa 40%');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (SỬA LỖI NHỎ) ĐẠT'
