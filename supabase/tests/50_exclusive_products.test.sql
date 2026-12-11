-- Kiểm thử yêu cầu sản phẩm độc quyền: thông tin giao hàng, gửi hàng, đã giao.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$insert into public.custom_requests (request_type, category, product_form, skin_type, goals) values ('product','face_care','Kem dưỡng','dry','Da khô bong tróc')$$,
                    'custom_requests_product_fields', 'yêu cầu sản phẩm cần dung tích, số lượng và địa chỉ');
insert into public.custom_requests (request_type, category, product_form, skin_type, goals, size_label, quantity, ship_name, ship_phone, ship_address)
values ('product', 'face_care', 'Kem dưỡng', 'dry', 'Da khô bong tróc', '50 g', 2, 'Nguyễn Văn B', '0901 234 567', '12 Lê Lợi, Quận 1, TP.HCM')
returning id as p \gset
select tests.eq((select request_type || '/' || status from public.custom_requests where id = :'p'), 'product/submitted', 'tạo yêu cầu sản phẩm');
select public.update_shipping(:'p', 'Nguyễn Văn B', '0901 234 568', '34 Lê Lợi, Quận 1, TP.HCM');
select tests.eq((select ship_phone from public.custom_requests where id = :'p'), '0901 234 568', 'thành viên sửa được địa chỉ trước khi gửi');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.custom_requests where id = :'p')::int, 0, 'thành viên khác không thấy địa chỉ giao hàng');
select tests.throws(format($$select public.update_shipping(%L, 'x', '0901234567', 'aaaaaaaaaaaa')$$, :'p'), 'Không tìm thấy', 'thành viên khác không sửa được địa chỉ');

-- ban quản trị
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.update_custom_request(:'p', 'quote', 450000);
select public.update_custom_request(:'p', 'confirm_paid');
select tests.throws(format($$select public.update_custom_request(%L, 'ship', null, 'GHN123')$$, :'p'), 'Chưa gắn', 'chưa có công thức thì chưa gửi hàng');
select public.save_recipe('{"title_vi":"Kem riêng cho sản phẩm","category":"body_care","product_type":"leave_on","steps":["Đun chảy","Đổ hũ"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"60"},{"ingredient_id":"ing_coconut","percentage":"40"}]}]}'::jsonb) ->> 'id' as pr \gset
select public.attach_exclusive_recipe(:'p', :'pr');
select public.set_recipe_status(:'pr', 'pending_review');
select tests.throws(format($$select public.update_custom_request(%L, 'ship', null, 'GHN123')$$, :'p'), 'xuất bản', 'công thức chưa duyệt thì chưa gửi hàng');
select tests.throws(format($$select public.update_custom_request(%L, 'deliver')$$, :'p'), 'gửi hàng trước', 'chưa gửi hàng thì chưa đánh dấu đã giao');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.set_recipe_status(:'pr', 'published');
select public.update_custom_request(:'p', 'ship', null, 'GHN123456');
select tests.eq((select status || '/' || tracking_code from public.custom_requests where id = :'p'), 'shipped/GHN123456', 'đã gửi hàng kèm mã vận đơn');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$select public.update_shipping(%L, 'x', '0901234567', 'aaaaaaaaaaaa')$$, :'p'), 'chưa gửi', 'không sửa địa chỉ sau khi đã gửi');
select tests.throws(format($$select public.update_custom_request(%L, 'cancel')$$, :'p'), 'chỉ huỷ', 'không tự huỷ khi hàng đã gửi');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.update_custom_request(:'p', 'deliver');
select tests.eq((select status from public.custom_requests where id = :'p'), 'delivered', 'đã giao sản phẩm');
-- yêu cầu công thức không gửi hàng được
select tests.throws($$select public.update_custom_request(id, 'ship') from public.custom_requests where request_type = 'recipe' limit 1$$, 'Chỉ yêu cầu sản phẩm', 'yêu cầu công thức không có bước gửi hàng');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (SẢN PHẨM ĐỘC QUYỀN) ĐẠT'
