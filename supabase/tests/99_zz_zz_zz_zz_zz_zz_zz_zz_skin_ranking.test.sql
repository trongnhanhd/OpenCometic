-- Kiểm thử xếp hạng nguyên liệu và gợi ý công thức theo làn da: dữ liệu suy ra, luật cộng trừ điểm, chất cần tránh, RLS, pháp lý Việt Nam.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
begin;
\set an   00000000-0000-0000-0000-0000000b0f01
\set binh 00000000-0000-0000-0000-0000000b0f02
\set pro  00000000-0000-0000-0000-0000000b0f03
select set_config('request.jwt.claims', '', false);
create function pg_temp.act(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, false) $$;

-- Dữ liệu suy ra -----------------------------------------------------------
select tests.eq((select comedogenic_rating::int from public.ingredients where id = 'ing_coconut'), 4, 'dầu dừa bít tắc 4/5');
select tests.eq((select comedogenic_rating::int from public.ingredients where inci_name = 'Glycerin'), 0, 'glycerin: đo được 0/5');
select tests.eq((select comedogenic_rating::int from public.ingredients where inci_name = 'Oleyl Alcohol'), 4, 'oleyl alcohol: sửa theo hai phép đo');
select tests.ok((select count(*) >= 190 from public.ingredient_skin_traits where comedogenic is not null), 'gần 200 nguyên liệu có chỉ số bít tắc');
select tests.eq((select count(*)::int from public.ingredient_skin_traits where comedogenic is not null and comedogenic_note is null), 0, 'số nào cũng ghi nguồn');

-- Ước tính theo nhóm hoá học
select tests.eq((select count(*)::int from public.comedogenic_classes c full join (
    select public.comedogenic_class(i.inci_name, i.functions, i.phase_hint) as code, count(*)::int as n, min(t.comedogenic) as low, max(t.comedogenic) as high,
           floor(percentile_cont(0.5) within group (order by t.comedogenic) + 0.5)::int as grade
      from public.ingredients i join public.ingredient_skin_traits t on t.ingredient_id = i.id
     where t.comedogenic is not null and t.comedogenic_note not like 'Theo bảng%' group by 1
    having count(*) >= 3 or (count(*) = 2 and max(t.comedogenic) - min(t.comedogenic) <= 1)) m using (code)
  where code is not null and (c.grade, c.low, c.high, c.measured) is distinct from (m.grade, m.low, m.high, m.n)), 0, 'bảng nhóm khớp trung vị và khoảng của các chất đã đo');
select tests.eq((select count(*)::int from public.ingredients i join public.ingredient_skin_traits t on t.ingredient_id = i.id
  where t.comedogenic is not null and (i.comedogenic_rating is distinct from t.comedogenic or i.comedogenic_basis = 'estimate')), 0, 'có số đo thì không dùng ước tính');
select tests.eq((select comedogenic_rating || comedogenic_basis from public.ingredients where id = 'ing_niacinamide'), '0estimate', 'niacinamide: ước tính 0/5');
select tests.eq((select comedogenic_rating is null and comedogenic_basis is null from public.ingredients where id = 'ing_lavender_oil'), true, 'tinh dầu không có nhóm đã đo thì để trống');
select tests.ok((select count(*) filter (where comedogenic_rating is not null) >= 0.65 * count(*) from public.ingredients), 'phần lớn thư viện có số liệu');
select tests.eq((select reason_vi like 'Ước tính %' and comedogenic_basis = 'estimate' from public.rank_ingredients_for_skin('oily', null, null, null, 1, 0, null, '{ing_niacinamide}')), true, 'lý do ghi rõ là ước tính');
update public.ingredients set phase_hint = 'oil', functions = '{emollient}', inci_name = 'Thu Nghiem Seed Oil' where id = 'ing_niacinamide';
select tests.eq((select comedogenic_rating || comedogenic_note from public.ingredients where id = 'ing_niacinamide'), '2Theo nhóm dầu, bơ và mỡ tự nhiên: 23 chất đã đo, từ 0 đến 4/5', 'đổi tên và pha thì ước tính lại');
update public.ingredients set phase_hint = 'water', functions = '{active}', inci_name = 'Niacinamide' where id = 'ing_niacinamide';
select tests.eq((select irritation_risk::int from public.ingredients where id = 'ing_glycerin'), 0, 'glycerin không kích ứng');
select tests.eq((select irritation_risk is null and skin_type_scores is null from public.ingredients where id = 'ing_xanthan'), true, 'chưa ghi nhận đặc tính nào thì để trống');
select tests.eq((select irritation_risk::int from public.ingredients where id = 'ing_retinol'), 5, 'retinol kích ứng 5/5');
select tests.eq((select skin_benefits from public.ingredients where id = 'ing_niacinamide'), array['brightening', 'hydration', 'oil_control'], 'công dụng của niacinamide');
select tests.eq((select (skin_type_scores ->> 'oily')::numeric > (skin_type_scores ->> 'dry')::numeric from public.ingredients where id = 'ing_kaolin'), true, 'đất sét hợp da dầu hơn da khô');
select tests.eq((select count(*)::int from public.ingredients i join public.ingredient_skin_traits t on t.ingredient_id = i.id
  where ('fragrance' = any(i.functions) or 'fragrance' = any(i.allergens)) and not t.traits && array['fragrance', 'essential_oil']), 0, 'mọi chất thơm đều có đặc tính hương liệu hoặc tinh dầu');
