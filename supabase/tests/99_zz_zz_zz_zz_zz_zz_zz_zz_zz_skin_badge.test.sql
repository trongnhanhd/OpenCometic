-- Huy hiệu hợp da: search_recipes() với làn da của người xem, và recipe_skin_match()
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
\set an '00000000-0000-0000-0000-0000000005b1'
\set pro '00000000-0000-0000-0000-0000000005b2'
begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.act(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when p is null then '{"role":"anon"}' else format('{"sub":"%s","role":"authenticated"}', p) end, true) $$;
create function pg_temp.rows(j jsonb) returns table (n bigint, id text, title text, score integer, warning text) language sql as $$
  select n, i ->> 'id', i ->> 'title_vi', (i ->> 'skin_match_score')::int, i ->> 'skin_warning' from jsonb_array_elements(j -> 'items') with ordinality t (i, n) $$;

-- Đăng mọi công thức mẫu để đủ trường hợp
set local session_replication_role = replica;
update public.recipes set status = 'published' where visibility = 'public' and id in (select recipe_id from public.recipe_items);
set local session_replication_role = origin;
select public.refresh_recipe_facets((select array_agg(id) from public.recipes));

-- Tên trong câu
select tests.eq(public.name_in_sentence('Dầu dừa') || '|' || public.name_in_sentence('Axit salicylic (BHA)') || '|' || public.name_in_sentence('CI 77891'), 'dầu dừa|axit salicylic|CI 77891', 'tên nguyên liệu giữa câu');
select tests.eq(public.first_two('{a}') || '|' || public.first_two('{a,b}') || '|' || public.first_two('{a,b,c,d}'), 'a|a và b|a, b và 2 chất khác', 'liệt kê tên');

-- Khách, chưa chọn làn da
set local role anon;
select pg_temp.act(null);
select tests.eq((select count(*)::int from pg_temp.rows(public.search_recipes(p_limit => 500)) where score is not null or warning is not null), 0, 'chưa có loại da: điểm và cảnh báo là null');
select tests.eq((select array_agg(id order by n) from pg_temp.rows(public.search_recipes(p_sort => 'skin_match', p_limit => 500))),
  (select array_agg(id order by n) from pg_temp.rows(public.search_recipes(p_limit => 500))), 'xếp theo làn da mà chưa có loại da thì xếp theo tên');
select tests.throws($$select public.search_recipes(p_user_skin_type => 'xanh')$$, 'Loại da phải là', 'loại da lạ bị báo lỗi');
select tests.throws($$select public.search_recipes(p_user_skin_type => 'oily', p_user_concerns => '{abc}')$$, 'Không có vấn đề da', 'vấn đề da lạ bị báo lỗi');

-- Có làn da: không lọc bớt, chỉ thêm điểm
select tests.eq((public.search_recipes(p_user_skin_type => 'oily') ->> 'total_count')::int, (select count(*)::int from public.recipe_facets), 'có làn da vẫn đủ công thức');
create temp table m as select * from pg_temp.rows(public.search_recipes(p_user_skin_type => 'oily', p_user_concerns => '{acne}', p_user_avoid_tags => '{essential_oil}', p_sort => 'skin_match', p_limit => 500));
select tests.eq((select bool_and(ok) from (select score is not null and score <= coalesce(lag(score) over (order by n), 100) or score is null and coalesce(lead(score) over (order by n), -1) = -1 as ok from m) x), true, 'hợp da nhất trước, không có điểm xếp cuối');
select tests.eq((select count(*)::int from m join public.recipe_facets f on f.recipe_id = m.id where (f.category in ('hair_care', 'lip_care')) <> (m.score is null)), 0, 'chỉ nhóm tóc và môi không có điểm');
select tests.ok((select bool_and(score <= 40) and count(*) > 0 from m where warning like '%bạn đang tránh tinh dầu%' and score is not null), 'có tinh dầu cần tránh thì tối đa 40 điểm');
select tests.ok(exists (select 1 from m where warning like 'Chứa tinh dầu oải hương%'), 'cảnh báo nêu tên nguyên liệu');
select tests.ok(exists (select 1 from m where warning like '%dầu dừa (4/5), dễ gây bít tắc%'), 'da dầu, mụn: báo chất dễ bít tắc');
select tests.eq((select count(*)::int from pg_temp.rows(public.search_recipes(p_user_skin_type => 'dry', p_limit => 500)) where warning like '%bít tắc%'), 0, 'da khô, không tránh gì: không báo bít tắc');
select tests.ok(exists (select 1 from pg_temp.rows(public.search_recipes(p_user_skin_type => 'sensitive', p_limit => 500)) where warning like 'Chứa tinh dầu oải hương, lưu ý cho da nhạy cảm'), 'da nhạy cảm: nhắc tinh dầu');
-- Dưới 50 điểm thì luôn có lý do
select tests.eq((select count(*)::int from unnest(array['dry', 'oily', 'combination', 'normal', 'sensitive']) t (code)
  cross join lateral pg_temp.rows(public.search_recipes(p_user_skin_type => t.code, p_limit => 500)) x where x.score < 50 and x.warning is null), 0, 'không khuyên dùng thì luôn nêu lý do');
