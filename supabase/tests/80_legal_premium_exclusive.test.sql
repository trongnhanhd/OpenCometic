-- Kiểm thử: công thức độc quyền chỉ cho premium; tra cứu pháp lý theo khu vực chỉ cho premium.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

set role authenticated;
-- c2 không có premium (70_premium chỉ cấp cho c1): không đặt được công thức độc quyền
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq(public.is_premium(), false, 'c2 chưa có premium');
select tests.throws($$insert into public.custom_requests (category, product_form, skin_type, goals) values ('face_care','Serum','oily','Giảm dầu nhờn')$$,
                    'row-level security', 'thành viên thường không đặt được công thức độc quyền');
select tests.throws($$select * from public.legal_check('rcp_lip_balm_basic')$$, 'premium', 'thành viên thường không tra cứu pháp lý');
select tests.eq((select count(*) from public.legal_regions)::int, 6, 'ai cũng xem được danh sách 6 khu vực');

-- c1 có premium: đặt được, tra cứu được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq(public.is_premium(), true, 'c1 có premium');
insert into public.custom_requests (category, product_form, skin_type, goals) values ('face_care', 'Serum', 'oily', 'Giảm dầu nhờn vùng chữ T');
select tests.ok(true, 'thành viên premium đặt được công thức độc quyền');
reset role;

-- Công thức mẫu có phenoxyethanol 0,9%
\set rid rcp_body_lotion
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((select count(distinct region_code) from public.legal_check(:'rid'))::int, 6, 'tra cứu đủ 6 khu vực');
select tests.eq((select status from public.legal_check(:'rid') where region_code = 'EU' and ingredient_id = 'ing_phenoxyethanol'), 'ok', 'EU: phenoxyethanol trong giới hạn');
select tests.eq((select status from public.legal_check(:'rid') where region_code = 'VN' and ingredient_id = 'ing_phenoxyethanol'), 'ok', 'Việt Nam dùng giới hạn ASEAN');
select tests.eq((select status from public.legal_check(:'rid') where region_code = 'KR' and ingredient_id = 'ing_phenoxyethanol'), 'ok', 'Hàn Quốc: có giới hạn đã đối chiếu');
select tests.eq((select status from public.legal_check(:'rid') where region_code = 'US' and ingredient_id = 'ing_phenoxyethanol'), 'no_limit', 'Mỹ: không có danh mục chất bảo quản');
select tests.eq((select status from public.legal_check(:'rid') where region_code = 'CN' and ingredient_id = 'ing_phenoxyethanol'), 'unverified', 'Trung Quốc: cần đối chiếu');

-- Vượt giới hạn Hàn Quốc nhưng không vượt EU: KR báo vượt, gửi duyệt vẫn chỉ xét EU + ASEAN
select public.save_recipe('{"title_vi":"Sữa tắm thử benzoat","category":"body_care","product_type":"rinse_off","contains_water":true,"ph_min":"4.5","ph_max":"5.5",
  "steps":["Trộn đều các pha"],
  "phases":[{"code":"A","items":[{"ingredient_id":"ing_aqua","percentage":"84","is_qs":true},{"ingredient_id":"ing_decyl_glucoside","percentage":"14"},{"ingredient_id":"ing_sodium_benzoate","percentage":"1"},{"ingredient_id":"ing_citric_acid","percentage":"1"}]}]}'::jsonb) ->> 'id' as b \gset
select tests.eq((select status from public.legal_check(:'b') where region_code = 'KR' and ingredient_id = 'ing_sodium_benzoate'), 'exceeds', 'Hàn Quốc: natri benzoat 1% vượt 0,5% tính theo axit');
select tests.eq((select status from public.legal_check(:'b') where region_code = 'EU' and ingredient_id = 'ing_sodium_benzoate'), 'ok', 'EU: rửa trôi 2,5% nên vẫn đạt');
select tests.eq((select count(*) from public.validate_recipe(:'b') where code = 'regulatory_limit')::int, 0, 'kiểm tra khi gửi duyệt không áp giới hạn Hàn Quốc');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (PHÁP LÝ + ĐỘC QUYỀN CHO PREMIUM) ĐẠT'
