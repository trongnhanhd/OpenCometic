-- search_recipes(), quyền đọc công thức Pro theo hạn gói, và Top 10 nguyên liệu dựng sẵn.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
\set c1 '''00000000-0000-0000-0000-0000000000c1'''

reset role;
select set_config('request.jwt.claims', '', false);
create function pg_temp.ids(j jsonb) returns text[] language sql as $$
  select coalesce(array_agg(i ->> 'id' order by n), '{}') from jsonb_array_elements(j -> 'items') with ordinality t (i, n)
$$;
create function pg_temp.total(j jsonb) returns integer language sql as $$ select (j ->> 'total_count')::int $$;

-- ---------------------------------------------------------------- tìm và lọc (vai khách)
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq(pg_temp.total(public.search_recipes()), (select count(*)::int from public.recipe_facets), 'không lọc: đếm đủ công thức đang đăng');
select tests.eq(pg_temp.ids(public.search_recipes(p_limit => 500)), (select array_agg(recipe_id order by title_vi, recipe_id) from public.recipe_facets), 'mặc định xếp theo tên');
select tests.eq(pg_temp.ids(public.search_recipes(p_limit => 3, p_offset => 2)), (select array_agg(recipe_id order by title_vi, recipe_id) from (select * from public.recipe_facets order by title_vi, recipe_id limit 3 offset 2) x), 'phân trang');
select tests.eq(public.search_recipes(p_offset => 100000), jsonb_build_object('items', '[]'::jsonb, 'total_count', (select count(*) from public.recipe_facets)), 'trang vượt quá cuối vẫn có tổng đúng');
select tests.eq(pg_temp.ids(public.search_recipes(p_sort => 'rating', p_limit => 500)),
  (select array_agg(recipe_id order by rating_avg desc nulls last, rating_count desc, title_vi, recipe_id) from public.recipe_facets), 'xếp theo điểm, chưa đánh giá xếp cuối');
select tests.eq(pg_temp.total(public.search_recipes(p_category => 'face_care', p_difficulty => 'beginner', p_region => '{VN,EU}', p_tags => '{vegan}', p_is_pro => false)),
  (select count(*)::int from public.recipe_facets where category = 'face_care' and difficulty = 'beginner' and target_regions @> '{VN,EU}' and tags @> '{vegan}' and not is_pro), 'kết hợp mọi điều kiện');
select tests.ok(pg_temp.total(public.search_recipes(p_search => 'duong')) > 0, 'gõ không dấu vẫn tìm ra');
select tests.eq(pg_temp.ids(public.search_recipes(p_search => 'DƯỠNG', p_limit => 500)), pg_temp.ids(public.search_recipes(p_search => normalize('dưỡng', nfd), p_limit => 500)), 'chữ hoa, dấu tổ hợp cho cùng kết quả');
select tests.eq(pg_temp.total(public.search_recipes(p_search => ' %_ ')), (select count(*)::int from public.recipe_facets), 'chỉ có ký tự đặc biệt thì như không tìm');
select tests.eq(public.search_patterns('Lô hội 50%'), '{"%lo hoi 50%","%nha dam 50%"}'::text[], 'thêm tên gọi khác, bỏ ký tự đặc biệt');
select tests.eq((select array_agg(distinct k order by k) from jsonb_array_elements(public.search_recipes() -> 'items') i, jsonb_object_keys(i) k),
  '{allergen_flags,category,description_vi,difficulty,id,is_pro,make_count,product_type,rating_avg,rating_count,skin_match_score,skin_score,skin_types,skin_verdict,skin_warning,slug,tags,target_regions,title_en,title_vi}'::text[], 'chỉ trả các trường của thẻ');

-- Hợp loại da: từ 50 điểm, xếp điểm cao trước, trùng với recipes_for_skin
select tests.eq(pg_temp.ids(public.search_recipes(p_skin_type => s, p_limit => 500)),
  (select coalesce(array_agg(x.recipe_id order by x.score desc, f.title_vi, x.recipe_id), '{}') from public.recipes_for_skin(s, 200) x join public.recipe_facets f using (recipe_id) where x.score >= 50), 'hợp da: ' || s)
  from unnest(array['dry', 'oily', 'combination', 'normal', 'sensitive']) s;
select tests.eq(pg_temp.total(public.search_recipes(p_skin_type => 'dry', p_category => 'hair_care')), 0, 'nhóm tóc không chấm điểm da');
select tests.throws($$select public.search_recipes(p_sort => 'x')$$, 'p_sort', 'cách xếp lạ bị báo lỗi');
select tests.throws($$select public.search_recipes(p_skin_type => 'x')$$, 'p_skin_type', 'loại da lạ bị báo lỗi');
select tests.eq((select prosecdef from pg_proc where proname = 'search_recipes'), false, 'chạy bằng quyền người gọi');
reset role;

