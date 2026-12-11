-- Kiểm thử danh mục INCI tham chiếu (~1000 chất phổ biến, ai cũng đọc được, chỉ quản trị viên sửa).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.inci_catalog)::int, 1000, 'khách đọc được 1000 chất trong danh mục');
select tests.eq((select inci_name from public.inci_catalog where popularity_rank = 1), 'AQUA'::text, 'AQUA phổ biến nhất');
select tests.eq((select count(distinct popularity_rank) from public.inci_catalog)::int, 1000, 'thứ hạng không trùng');
select tests.eq((select is_fragrance_allergen from public.inci_catalog where inci_key = 'limonene'), true, 'limonene là chất gây dị ứng hương liệu');
select tests.eq((select count(*) from public.inci_catalog where is_fragrance_allergen)::int, 23, '23 chất dị ứng hương liệu');
select tests.eq((select eu_annex_refs from public.inci_catalog where inci_key = 'phenoxyethanol'), 'V/29'::text, 'phenoxyethanol thuộc phụ lục V/29');
select tests.eq((select count(*) from public.inci_catalog where inci_key = '12hexanediol')::int, 1, '1,2-hexanediol có trong danh mục');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
do $$ begin
  begin
    update public.inci_catalog set inci_name = 'X' where inci_key = 'aqua';
  exception when others then null;
  end;
end $$;
select tests.eq((select inci_name from public.inci_catalog where inci_key = 'aqua'), 'AQUA'::text, 'thành viên thường không sửa được danh mục');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (DANH MỤC INCI) ĐẠT'
