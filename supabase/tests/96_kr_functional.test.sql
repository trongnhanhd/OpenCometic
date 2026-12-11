-- Kiểm thử danh mục mỹ phẩm chức năng Hàn Quốc (chỉ premium đọc).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.kr_functional_actives)::int, 0, 'khách không đọc danh mục chức năng Hàn Quốc');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.kr_functional_actives)::int, 0, 'thành viên thường không đọc danh mục');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.kr_functional_actives where category = 'uv')::int, 27, '27 chất lọc UV');
select tests.eq((select count(*) from public.kr_functional_actives where category = 'whitening')::int, 9, '9 hoạt chất làm trắng');
select tests.eq((select count(*) from public.kr_functional_actives where category = 'wrinkle')::int, 4, '4 hoạt chất chống nhăn');
select tests.eq((select max_value from public.kr_functional_actives where id = 'kr_wr_adenosine'), 0.04::numeric, 'adenosine 0,04%');
select tests.eq((select max_value from public.kr_functional_actives where id = 'kr_uv_zno'), 25::numeric, 'kẽm oxit tối đa 25%');
select tests.eq((select count(*) from public.kr_functional_actives k where k.ingredient_id is not null
                  and not exists (select 1 from public.ingredients i where i.id = k.ingredient_id))::int, 0, 'ingredient_id đều có trong thư viện');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (MỸ PHẨM CHỨC NĂNG HÀN QUỐC) ĐẠT'