select tests.eq((select public.refresh_ingredient_skin()), 0, 'nguyên liệu do seed nạp đã được tự tính');
select tests.throws($$update public.ingredients set skin_type_scores = '{"oily": 11}' where id = 'ing_glycerin'$$, 'skin_type_scores_check', 'không nhận điểm gốc sai');
select tests.throws($$update public.ingredients set skin_benefits = array['chua_benh'] where id = 'ing_glycerin'$$, 'skin_benefits_check', 'không nhận công dụng lạ');
update public.ingredient_skin_traits set comedogenic = 5 where ingredient_id = 'ing_jojoba';
select tests.eq((select comedogenic_rating::int from public.ingredients where id = 'ing_jojoba'), 5, 'đổi dữ liệu gốc thì cột tự cập nhật');
update public.ingredient_skin_traits set comedogenic = 0 where ingredient_id = 'ing_jojoba';

-- Xếp hạng nguyên liệu -----------------------------------------------------
create function pg_temp.r(p_id text, p_skin text, p_concerns text[] default null, p_avoid text[] default null)
returns table (score integer, flagged boolean, by_tags text, reason text) language sql as $$
  select g.match_score, g.is_flagged, array_to_string(g.flagged_by, ','), g.reason_vi
    from generate_series(0, 4500, 500) o cross join lateral public.rank_ingredients_for_skin(p_skin, p_concerns, p_avoid, null, 500, o) g where g.ingredient_id = p_id $$;
select tests.eq((select bool_and(match_score between 0 and 100) from public.rank_ingredients_for_skin('oily', '{acne}', null, null, 500)), true, 'điểm từ 0 đến 100');
select tests.eq((select bool_and(ok) from (select match_score <= lag(match_score, 1, 100) over (order by o) as ok
  from public.rank_ingredients_for_skin('oily', '{acne}', null, null, 500) with ordinality
       as g(a, b, c, d, e, f, h, match_score, i, j, k, l, m, o)) x), true, 'điểm giảm dần');
select tests.eq((select score from pg_temp.r('ing_niacinamide', 'oily', '{oiliness}')) - (select score from pg_temp.r('ing_niacinamide', 'oily')), 10, 'đúng vấn đề da được cộng 10');
select tests.eq((select score from pg_temp.r('ing_niacinamide', 'oily', '{oil_control}')), (select score from pg_temp.r('ing_niacinamide', 'oily', '{oiliness}')), 'nhận cả mã công dụng');
select tests.eq((select score from pg_temp.r('ing_ipm', 'dry')) - (select score from pg_temp.r('ing_ipm', 'dry', '{acne}')), 45, 'có mụn: trừ nặng chất bít tắc 5/5');
select tests.eq((select score < 20 from pg_temp.r('ing_coconut', 'oily')), true, 'dầu dừa không hợp da dầu');
select tests.eq((select score = 0 from pg_temp.r('ing_lavender_oil', 'sensitive')), true, 'tinh dầu không hợp da nhạy cảm');
select tests.eq((select reason like 'Dễ gây bít tắc lỗ chân lông (4/5)%' from pg_temp.r('ing_coconut', 'oily')), true, 'có lý do');
select tests.eq((select flagged and score <= 10 and by_tags = 'tinh dầu' from pg_temp.r('ing_tea_tree_oil', 'oily', '{acne}', '{Tinh dầu}')), true, 'trùng chất cần tránh thì gắn cờ và tụt cuối');
select tests.eq((select by_tags from pg_temp.r('ing_tea_tree_oil', 'oily', null, '{hương liệu}')), 'hương liệu', 'tinh dầu cũng là chất thơm');
select tests.eq((select by_tags from pg_temp.r('ing_alcohol_denat', 'oily', null, '{cồn khô}')), 'cồn khô', 'nhận cồn khô');
select tests.eq((select flagged from pg_temp.r('ing_cetyl_alcohol', 'oily', null, '{cồn khô}')), false, 'cồn béo không phải cồn khô');
select tests.eq((select by_tags from pg_temp.r('ing_shea', 'dry', null, '{bơ}')), 'bơ', 'chất tự ghi: khớp theo từ');
select tests.eq((select flagged from pg_temp.r('ing_glycerin', 'dry', null, '{"", "  ", "%"}')), false, 'chất cần tránh trống hoặc ký tự lạ không khớp bừa');
select tests.eq((select count(*)::int from public.rank_ingredients_for_skin('dry', null, null, 'dầu nền', 500) where not functions && array['emollient', 'butter']), 0, 'lọc dầu nền');
select tests.eq((select count(*)::int from generate_series(0, 4500, 500) o cross join lateral public.rank_ingredients_for_skin('dry', null, null, null, 500, o) g
  join public.ingredients i on i.id = g.ingredient_id where i.typical_use_max = 0 or i.status <> 'approved'), 0, 'không xếp hạng chất bị cấm hoặc chưa duyệt');
