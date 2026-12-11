-- Kiểm thử quyền đọc dữ liệu tối ưu nguyên liệu (chỉ premium).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.ingredient_effect_ranges)::int, 0, 'khách không đọc khoảng tối ưu');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ingredient_guides)::int, 0, 'thành viên thường không đọc hướng dẫn nguyên liệu');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok((select count(*) from public.ingredient_effect_ranges where ingredient_id = 'ing_niacinamide') >= 4, 'thành viên premium đọc được khoảng tối ưu niacinamide');
select tests.eq((select ph_max from public.ingredient_guides where ingredient_id = 'ing_sodium_benzoate'), 5.5::numeric, 'natri benzoat cần pH ≤ 5,5');
select tests.eq((select count(*) from public.ingredients i where i.status = 'approved'
                   and not exists (select 1 from public.ingredient_guides g where g.ingredient_id = i.id))::int, 0,
                'mọi nguyên liệu đã duyệt đều có hướng dẫn');
select tests.eq((select count(*) from public.ingredient_guides g
                  where exists (select 1 from unnest(g.pairs_with) p where not exists (select 1 from public.ingredients i where i.id = p)))::int, 0,
                'chất kết hợp đều có trong thư viện');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (HƯỚNG DẪN NGUYÊN LIỆU) ĐẠT'
