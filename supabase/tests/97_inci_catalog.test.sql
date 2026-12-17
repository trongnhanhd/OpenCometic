-- Kiểm thử danh mục INCI tham chiếu (1000 chất phổ biến + chất bị quản lý ở EU, quy định Phụ lục II–VI; ai cũng đọc được, chỉ quản trị viên sửa).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.inci_catalog where origin = 'popular')::int, 1756, 'khách đọc được 1756 chất phổ biến (top 1000 và 756 chất mở rộng)');
select tests.eq((select count(*) from public.inci_catalog where origin = 'eu_regulated')::int, 1016, '1016 chất bị quản lý ở EU ngoài top 1000');
select tests.eq((select count(*) from public.inci_catalog_eu_links l
                  where not exists (select 1 from public.inci_eu_annex_entries e where e.annex = l.annex and e.ref = l.ref))::int, 0, 'liên kết phụ lục đều có mục tương ứng');
select tests.eq((select max_pct from public.inci_catalog_eu_links l join public.inci_eu_annex_entries e using (annex, ref)
                  where l.inci_key = 'phenoxyethanol' and e.annex = 'V'), 1.0::numeric, 'phenoxyethanol tối đa 1% (Phụ lục V/29)');
select tests.eq((select max_pct from public.inci_eu_annex_entries where annex = 'V' and ref = '1' and scope = 'leave_on'), 0.5::numeric, 'natri benzoat 0,5% (axit) cho sản phẩm lưu trên da');
select tests.eq((select count(*) from public.inci_catalog_eu_links where inci_key = 'zincpyrithione' and annex = 'II')::int, 1, 'kẽm pyrithione thuộc Phụ lục II');
select tests.eq((select count(*) from public.inci_catalog where is_fragrance_allergen)::int >= 80, true, 'danh sách dị ứng hương liệu mở rộng theo 2023/1545');
select tests.eq((select inci_name from public.inci_catalog where popularity_rank = 1), 'AQUA'::text, 'AQUA phổ biến nhất');
select tests.eq((select count(distinct popularity_rank) from public.inci_catalog)::int, (select count(*) from public.inci_catalog)::int, 'thứ hạng không trùng');
select tests.eq((select is_fragrance_allergen from public.inci_catalog where inci_key = 'limonene'), true, 'limonene là chất gây dị ứng hương liệu');
select tests.eq((select eu_annex_refs from public.inci_catalog where inci_key = 'phenoxyethanol'), 'V/29'::text, 'phenoxyethanol thuộc phụ lục V/29');
select tests.eq((select count(*) from public.inci_catalog where inci_key = '12hexanediol')::int, 1, '1,2-hexanediol có trong danh mục');
select tests.eq((select count(*) from public.inci_catalog_guides)::int, 0, 'khách không đọc hướng dẫn dùng của danh mục');
select tests.eq((select count(*) from public.inci_eu_annex_entries where annex = 'III' and ref = '61' and max_pct is not null)::int, 0, 'III/61: 0,5% là giới hạn amin bậc hai, không phải nồng độ tối đa');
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
select tests.eq((select count(*) from public.inci_catalog_guides)::int, 0, 'thành viên thường không đọc hướng dẫn dùng');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.inci_catalog_guides)::int, 32, 'premium đọc 32 hướng dẫn dùng');
select tests.eq((select count(*) from public.inci_catalog_guides g
                  where exists (select 1 from public.ingredients i where regexp_replace(lower(i.inci_name), '[^a-z0-9]', '', 'g') = g.inci_key))::int, 0, 'hướng dẫn danh mục không trùng chất trong thư viện');
select tests.eq((select count(*) from public.inci_catalog_guides where inci_key = 'chlorophene')::int, 0, 'clorofen đã chuyển vào thư viện nên không còn ở hướng dẫn danh mục');
select tests.eq((select typical_use_max from public.ingredients where id = 'ing_chlorophene'), 0::numeric, 'clorofen bị cấm: tối đa 0%');
select tests.eq((select count(*) from public.inci_catalog_guides where inci_key = 'cyclomethicone')::int, 0, 'cyclomethicone đã chuyển vào thư viện nên không còn ở hướng dẫn danh mục');
select tests.eq((select typical_use_max from public.ingredients where id = 'ing_cyclomethicone'), 0::numeric, 'cyclomethicone (D4) bị cấm: tối đa 0%');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (DANH MỤC INCI) ĐẠT'