select tests.throws($$select * from public.rank_ingredients_for_skin('dầu')$$, 'Loại da phải là', 'loại da sai');
select tests.throws($$select * from public.rank_ingredients_for_skin('oily', '{ung_thu}')$$, 'Không có vấn đề da', 'vấn đề da sai');
select tests.throws($$select * from public.rank_ingredients_for_skin('oily', null, null, 'xyz')$$, 'Không có nhóm chức năng', 'nhóm sai');
select tests.throws($$select * from public.rank_ingredients_for_skin()$$, 'Hãy chọn loại da', 'khách chưa có hồ sơ');

-- Độ nhạy cảm, chấm riêng vài chất, xem chất nên tránh
select tests.eq((select match_score from public.rank_ingredients_for_skin('oily', null, null, null, 5, 0, null, '{ing_niacinamide}')), (select score from pg_temp.r('ing_niacinamide', 'oily')), 'chấm riêng một chất cho cùng điểm');
select tests.eq((select array_agg(match_score order by o) from unnest(array['low', 'medium', 'high']) with ordinality s(s, o)
  cross join lateral public.rank_ingredients_for_skin('normal', null, null, null, 1, 0, s.s, '{ing_retinol}') g)
  = (select array_agg(match_score order by match_score desc) from unnest(array['low', 'medium', 'high']) s
  cross join lateral public.rank_ingredients_for_skin('normal', null, null, null, 1, 0, s, '{ing_retinol}') g), true, 'da càng nhạy, retinol càng thấp điểm');
select tests.eq((select bool_and(match_score <= 10) from public.rank_ingredients_for_skin('oily', '{acne}', '{hương liệu}', null, 20, 0, null, null, true)), true, 'xem từ dưới lên ra chất nên tránh');
select tests.eq((select is_flagged from public.rank_ingredients_for_skin('oily', null, '{tinh dầu, "không có chất này"}', null, 1, 0, null, '{ing_lavender_oil}')), true, 'có chất tự ghi vẫn khớp theo mã');
select tests.throws($$select * from public.rank_ingredients_for_skin('oily', p_sensitivity => 'rất nhạy')$$, 'Độ nhạy cảm phải là', 'độ nhạy sai');

-- Nguồn gốc động vật
select tests.eq((select array_to_string(flagged_by, ',') from public.rank_ingredients_for_skin('dry', null, '{animal}', null, 1, 0, null, '{ing_beeswax}')), 'nguồn gốc động vật', 'sáp ong bị gắn cờ');
select tests.eq((select is_flagged from public.rank_ingredients_for_skin('dry', null, '{Nguồn gốc động vật}', null, 1, 0, null, '{ing_shea}')), false, 'bơ hạt mỡ thì không');
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('dry', null, '{animal}', 24) g join public.recipe_items ri on ri.recipe_id = g.recipe_id
  join public.ingredients i on i.id = ri.ingredient_id where not i.is_vegan), 0, 'công thức gợi ý không có chất gốc động vật');

