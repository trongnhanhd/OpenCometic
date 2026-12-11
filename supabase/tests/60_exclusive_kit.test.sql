-- Kiểm thử gói "Công thức + nguyên liệu" và ghi chú thiết kế.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$insert into public.custom_requests (request_type, category, product_form, skin_type, goals) values ('kit','body_care','Bơ dưỡng thể','dry','Da chân tay khô')$$,
                    'custom_requests_product_fields', 'gói nguyên liệu cần thông tin giao hàng');
insert into public.custom_requests (request_type, category, product_form, skin_type, goals, size_label, quantity, include_equipment, ship_name, ship_phone, ship_address)
values ('kit', 'body_care', 'Bơ dưỡng thể', 'dry', 'Da chân tay khô', '100 g', 1, true, 'Trần C', '0912345678', '5 Trần Phú, Hải Châu, Đà Nẵng')
returning id as k \gset
select tests.eq((select request_type || '/' || include_equipment from public.custom_requests where id = :'k'), 'kit/true', 'tạo gói công thức + nguyên liệu kèm dụng cụ');
select tests.throws(format($$select public.update_custom_request(%L, 'design_notes', null, 'x')$$, :'k'), 'chỉ huỷ', 'thành viên không ghi chú thiết kế');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.update_custom_request(:'k', 'quote', 350000);
select public.update_custom_request(:'k', 'confirm_paid');
select public.save_recipe('{"title_vi":"Bơ dưỡng thể riêng","category":"body_care","product_type":"leave_on","steps":["Đun chảy","Đổ hũ"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"70"},{"ingredient_id":"ing_coconut","percentage":"30"}]}]}'::jsonb) ->> 'id' as kr \gset
select public.attach_exclusive_recipe(:'k', :'kr');
select public.update_custom_request(:'k', 'design_notes', null, 'Bơ shea 70% cho độ đặc; dầu dừa 30% giúp tan nhanh trên da.');
select tests.ok((select design_notes like 'Bơ shea 70%%' from public.custom_requests where id = :'k'), 'lưu ghi chú thiết kế');
select public.set_recipe_status(:'kr', 'pending_review');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.set_recipe_status(:'kr', 'published');
select tests.throws(format($$select public.update_custom_request(%L, 'deliver')$$, :'k'), 'gửi hàng trước', 'gói nguyên liệu phải gửi hàng trước khi hoàn tất');
select public.update_custom_request(:'k', 'ship', null, 'GHTK999');
select public.update_custom_request(:'k', 'deliver');
select tests.eq((select status from public.custom_requests where id = :'k'), 'delivered', 'gói nguyên liệu hoàn tất');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.recipes where id = :'kr')::int, 1, 'người đặt gói nguyên liệu xem được công thức');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (GÓI CÔNG THỨC + NGUYÊN LIỆU) ĐẠT'
