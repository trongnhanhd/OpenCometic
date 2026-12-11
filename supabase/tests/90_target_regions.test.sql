-- Kiểm thử khu vực pháp lý của công thức.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select public.save_recipe('{"title_vi":"Son dưỡng khu vực","category":"lip_care","product_type":"leave_on","steps":["Đun chảy","Đổ khuôn"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_shea","percentage":"60"},{"ingredient_id":"ing_beeswax","percentage":"40"}]}]}'::jsonb) ->> 'id' as t \gset
select public.save_recipe_regions(:'t', array['EU', 'VN', 'EU']);
select tests.eq((select target_regions::text from public.recipes where id = :'t'), '{EU,VN}', 'tác giả lưu khu vực, bỏ trùng');
select tests.throws(format($$select public.save_recipe_regions(%L, array['JP'])$$, :'t'), 'không hợp lệ', 'khu vực ngoài danh sách bị từ chối');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$select public.save_recipe_regions(%L, array['US'])$$, :'t'), 'không sửa được', 'người khác không sửa khu vực');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (KHU VỰC PHÁP LÝ) ĐẠT'