-- Hồ sơ da và RLS ----------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  (:'an', 'sk1@test', '{"display_name":"An"}'), (:'binh', 'sk2@test', '{"display_name":"Bình"}'), (:'pro', 'sk3@test', '{"display_name":"Pro"}');
update public.profiles set premium_until = now() + interval '1 day' where id = :'pro';
set local role authenticated;
select pg_temp.act(:'an');
select public.save_user_skin_profile('dry', '{acne}', '{tinh dầu}');
select public.save_user_skin_profile('oily');
select tests.eq((select count(*)::int from public.user_skin_profiles where skin_type = 'oily' and concerns = '{acne}'), 1, 'lưu lần hai là sửa, giữ phần không truyền');
select tests.throws($$select public.save_user_skin_profile('xanh')$$, 'skin_type_check', 'loại da sai không lưu được');
select tests.eq((select count(*)::int from public.skin_profiles where is_default and avoid_ingredients = '{tinh dầu}'), 1, 'lưu vào đúng hồ sơ da đang dùng');
select tests.eq((select bool_or(is_flagged) from public.rank_ingredients_for_skin(null, null, null, 'fragrance', 500)), true, 'tự lấy hồ sơ của người đăng nhập');
select tests.eq((select count(*)::int from (select ingredient_id, match_score from public.rank_ingredients_for_skin(null, null, null, null, 500)
  except select ingredient_id, match_score from public.rank_ingredients_for_skin('oily', '{acne}', '{tinh dầu}', null, 500)) x), 0, 'hồ sơ cho cùng kết quả với tham số');
select public.save_user_skin_profile('oily', null, '{glycerin}');
select tests.eq((select bool_and(f.score <= 40 and 'Có chất bạn cần tránh: glycerin' = any(f.conflicts)) from public.recipes r
  cross join lateral public.profile_recipe_fit(r.id, (select id from public.user_skin_profiles)) f
  where r.status = 'published' and exists (select 1 from public.recipe_items ri where ri.recipe_id = r.id and ri.ingredient_id = 'ing_glycerin')), true, 'trang công thức cũng báo chất cần tránh');
select public.save_user_skin_profile('oily', null, '{tinh dầu}');
select pg_temp.act(:'binh');
select tests.eq((select count(*)::int from public.user_skin_profiles), 0, 'không thấy hồ sơ của người khác');
update public.skin_profiles set skin_type = 'dry';
select tests.throws($$update public.user_skin_profiles set skin_type = 'dry'$$, 'permission denied', 'khung nhìn chỉ đọc');
select tests.throws(format($$insert into public.skin_profiles (user_id, name, skin_type) values (%L, 'x', 'dry')$$, :'an'), 'permission denied', 'không ghi hộ người khác');
select tests.throws($$select * from public.recommend_recipes_for_skin()$$, 'Hãy chọn loại da', 'chưa có hồ sơ');
reset role;
select tests.eq((select skin_type from public.skin_profiles where user_id = :'an'), 'oily', 'người khác không sửa được');
set local role anon;
select tests.throws($$select * from public.user_skin_profiles$$, 'permission denied', 'khách không đọc được hồ sơ');
select tests.throws($$select public.save_user_skin_profile('dry')$$, 'permission denied', 'khách không lưu được hồ sơ');
select tests.eq((select count(*)::int from public.rank_ingredients_for_skin('dry')), 50, 'khách vẫn xem được xếp hạng');

-- Gợi ý công thức ----------------------------------------------------------
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('oily', '{acne}')), 6, 'mặc định 6 công thức');
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('dry', null, '{tinh dầu, glycerin}', 24) g join public.recipe_items ri on ri.recipe_id = g.recipe_id
  join public.ingredient_skin_traits t on t.ingredient_id = ri.ingredient_id where 'essential_oil' = any(t.traits) or t.ingredient_id = 'ing_glycerin'), 0, 'bỏ công thức có chất cần tránh');
create temp table pick as select * from public.recommend_recipes_for_skin('oily', '{acne}') with ordinality as g(id, slug, title_vi, category, product_type, visibility, score, verdict, matched, reason, n);
select tests.eq((select bool_and('VN' = any(s.suggest) or s.confirmed_at is not null) from public.recipe_legal_states(array(select id from pick)) s), true, 'công thức gợi ý đạt pháp lý Việt Nam');
select id as top_id from pick where n = 1 \gset
alter table public.recipe_items disable trigger user;
alter table public.recipes disable trigger user;
-- Vượt giới hạn phenoxyethanol 1% của Việt Nam
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
  select :'top_id', min(code), 90, 'ing_phenoxyethanol', 3 from public.recipe_phases where recipe_id = :'top_id';
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('oily', '{acne}', null, 24) where recipe_id = :'top_id'), 0, 'vượt giới hạn Việt Nam thì không gợi ý');
delete from public.recipe_items where recipe_id = :'top_id' and position = 90;
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS' where id = :'top_id';
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('oily', '{acne}', null, 24) where recipe_id = :'top_id'), 0, 'khách không thấy công thức Pro');
select pg_temp.act(:'pro');
select tests.eq((select count(*)::int from public.recommend_recipes_for_skin('oily', '{acne}', null, 24) where recipe_id = :'top_id'), 1, 'hội viên thấy công thức Pro');
rollback;
\o
\echo 'OK skin_ranking'
