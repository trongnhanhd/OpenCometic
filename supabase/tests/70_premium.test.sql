-- Kiểm thử công thức premium: tiêu chuẩn, gói thành viên, quyền xem nội dung chi tiết.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

-- Bắt đầu với c1, c2 chưa có premium (40_exclusive cấp premium để đặt công thức độc quyền)
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null
 where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');

set role authenticated;
-- Admin a1 soạn bản nháp rồi chuyển sang premium
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.save_recipe('{"title_vi":"Serum premium thử","category":"face_care","product_type":"leave_on","steps":["Cân","Trộn"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"70"},{"ingredient_id":"ing_coconut","percentage":"30"}]}]}'::jsonb) ->> 'id' as p \gset
select public.set_recipe_visibility(:'p', 'premium');
select tests.eq((select visibility || '/' || license from public.recipes where id = :'p'), 'premium/PREMIUM-MEMBERS', 'admin chuyển bản nháp sang premium');
select tests.throws(format($$select public.set_recipe_status(%L, 'pending_review')$$, :'p'), 'chưa đạt tiêu chuẩn', 'premium thiếu tiêu chuẩn không gửi duyệt được');
select tests.ok((select count(*) filter (where not ok) = 13 from public.premium_check(:'p')), 'bản nháp sơ sài trượt toàn bộ tiêu chuẩn premium');

-- Bổ sung đủ thông tin
select public.save_recipe(jsonb_build_object('id', :'p',
  'title_vi', 'Serum premium thử', 'category', 'face_care', 'product_type', 'leave_on',
  'description_vi', 'Bơ dưỡng chuyên sâu cho da khô, kết cấu mịn, tan nhanh khi chạm da và không để lại vết bóng.',
  'estimated_shelf_life_months', 6, 'storage_vi', 'Nơi khô ráo, tránh nắng, dưới 25°C, đậy kín sau khi dùng.',
  'skin_types', '["dry"]'::jsonb, 'equipment_ids', '["eq_scale","eq_water_bath"]'::jsonb,
  'steps', '["Vệ sinh và khử trùng toàn bộ dụng cụ bằng cồn 70%.","Cân chính xác từng nguyên liệu pha A vào cốc chịu nhiệt.","Đun cách thủy pha A ở 70–75°C cho tới khi tan hoàn toàn.","Nhấc ra, khuấy đều liên tục cho đến khi hỗn hợp nguội còn 40°C.","Rót vào hũ đã khử trùng, để đông 24 giờ rồi dán nhãn ngày làm."]'::jsonb,
  'phases', '[{"code":"A","name_vi":"Pha dầu","temp_min":70,"temp_max":75,"items":[{"ingredient_id":"ing_shea","percentage":"70","note":"Làm mềm, khóa ẩm"},{"ingredient_id":"ing_coconut","percentage":"30","note":"Giúp tan nhanh"}]}]'::jsonb));
select public.save_recipe_details(:'p',
  'Nuôi dưỡng và khóa ẩm cho da khô, giảm cảm giác căng rát sau khi rửa mặt, giúp bề mặt da mềm mịn hơn sau 2 tuần dùng đều.',
  'Lấy lượng bằng hạt đậu, xoa ấm rồi ấn nhẹ lên da sạch, dùng buổi tối 1 lần mỗi ngày.',
  'Người trưởng thành có da khô hoặc da thường thiếu ẩm, sống trong môi trường máy lạnh.',
  'Không dùng cho da mụn viêm, người dị ứng hạt cây; thử trên cổ tay trước 24 giờ.');
select tests.ok((select bool_and(ok) from public.premium_check(:'p')), 'đủ thông tin thì đạt toàn bộ tiêu chuẩn premium');
select public.set_recipe_status(:'p', 'pending_review');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.set_recipe_status(:'p', 'published');
select tests.throws(format($$select public.set_recipe_visibility(%L, 'public')$$, :'p'), 'chưa xuất bản', 'không đổi loại sau khi xuất bản');