-- ---------------------------------------------------------------- công thức Pro
begin;
select id as p from public.recipes where status = 'published' and visibility = 'public'
   and id in (select recipe_id from public.recipe_items) and id in (select recipe_id from public.recipe_steps) order by id limit 1 \gset
select id as f from public.recipes where status = 'published' and visibility = 'public'
   and id <> :'p' and id in (select recipe_id from public.recipe_items) and id in (select recipe_id from public.recipe_steps) order by id limit 1 \gset
set local session_replication_role = replica;
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS', author_id = null where id = :'p';
insert into public.recipe_equipment (recipe_id, equipment_id) select :'p', id from public.equipment order by id limit 1 on conflict do nothing;
update public.profiles set premium_until = null where id = :c1;
set local session_replication_role = origin;
select public.refresh_recipe_facets(array[:'p']);
create function pg_temp.seen(p_id text) returns text language sql as $$
  select concat_ws('/', (select count(*) > 0 from public.recipe_phases where recipe_id = p_id), (select count(*) > 0 from public.recipe_items where recipe_id = p_id),
                        (select count(*) > 0 from public.recipe_steps where recipe_id = p_id), (select count(*) > 0 from public.recipe_equipment where recipe_id = p_id))
$$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.eq(pg_temp.seen(:'p'), 'f/f/f/f', 'khách không đọc được chi tiết công thức Pro');
select tests.ok(pg_temp.seen(:'f') like 't/t/t/%', 'khách đọc được chi tiết công thức mở');
select tests.ok(:'p' = any (pg_temp.ids(public.search_recipes(p_is_pro => true, p_limit => 500))), 'thẻ công thức Pro vẫn hiện khi tìm');
select tests.ok(not :'p' = any (pg_temp.ids(public.search_recipes(p_is_pro => false, p_limit => 500))), 'lọc công thức mở không lẫn công thức Pro');

set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :c1), true);
select tests.eq(pg_temp.seen(:'p'), 'f/f/f/f', 'thành viên chưa có gói không đọc được');
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set premium_until = now() - interval '1 minute' where id = :c1;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :c1), true);
select tests.eq(pg_temp.seen(:'p'), 'f/f/f/f', 'gói hết hạn thì không đọc được nữa');
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set premium_until = now() + interval '1 day' where id = :c1;
set local role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :c1), true);
select tests.eq(pg_temp.seen(:'p'), 't/t/t/t', 'gói còn hạn đọc được đủ');
rollback;

-- ---------------------------------------------------------------- Top 10 nguyên liệu
create function pg_temp.top_drift() returns bigint language sql as $$
  select count(*) from ((table public.top_ingredients_live except table public.mv_top_ingredients)
                        union all (table public.mv_top_ingredients except table public.top_ingredients_live)) x
$$;
select tests.eq(pg_temp.top_drift(), 0::bigint, 'bảng Top 10 khớp số đếm sau mọi kiểm thử trước');
select tests.eq((select array_agg(rank order by rank) from public.mv_top_ingredients), (select array_agg(g) from generate_series(1, 10) g), 'đủ hạng 1 đến 10');
begin;
select ingredient_id as top from public.mv_top_ingredients where rank = 1 \gset
delete from public.recipe_items where ingredient_id = :'top';
set constraints all immediate;
select tests.ok(not exists (select 1 from public.mv_top_ingredients where ingredient_id = :'top'), 'không công thức nào dùng nữa thì rời bảng');
select tests.eq(pg_temp.top_drift(), 0::bigint, 'bảng tự cập nhật khi thành phần đổi');
select ingredient_id as top from public.mv_top_ingredients where rank = 1 \gset
update public.ingredients set name_vi = 'Tên mới' where id = :'top';
select tests.eq((select name_vi from public.mv_top_ingredients where rank = 1), 'Tên mới', 'đổi tên nguyên liệu thì bảng đổi theo');
rollback;
select tests.eq(pg_temp.top_drift(), 0::bigint, 'huỷ giao dịch thì bảng về như cũ');

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*) from public.mv_top_ingredients), 10::bigint, 'khách đọc được Top 10');
select tests.throws('refresh materialized view public.mv_top_ingredients', 'must be owner', 'khách không tự làm mới được');
select tests.throws('table public.top_ingredients_live', 'permission denied', 'khách không đọc bản tính trực tiếp');
reset role;
select set_config('request.jwt.claims', '', false);
\o
\echo 'TẤT CẢ KIỂM THỬ (TÌM CÔNG THỨC, QUYỀN PRO, TOP NGUYÊN LIỆU) ĐẠT'
