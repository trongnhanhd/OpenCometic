-- Kiểm thử công thức độc quyền: yêu cầu + hồ sơ da, báo giá, xác nhận chuyển khoản, gắn công thức, giao, quyền xem.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

-- Công thức độc quyền chỉ dành cho thành viên premium: cấp premium cho c1, c2 (như admin xác nhận đơn)
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '1 year'
 where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');

-- ---------------------------------------------------------------- thành viên gửi yêu cầu
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.custom_requests (category, product_form, skin_type, concerns, sensitivity, goals, preferences)
values ('face_care', 'Kem dưỡng ban đêm', 'dry', array['dehydration','redness'], 'high', 'Da khô căng, hay đỏ khi trời lạnh', array['fragrance_free'])
returning id as req \gset
select tests.eq((select status from public.custom_requests where id = :'req'), 'submitted', 'yêu cầu mới ở trạng thái submitted');
select tests.ok((select payment_code ~ '^OC[0-9A-F]{8}$' from public.custom_requests where id = :'req'), 'mã chuyển khoản tự sinh');
select tests.throws($$insert into public.custom_requests (category, product_form, skin_type, goals, status) values ('face_care','Serum','oily','Giảm dầu nhờn','paid')$$,
                    'permission denied', 'thành viên không tự đặt trạng thái đã trả tiền');
select tests.throws($$insert into public.custom_requests (category, product_form, skin_type, goals, price_vnd) values ('face_care','Serum','oily','Giảm dầu nhờn',1000)$$,
                    'permission denied', 'thành viên không tự đặt giá');
select tests.throws($$update public.custom_requests set status = 'paid'$$, 'permission denied', 'thành viên không sửa trực tiếp yêu cầu');
select tests.throws(format($$select public.update_custom_request(%L, 'confirm_paid')$$, :'req'), 'chỉ huỷ', 'thành viên không tự xác nhận đã trả tiền');

-- thành viên khác không thấy hồ sơ da
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.custom_requests)::int, 0, 'thành viên khác không thấy yêu cầu và hồ sơ da');
select tests.throws(format($$select public.update_custom_request(%L, 'cancel')$$, :'req'), 'Không tìm thấy', 'thành viên khác không huỷ được');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select count(*) from public.custom_requests$$, 'permission denied', 'khách không đọc yêu cầu');
reset role;

-- ---------------------------------------------------------------- ban quản trị báo giá, xác nhận tiền
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.custom_requests where id = :'req')::int, 1, 'admin thấy yêu cầu');
select tests.throws(format($$select public.update_custom_request(%L, 'confirm_paid')$$, :'req'), 'đã báo giá', 'chưa báo giá thì chưa xác nhận tiền');
select tests.throws(format($$select public.update_custom_request(%L, 'quote')$$, :'req'), 'Cần nhập giá', 'báo giá cần số tiền');
select public.update_custom_request(:'req', 'quote', 299000, 'Kem dưỡng 50 g, giao trong 5 ngày');
select tests.eq((select price_vnd from public.custom_requests where id = :'req'), 299000, 'đã báo giá 299.000đ');
select public.update_custom_request(:'req', 'confirm_paid');
select tests.eq((select status from public.custom_requests where id = :'req'), 'paid', 'đã xác nhận chuyển khoản');
select tests.eq((select paid_confirmed_by::text from public.custom_requests where id = :'req'), '00000000-0000-0000-0000-0000000000a1', 'ghi người xác nhận');

-- admin soạn công thức và gắn vào yêu cầu
select public.save_recipe('{"title_vi":"Kem dưỡng riêng cho da khô","category":"body_care","product_type":"leave_on","steps":["Đun chảy bơ và dầu","Đổ khuôn"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"50"},{"ingredient_id":"ing_coconut","percentage":"50"}]}]}'::jsonb) ->> 'id' as ex \gset
select tests.throws(format($$select public.update_custom_request(%L, 'deliver')$$, :'req'), 'Chưa gắn', 'chưa gắn công thức thì chưa giao được');
select public.attach_exclusive_recipe(:'req', :'ex');
select tests.eq((select visibility || '/' || license from public.recipes where id = :'ex'), 'exclusive/PERSONAL-USE-ONLY', 'công thức chuyển thành độc quyền');
select tests.eq((select exclusive_for::text from public.recipes where id = :'ex'), '00000000-0000-0000-0000-0000000000c1', 'độc quyền cho người đặt');
select tests.throws(format($$select public.attach_exclusive_recipe(%L, 'rcp_lip_balm')$$, :'req'), 'cộng đồng', 'không gắn công thức cộng đồng đã xuất bản');
select tests.throws(format($$update public.recipes set visibility = 'public', license = 'CC-BY-SA-4.0', exclusive_for = null where id = %L$$, :'ex'),
                    'permission denied', 'không đổi loại công thức trực tiếp');
select public.set_recipe_status(:'ex', 'pending_review');
select tests.throws(format($$select public.update_custom_request(%L, 'deliver')$$, :'req'), 'xuất bản', 'chưa xuất bản (chưa qua kiểm duyệt) thì chưa giao');
-- tác giả không tự xuất bản; điều hành viên khác duyệt
select tests.throws(format($$select public.set_recipe_status(%L, 'published')$$, :'ex'), 'tự xuất bản', 'người thiết kế không tự xuất bản');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.set_recipe_status(:'ex', 'published');
select public.update_custom_request(:'req', 'deliver');
select tests.eq((select status from public.custom_requests where id = :'req'), 'delivered', 'đã giao công thức');
reset role;

-- ---------------------------------------------------------------- quyền xem công thức độc quyền
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipes where id = :'ex')::int, 1, 'người đặt xem được công thức');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'ex')::int, 2, 'người đặt xem được thành phần');
select tests.throws(format($$select public.fork_recipe(%L)$$, :'ex'), 'không sao chép', 'người đặt không phái sinh ra công khai');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipes where id = :'ex')::int, 0, 'thành viên khác không thấy công thức độc quyền');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'ex')::int, 0, 'thành viên khác không thấy thành phần');
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.recipes where id = :'ex')::int, 0, 'khách không thấy công thức độc quyền');
select tests.eq((select count(*) from public.recipes where visibility = 'exclusive')::int, 0, 'danh sách công khai không có công thức độc quyền');
reset role;

-- ---------------------------------------------------------------- huỷ
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.custom_requests (category, product_form, skin_type, goals) values ('hair_care', 'Dầu xả', 'normal', 'Tóc khô xơ') returning id as req2 \gset
select public.update_custom_request(:'req2', 'cancel');
select tests.eq((select status from public.custom_requests where id = :'req2'), 'cancelled', 'thành viên huỷ được khi chưa trả tiền');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$select public.update_custom_request(%L, 'cancel')$$, :'req'), 'chỉ huỷ', 'không huỷ yêu cầu đã giao');
reset role;
select tests.eq((select count(*) from public.moderation_events where entity_type = 'custom_request' and entity_id = :'req')::int, 5, 'mọi bước được ghi lịch sử (gửi, báo giá, nhận tiền, gắn, giao)');
\o
\echo 'TẤT CẢ KIỂM THỬ (CÔNG THỨC ĐỘC QUYỀN) ĐẠT'