-- Khách và thành viên thường: thấy phần giới thiệu, không thấy tỷ lệ / quy trình
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select benefits_vi is not null from public.recipes where id = :'p'), true, 'khách xem được phần giới thiệu premium');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'p')::int, 0, 'khách không thấy tỷ lệ premium');
select tests.eq((select count(*) from public.recipe_steps where recipe_id = :'p')::int, 0, 'khách không thấy quy trình premium');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq(public.is_premium(), false, 'thành viên thường chưa là premium');
select tests.eq((select count(*) from public.recipe_phases where recipe_id = :'p')::int, 0, 'thành viên thường không thấy các pha');
select tests.throws(format($$select * from public.validate_recipe(%L)$$, :'p'), 'Không tìm thấy', 'thành viên thường không xem kiểm tra tỷ lệ premium');
select tests.throws(format($$select public.fork_recipe(%L)$$, :'p'), 'không sao chép', 'thành viên không sao chép công thức premium');
select tests.throws($$update public.profiles set premium_until = now() + interval '1 year' where id = auth.uid()$$, 'gói Pro', 'thành viên không tự đặt hạn premium');

-- Đăng ký gói: tạo đơn, dùng lại đơn chờ, admin xác nhận
select (public.create_premium_order('month_1')).id as o \gset
select tests.eq((select (public.create_premium_order('month_1')).id::text), :'o', 'dùng lại đơn đang chờ của cùng gói');
select tests.eq((select price_vnd from public.premium_orders where id = :'o'), 49000, 'giá lấy từ bảng gói');
select tests.throws(format($$select public.update_premium_order(%L, 'confirm_paid')$$, :'o'), 'Chỉ ban quản trị', 'thành viên không tự xác nhận thanh toán');
select tests.throws($$select public.create_premium_order('khong_co')$$, 'không tồn tại', 'gói không tồn tại');
select (public.create_premium_order('month_12')).id as o2 \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.premium_orders where id = :'o')::int, 0, 'thành viên khác không thấy đơn');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.update_premium_order(:'o', 'confirm_paid');
select tests.throws(format($$select public.update_premium_order(%L, 'cancel')$$, :'o'), 'đã xử lý', 'đơn đã xác nhận không xử lý lại');
select tests.ok((select premium_until between now() + interval '27 days' and now() + interval '32 days'
                   from public.premium_members() where id = '00000000-0000-0000-0000-0000000000c1'), 'xác nhận cộng 1 tháng premium');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq(public.is_premium(), true, 'thành viên đã thanh toán là premium');
select tests.ok(public.my_premium_until() > now(), 'thành viên xem được hạn premium của mình');
select tests.throws($$select premium_until from public.profiles$$, 'permission denied', 'hạn premium của người khác là riêng tư');
select tests.throws($$select * from public.premium_members()$$, 'Chỉ ban quản trị', 'thành viên không xem danh sách premium');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'p')::int, 2, 'thành viên premium thấy tỷ lệ');
select tests.eq((select count(*) from public.recipe_steps where recipe_id = :'p')::int, 5, 'thành viên premium thấy quy trình');
-- Còn hạn Pro: không mua thêm Pro, vẫn lên được Business (20270222000000_one_plan_at_a_time.sql)
select tests.throws($$select public.create_premium_order('month_1')$$, 'đang dùng gói Pro', 'còn hạn Pro thì không mua thêm Pro');
reset role;
update public.premium_plans set active = true where id = 'business_1';
set role authenticated;
select (public.create_premium_order('business_1')).id as ob \gset
select tests.eq((select status from public.premium_orders where id = :'ob'), 'pending', 'còn hạn Pro vẫn lên được Business');
select public.update_premium_order(:'ob', 'cancel');
-- Đơn tạo từ trước mà tiền đã về: vẫn cộng dồn từ hạn hiện tại
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.update_premium_order(:'o2', 'confirm_paid');
select tests.ok((select premium_until > now() + interval '12 months' + interval '27 days'
                   from public.premium_members() where id = '00000000-0000-0000-0000-0000000000c1'), 'đơn tạo từ trước cộng dồn thời hạn còn lại');

-- Hết hạn thì mua lại được
reset role;
select set_config('request.jwt.claims', '', false);
begin;
update public.profiles set premium_until = now() - interval '1 minute' where id = '00000000-0000-0000-0000-0000000000c1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select tests.eq((select (public.create_premium_order('month_1')).status), 'pending', 'hết hạn thì mua lại được Pro');
rollback;
set role authenticated;

-- Công thức mở vẫn như cũ: thành viên c2 (không premium) xem đủ, sao chép được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.ok((select count(*) > 0 from public.recipe_items i join public.recipes r on r.id = i.recipe_id
                  where r.visibility = 'public' and r.status = 'published'), 'công thức mở ai cũng xem đủ');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (CÔNG THỨC PREMIUM) ĐẠT'