select tests.eq((select warning from pg_temp.rows(public.search_recipes(p_user_skin_type => 'dry', p_limit => 500)) where title = 'Mặt nạ bột đất sét kaolin'), 'Bị trừ điểm vì hút dầu (đất sét)', 'không trúng cảnh báo nào: nêu điều bị trừ nhiều nhất');
-- Trang nào cũng cho cùng điểm, dù xếp kiểu gì
select tests.eq((select count(*)::int from (select id, score, warning from pg_temp.rows(public.search_recipes(p_user_skin_type => 'oily', p_user_concerns => '{acne}', p_user_avoid_tags => '{essential_oil}', p_limit => 500)) except select id, score, warning from m) x), 0, 'xếp theo tên cho cùng điểm');
select tests.eq((select array_agg(id order by n) from pg_temp.rows(public.search_recipes(p_user_skin_type => 'oily', p_user_concerns => '{acne}', p_user_avoid_tags => '{essential_oil}', p_sort => 'skin_match', p_limit => 5, p_offset => 5))),
  (select array_agg(id order by n) from m where n between 6 and 10), 'phân trang khi xếp theo làn da');
reset role;

select set_config('request.jwt.claims', '', true);
-- Trùng với điểm trên trang công thức (profile_recipe_fit), qua nhiều hồ sơ
insert into auth.users (id, email, raw_user_meta_data) values (:'an', 'sb1@test', '{"display_name":"An"}'), (:'pro', 'sb2@test', '{"display_name":"Pro"}');
update public.profiles set premium_until = now() + interval '1 day' where id = :'pro';
set local session_replication_role = replica;
insert into public.skin_profiles (user_id, name, skin_type, sensitivity, concerns, avoid_ingredients, preferences, pregnant_or_nursing) values
  (:'an', 'a', 'oily', 'low', '{acne,oiliness}', '{fragrance}', '{}', false), (:'an', 'b', 'dry', 'high', '{dehydration,aging}', '{}', '{vegan}', false),
  (:'an', 'c', 'combination', 'medium', '{dark_spots}', '{tree_nut}', '{}', true), (:'an', 'd', 'sensitive', 'high', '{}', '{glycerin}', '{}', false),
  (:'an', 'e', 'normal', 'low', '{}', '{}', '{}', false);
set local session_replication_role = origin;
set local role authenticated;
select pg_temp.act(:'an');
select tests.eq((select count(*)::int from public.skin_profiles p
  cross join lateral public.recipe_skin_match(array(select recipe_id from public.recipe_facets), p.skin_type, p.concerns,
    p.avoid_ingredients || case when 'vegan' = any (p.preferences) then '{animal}' else '{}'::text[] end || case when p.pregnant_or_nursing then '{retinoid}' else '{}'::text[] end, p.sensitivity) m
  left join lateral public.profile_recipe_fit(m.recipe_id, p.id) f on true
  where m.score is distinct from f.score), 0, 'huy hiệu trùng điểm trên trang công thức');
select tests.eq((select count(distinct (p.id, m.score))::int > 20 from public.skin_profiles p cross join lateral public.recipe_skin_match(array(select recipe_id from public.recipe_facets), p.skin_type, p.concerns) m), true, 'điểm có khác nhau giữa công thức');
reset role;

-- Công thức Pro và công thức chưa đăng
select f.recipe_id as p from public.recipe_facets f join public.recipe_items ri using (recipe_id) join public.ingredients i on i.id = ri.ingredient_id
 where i.name_vi = 'Tinh dầu oải hương' and f.category not in ('hair_care', 'lip_care') order by 1 limit 1 \gset
set local session_replication_role = replica;
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS', author_id = null where id = :'p';
set local session_replication_role = origin;
set local role anon;
select pg_temp.act(null);
select tests.eq((select warning from public.recipe_skin_match(array[:'p'], 'dry', '{}', '{essential_oil}')), 'Có tinh dầu, bạn đang tránh', 'Pro đang khoá: báo loại chất, không nêu tên');
select tests.eq((select warning from public.recipe_skin_match(array[:'p'], 'dry', '{}', '{oải hương}')), 'Chưa đối chiếu được tên chất bạn tự ghi', 'Pro đang khoá: không dò được từng tên');
select tests.eq((select m.score from public.recipe_skin_match(array[:'p'], 'dry', '{}', '{oải hương}') m), (select m.score from public.recipe_skin_match(array[:'p'], 'dry') m), 'điểm cũng không để lộ tên');
reset role;
set local role authenticated;
select pg_temp.act(:'pro');
select tests.eq((select warning from public.recipe_skin_match(array[:'p'], 'dry', '{}', '{oải hương}')), 'Chứa tinh dầu oải hương, bạn đang tránh oải hương', 'hội viên Pro thấy đủ');
reset role;
select set_config('request.jwt.claims', '', true);
set local session_replication_role = replica;
update public.recipes set status = 'draft' where id = :'p';
set local session_replication_role = origin;
set local role anon;
select tests.eq((select count(*)::int from public.recipe_skin_match(array[:'p'], 'dry')), 0, 'công thức chưa đăng thì không chấm');
rollback;
\o
\echo 'OK skin_badge'
