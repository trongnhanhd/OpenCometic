-- Kiểm thử chấm điểm độ tương thích công thức với loại da và gợi ý theo hồ sơ da.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
-- Dữ liệu tri thức
select tests.eq((select count(*) from public.skin_traits)::int, 23, '23 đặc tính với da');
select tests.eq((select count(*) from public.skin_trait_weights)::int, 115, 'mỗi đặc tính có trọng số cho 5 loại da');
select tests.eq((select count(*) from public.ingredients i where not exists (select 1 from public.ingredient_skin_traits t where t.ingredient_id = i.id))::int, 0,
  'mọi nguyên liệu trong thư viện đều có đặc tính với da');
select tests.eq(public.skin_default_traits('{humectant,fragrance}', '{}'), '{fragrance,humectant}'::text[], 'suy đặc tính từ chức năng');
select tests.eq(public.skin_verdict(80) || '/' || public.skin_verdict(64) || '/' || public.skin_verdict(49), 'Rất phù hợp/Cân nhắc/Không khuyến nghị', 'ngưỡng xếp loại');

-- Bơ dưỡng thể (shea + dừa): rất hợp da khô, không khuyến nghị da dầu
select tests.ok((select score from public.skin_compat_core('rcp_whipped_body_butter') where skin_type = 'dry') >= 80, 'bơ dưỡng rất hợp da khô');
select tests.ok((select score from public.skin_compat_core('rcp_whipped_body_butter') where skin_type = 'oily') < 50, 'bơ dưỡng không khuyến nghị cho da dầu');
select tests.ok((select cons::text from public.skin_compat_core('rcp_whipped_body_butter') where skin_type = 'oily') like '%bít tắc%', 'nêu lý do bít tắc với da dầu');
-- Toner niacinamide + witch hazel: da dầu cao hơn da khô
select tests.ok((select score from public.skin_compat_core('rcp_niacinamide_toner') where skin_type = 'oily')
              > (select score from public.skin_compat_core('rcp_niacinamide_toner') where skin_type = 'dry'), 'toner kiểm soát dầu hợp da dầu hơn da khô');
-- Sữa tắm có tinh dầu: da nhạy cảm bị trừ điểm vì tinh dầu
select tests.ok((select cons::text from public.skin_compat_core('rcp_gentle_body_wash') where skin_type = 'sensitive') like '%Tinh dầu%', 'tinh dầu bị trừ với da nhạy cảm');
-- Không áp dụng cho tóc và môi
select tests.eq((select count(*) from public.skin_compat_core('rcp_hair_conditioner'))::int, 0, 'không chấm công thức chăm sóc tóc');
select tests.eq((select count(*) from public.skin_compat_core('rcp_lip_balm'))::int, 0, 'không chấm công thức chăm sóc môi');

-- Quyền: lõi tính điểm không mở cho người dùng
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.skin_compat_core('rcp_sugar_scrub')$$, 'permission', 'khách không gọi trực tiếp hàm lõi');
select tests.eq((select count(*) from public.recipe_skin_scores('rcp_sugar_scrub'))::int, 5, 'khách xem điểm 5 loại da của công thức đã xuất bản');
select tests.eq((select count(*) from public.recipe_skin_scores('rcp_body_lotion'))::int, 0, 'không xem điểm công thức chưa xuất bản');
select tests.ok((select count(*) from public.recipes_for_skin('dry')) >= 1, 'khách lấy được danh sách công thức theo loại da');
select tests.ok((select bool_and(score >= coalesce(lead_score, 0)) from (
  select score, lead(score) over (order by score desc) as lead_score from public.recipes_for_skin('dry')) x), 'danh sách xếp điểm giảm dần');

-- Công thức premium: khách thấy lý do nhưng không thấy tên nguyên liệu
reset role;
select set_config('request.jwt.claims', '', false);
select id as prem from public.recipes where visibility = 'premium' and status = 'published' limit 1 \gset
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.ok((select count(*) from public.recipe_skin_scores(:'prem')) = 5, 'khách xem điểm công thức premium');
select tests.ok((select bool_and(not (e ? 'names')) from public.recipe_skin_scores(:'prem') s, jsonb_array_elements(s.pros || s.cons) e),
  'công thức premium không lộ tên nguyên liệu cho khách');

-- Gợi ý theo hồ sơ da
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.skin_profiles (name, skin_type, sensitivity, concerns, preferences)
  values ('Da khô', 'dry', 'low', '{dehydration}', '{}') returning id as p_dry \gset
select tests.ok((select count(*) from public.suggest_recipes_for_profile(:'p_dry')) >= 1, 'gợi ý công thức cho hồ sơ da khô');
select tests.ok((select bool_and(score >= 5 and score <= 98) from public.suggest_recipes_for_profile(:'p_dry')), 'điểm gợi ý trong khoảng 5–98');
update public.skin_profiles set skin_type = 'sensitive', sensitivity = 'high', preferences = '{fragrance_free}' where id = :'p_dry';
select tests.eq((select count(*) from public.suggest_recipes_for_profile(:'p_dry', 50) s
                 join public.recipe_items ri on ri.recipe_id = s.recipe_id
                 where ri.ingredient_id in ('ing_lavender_oil', 'ing_tea_tree_oil'))::int, 0, 'ưu tiên không hương liệu loại công thức có tinh dầu');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.suggest_recipes_for_profile(:'p_dry'))::int, 0, 'không xem gợi ý từ hồ sơ của người khác');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.skin_profiles;
