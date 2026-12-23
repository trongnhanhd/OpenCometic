-- Khách chỉ đọc được phần giới thiệu công thức: không có tỷ lệ, ghi chú, nhiệt độ pha và lời các bước.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);

select tests.ok((select count(*) > 0 from (select ingredient_id, phase_code, position, is_qs from public.recipe_items) x), 'khách xem được tên nguyên liệu của công thức đang đăng');
select tests.ok((select count(*) > 0 from (select step_no from public.recipe_steps) x), 'khách biết công thức có bao nhiêu bước');
select tests.throws('select percentage from public.recipe_items limit 1', 'permission denied', 'khách không đọc được tỷ lệ');
select tests.throws('select id from public.recipe_items where percentage > 50', 'permission denied', 'khách không lọc theo tỷ lệ để dò số');
select tests.throws('select note from public.recipe_items limit 1', 'permission denied', 'khách không đọc được ghi chú nguyên liệu');
select tests.throws('select text_vi from public.recipe_steps limit 1', 'permission denied', 'khách không đọc được lời các bước');
select tests.throws('select temp_min from public.recipe_phases limit 1', 'permission denied', 'khách không đọc được nhiệt độ pha');
select tests.throws($$select * from public.validate_recipe('rcp_x')$$, 'permission denied', 'khách không gọi được kiểm tra tự động');

reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.ok((select count(*) > 0 from public.recipe_items where percentage > 0), 'thành viên vẫn đọc được tỷ lệ');
select tests.ok((select count(*) > 0 from public.recipe_steps where text_vi <> ''), 'thành viên vẫn đọc được các bước');

reset role;
select set_config('request.jwt.claims', '', false);
