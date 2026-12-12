-- Đánh giá tự động độ tương thích của công thức với từng loại da
-- (da khô, da dầu, da hỗn hợp, da thường, da nhạy cảm).
--
-- Cách tính (đọc cấu trúc bảng thành phần):
--   1. Mỗi nguyên liệu mang một số "đặc tính với da" (hút ẩm, khoá ẩm, làm dịu, kiểm soát dầu,
--      axit tẩy da chết, tinh dầu…) và chỉ số gây bít tắc lỗ chân lông 0–5. Nguyên liệu chưa khai báo
--      thì suy ra từ chức năng (humectant → hút ẩm, emollient → dầu nhẹ, fragrance → hương liệu…).
--   2. Liều của một đặc tính = tổng (tỷ lệ % / tỷ lệ cho tác dụng đầy đủ) của các nguyên liệu mang nó, tối đa 1.
--      Sản phẩm rửa trôi chỉ tính 35% (trừ chất tẩy rửa và hạt tẩy da chết vốn tác động khi rửa).
--   3. Điểm loại da = 60 + Σ (trọng số đặc tính với loại da đó × liều)
--      − phạt bít tắc (dầu, bơ có chỉ số ≥ 3 trong sản phẩm lưu trên da; nặng nhất với da dầu)
--      − phạt pH thấp (< 4) với da nhạy cảm và da khô; giới hạn 5–98.
--   4. ≥ 80 Rất phù hợp · 65–79 Phù hợp · 50–64 Cân nhắc · < 50 Không khuyến nghị.
-- Không áp dụng cho nhóm chăm sóc tóc và chăm sóc môi. Đây là gợi ý tham khảo, không thay thế thử trên da.

-- ---------------------------------------------------------------------------
-- Đặc tính và trọng số
-- ---------------------------------------------------------------------------
create table public.skin_traits (
  code            text primary key,
  name_vi         text not null,
  ref_pct         numeric not null check (ref_pct > 0),   -- tỷ lệ % cho tác dụng đầy đủ (mặc định)
  rinse_off_full  boolean not null default false           -- vẫn tính đủ trong sản phẩm rửa trôi
);

create table public.skin_trait_weights (
  trait      text not null references public.skin_traits (code) on delete cascade,
  skin_type  text not null check (skin_type in ('dry', 'oily', 'combination', 'normal', 'sensitive')),
  weight     numeric not null check (weight between -20 and 20),
  primary key (trait, skin_type)
);

create table public.ingredient_skin_traits (
  -- Không đặt khoá ngoại: bản seed nạp nguyên liệu sau migration, hàng chưa có nguyên liệu tương ứng không ảnh hưởng
  ingredient_id  text primary key check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  traits         text[] not null default '{}',
  full_pct       numeric check (full_pct > 0),               -- ghi đè ref_pct cho nguyên liệu này
  comedogenic    smallint check (comedogenic between 0 and 5)
);

create table public.skin_concern_traits (
  concern  text not null,
  trait    text not null references public.skin_traits (code) on delete cascade,
  primary key (concern, trait)
);

alter table public.skin_traits enable row level security;
alter table public.skin_trait_weights enable row level security;
alter table public.ingredient_skin_traits enable row level security;
alter table public.skin_concern_traits enable row level security;
create policy skin_traits_read on public.skin_traits for select using (true);
create policy skin_trait_weights_read on public.skin_trait_weights for select using (true);
create policy ingredient_skin_traits_read on public.ingredient_skin_traits for select using (true);
create policy skin_concern_traits_read on public.skin_concern_traits for select using (true);
revoke all on public.skin_traits, public.skin_trait_weights, public.ingredient_skin_traits, public.skin_concern_traits from anon, authenticated;
grant select on public.skin_traits, public.skin_trait_weights, public.ingredient_skin_traits, public.skin_concern_traits to anon, authenticated;

insert into public.skin_traits (code, name_vi, ref_pct, rinse_off_full) values
  ('humectant',        'Chất hút ẩm',                          5,   false),
  ('light_emollient',  'Dầu nhẹ, làm mềm da',                  10,  false),
  ('rich_emollient',   'Dầu, bơ giàu dưỡng',                   15,  false),
  ('occlusive',        'Lớp khoá ẩm',                          5,   false),
  ('barrier_repair',   'Phục hồi hàng rào da',                 2,   false),
  ('soothing',         'Làm dịu',                              1,   false),
  ('oil_control',      'Kiểm soát dầu',                        2,   false),
  ('acne_active',      'Hoạt chất trị mụn',                    1,   false),
  ('absorbent',        'Hút dầu (đất sét)',                    10,  false),
  ('antioxidant',      'Chống oxy hoá',                        0.5, false),
  ('brightening',      'Làm sáng da',                          2,   false),
  ('anti_aging',       'Chống lão hoá',                        0.5, false),
  ('exfoliant_acid',   'Axit tẩy da chết (AHA, BHA)',          2,   false),
  ('gentle_exfoliant', 'Tẩy da chết dịu nhẹ (PHA)',            3,   false),
  ('physical_scrub',   'Hạt tẩy da chết',                      20,  true),
  ('retinoid',         'Retinoid',                             0.3, false),
  ('irritant_active',  'Hoạt chất pH thấp (vitamin C dạng axit)', 5, false),
  ('fragrance',        'Hương liệu',                           0.3, false),
  ('essential_oil',    'Tinh dầu',                             0.5, false),
  ('astringent',       'Chất làm se',                          10,  false),
  ('harsh_surfactant', 'Chất tẩy rửa mạnh',                    5,   true),
  ('mild_surfactant',  'Chất tẩy rửa dịu nhẹ',                 8,   true),
  ('drying_alcohol',   'Cồn khô',                              5,   false);

-- Trọng số: da khô, da dầu, da hỗn hợp, da thường, da nhạy cảm
insert into public.skin_trait_weights (trait, skin_type, weight)
select t, s, w from (values
  ('humectant',        10,   4,   6,   6,   5),
  ('light_emollient',   6,   3,   5,   6,   4),
  ('rich_emollient',   12, -10,  -4,   3,   2),
  ('occlusive',         8,  -8,  -3,   2,   3),
  ('barrier_repair',    8,   3,   5,   4,   9),
  ('soothing',          4,   4,   4,   3,  10),
  ('oil_control',      -4,  10,   7,   1,   0),
  ('acne_active',      -3,   8,   5,   0,  -4),
  ('absorbent',        -8,   8,   4,   0,  -2),
  ('antioxidant',       2,   2,   2,   2,   1),
  ('brightening',       2,   2,   2,   2,   0),
  ('anti_aging',        2,   2,   2,   2,   0),
  ('exfoliant_acid',   -5,   5,   3,   0, -12),
  ('gentle_exfoliant',  0,   3,   2,   1,  -2),
  ('physical_scrub',   -2,   2,   1,   0,  -8),
  ('retinoid',         -6,   2,   0,  -1, -14),
  ('irritant_active',  -3,   0,   0,  -1, -10),
  ('fragrance',        -2,  -2,  -2,  -2, -14),
  ('essential_oil',    -3,  -1,  -2,  -2, -12),
  ('astringent',       -6,   4,   2,  -1,  -6),
  ('harsh_surfactant',-12,  -2,  -5,  -5, -14),
  ('mild_surfactant',  -2,   3,   1,   0,  -1),
  ('drying_alcohol',   -8,   0,  -3,  -3, -10)
) v (t, dry, oily, combination, normal, sensitive)
cross join lateral (values ('dry', dry), ('oily', oily), ('combination', combination), ('normal', normal), ('sensitive', sensitive)) s (s, w);

-- Vấn đề da (hồ sơ da) → đặc tính giúp ích
insert into public.skin_concern_traits (concern, trait) values
  ('acne', 'acne_active'), ('acne', 'oil_control'),
  ('dark_spots', 'brightening'),
  ('aging', 'anti_aging'), ('aging', 'antioxidant'), ('aging', 'retinoid'),
  ('dehydration', 'humectant'),
  ('redness', 'soothing'),
  ('pores', 'oil_control'), ('pores', 'absorbent'),
  ('dullness', 'brightening'), ('dullness', 'gentle_exfoliant'), ('dullness', 'exfoliant_acid'),
  ('eczema_prone', 'barrier_repair'), ('eczema_prone', 'soothing');

-- Đặc tính của các nguyên liệu trong thư viện (chỉ số bít tắc theo bảng tham khảo phổ biến, 0–5)
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic)
select v.id, v.traits::text[], v.full_pct, v.comedogenic
  from (values
  ('ing_adenosine',          '{anti_aging}',                                  0.04, null),
  ('ing_allantoin',          '{soothing,barrier_repair}',                     0.3,  null),
  ('ing_almond',             '{rich_emollient}',                              15,   2),
  ('ing_aloe',               '{soothing,humectant}',                          20,   null),
  ('ing_alpha_arbutin',      '{brightening}',                                 2,    null),
  ('ing_aqua',               '{}',                                            null, null),
  ('ing_arbutin',            '{brightening}',                                 3,    null),
  ('ing_argan',              '{light_emollient,antioxidant}',                 10,   0),
  ('ing_ascorbic_acid',      '{brightening,antioxidant,irritant_active}',     10,   null),
  ('ing_beeswax',            '{occlusive}',                                   5,    2),
  ('ing_benzyl_alcohol',     '{}',                                            null, null),
  ('ing_betaine',            '{humectant,soothing}',                          3,    null),
  ('ing_btms50_blend',       '{}',                                            null, null),
  ('ing_butylene_glycol',    '{humectant}',                                   5,    null),
  ('ing_capb',               '{mild_surfactant}',                             8,    null),
  ('ing_caprylyl_glycol',    '{}',                                            null, null),
  ('ing_carbomer',           '{}',                                            null, null),
  ('ing_cct',                '{light_emollient}',                             10,   1),
  ('ing_centella',           '{soothing,barrier_repair}',                     0.5,  null),
  ('ing_cetearyl_alcohol',   '{}',                                            null, 2),
  ('ing_cetyl_alcohol',      '{}',                                            null, 2),
  ('ing_chlorphenesin',      '{}',                                            null, null),
  ('ing_citric_acid',        '{}',                                            null, null),
  ('ing_coco_caprylate',     '{light_emollient}',                             10,   1),
  ('ing_coco_glucoside',     '{mild_surfactant}',                             8,    null),
  ('ing_coconut',            '{rich_emollient,occlusive}',                    15,   4),
  ('ing_decyl_glucoside',    '{mild_surfactant}',                             8,    null),
  ('ing_dehydroacetic_acid', '{}',                                            null, null),
  ('ing_dimethicone',        '{light_emollient,occlusive}',                   3,    1),
  ('ing_disodium_edta',      '{}',                                            null, null),
  ('ing_ehg',                '{}',                                            null, null),
  ('ing_gluconolactone',     '{gentle_exfoliant,humectant}',                  5,    null),
  ('ing_glycerin',           '{humectant}',                                   5,    null),
  ('ing_glyceryl_stearate',  '{}',                                            null, 1),
  ('ing_glyceryl_stearate_citrate', '{}',                                     null, 1),
  ('ing_green_tea',          '{antioxidant,soothing,oil_control}',            1,    null),
  ('ing_hec',                '{}',                                            null, null),
  ('ing_hexanediol',         '{}',                                            null, null),
  ('ing_ipm',                '{light_emollient}',                             10,   5),
  ('ing_jojoba',             '{light_emollient}',                             10,   2),
  ('ing_kaolin',             '{absorbent,oil_control}',                       10,   null),
  ('ing_lactic_acid',        '{exfoliant_acid,humectant}',                    5,    null),
  ('ing_lauryl_glucoside',   '{mild_surfactant}',                             8,    null),
  ('ing_lavender_oil',       '{essential_oil}',                               0.5,  null),
  ('ing_lecithin',           '{barrier_repair}',                              3,    null),
  ('ing_montanov68_blend',   '{}',                                            null, null),
  ('ing_niacinamide',        '{barrier_repair,oil_control,brightening}',      4,    null),
  ('ing_olivate_blend',      '{barrier_repair}',                              5,    null),
  ('ing_panthenol',          '{barrier_repair,soothing,humectant}',           2,    null),
  ('ing_phenoxyethanol',     '{}',                                            null, null),
  ('ing_polysorbate20',      '{}',                                            null, null),
  ('ing_potassium_sorbate',  '{}',                                            null, null),
  ('ing_propanediol',        '{humectant}',                                   5,    null),
  ('ing_retinol',            '{retinoid,anti_aging}',                         0.3,  null),
  ('ing_rosehip',            '{light_emollient,antioxidant}',                 10,   1),
  ('ing_salicylic_acid',     '{exfoliant_acid,acne_active,oil_control}',      2,    null),
  ('ing_sci',                '{mild_surfactant}',                             8,    null),
  ('ing_sclerotium',         '{}',                                            null, null),
  ('ing_shea',               '{rich_emollient,occlusive,barrier_repair}',     15,   0),
  ('ing_sodium_benzoate',    '{}',                                            null, null),
  ('ing_sodium_chloride',    '{}',                                            null, null),
  ('ing_sodium_hyaluronate', '{humectant}',                                   0.2,  null),
  ('ing_sodium_hydroxide',   '{}',                                            null, null),
  ('ing_sodium_pca',         '{humectant}',                                   2,    null),
  ('ing_sodium_phytate',     '{}',                                            null, null),
  ('ing_squalane',           '{light_emollient,barrier_repair}',              5,    1),
  ('ing_stearic_acid',       '{}',                                            null, 2),
  ('ing_sucrose',            '{physical_scrub}',                              20,   null),
  ('ing_sunflower',          '{light_emollient,barrier_repair}',              10,   0),
  ('ing_tea_tree_oil',       '{essential_oil,acne_active}',                   1,    null),
  ('ing_tocopherol',         '{antioxidant}',                                 0.5,  2),
  ('ing_urea',               '{humectant,barrier_repair}',                    5,    null),
  ('ing_witch_hazel',        '{astringent,oil_control}',                      10,   null),
  ('ing_xanthan',            '{}',                                            null, null)
) v (id, traits, full_pct, comedogenic);

-- ---------------------------------------------------------------------------
-- Hàm chấm điểm
-- ---------------------------------------------------------------------------
-- Đặc tính suy ra từ chức năng cho nguyên liệu chưa khai báo
create or replace function public.skin_default_traits(p_functions text[], p_allergens text[])
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct t), '{}') from (
    select case f
             when 'humectant' then 'humectant'
             when 'emollient' then 'light_emollient'
             when 'butter' then 'rich_emollient'
             when 'wax' then 'occlusive'
             when 'fragrance' then 'fragrance'
             when 'exfoliant' then 'exfoliant_acid'
             when 'surfactant' then 'mild_surfactant'
             when 'antioxidant' then 'antioxidant'
           end as t
      from unnest(coalesce(p_functions, '{}')) f
    union all
    select 'fragrance' where 'fragrance' = any(coalesce(p_allergens, '{}'))
  ) s where t is not null
$$;

create or replace function public.skin_verdict(p_score integer)
returns text language sql immutable set search_path = '' as $$
  select case when p_score >= 80 then 'Rất phù hợp' when p_score >= 65 then 'Phù hợp'
              when p_score >= 50 then 'Cân nhắc' else 'Không khuyến nghị' end
$$;

-- Lõi tính điểm, không kiểm tra quyền (chỉ gọi từ các hàm bên dưới)
create or replace function public.skin_compat_core(p_recipe_id text)
returns table (skin_type text, score integer, pros jsonb, cons jsonb)
language sql stable security definer set search_path = '' as $$
  with r as (
    select x.id, x.product_type, x.ph_min, x.ph_max from public.recipes x
     where x.id = p_recipe_id and x.category not in ('hair_care', 'lip_care')
  ),
  ing as (
    select i.id, i.name_vi, sum(ri.percentage)::numeric as pct,
           coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)) as traits,
           t.full_pct, coalesce(t.comedogenic, 0) as comedogenic
      from r
      join public.recipe_items ri on ri.recipe_id = r.id and ri.percentage > 0
      join public.ingredients i on i.id = ri.ingredient_id
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id
     group by i.id, i.name_vi, t.traits, i.functions, i.allergens, t.full_pct, t.comedogenic
  ),
  tr as (
    select d.code, d.name_vi as trait_vi,
           least(1, sum(least(1, ing.pct / coalesce(ing.full_pct, d.ref_pct))
                        * case when r.product_type = 'rinse_off' and not d.rinse_off_full then 0.35 else 1 end)) as dose,
           string_agg(ing.name_vi, ', ' order by ing.pct desc) as names
      from ing
      cross join r
      cross join lateral unnest(ing.traits) as u (code)
      join public.skin_traits d on d.code = u.code
     group by d.code, d.name_vi
  ),
  co as (
    select coalesce(sum(ing.pct * (ing.comedogenic - 2)) filter (where ing.comedogenic >= 3), 0) as load,
           string_agg(ing.name_vi, ', ' order by ing.pct desc) filter (where ing.comedogenic >= 3) as names
      from ing
  ),
  st as (
    select s as skin_type from unnest(array['dry', 'oily', 'combination', 'normal', 'sensitive']) s
     where exists (select 1 from ing)
  ),
  contrib as (
    select st.skin_type, tr.trait_vi as label, tr.names, round(w.weight * tr.dose, 1) as pts
      from st
      join public.skin_trait_weights w on w.skin_type = st.skin_type
      join tr on tr.code = w.trait
    union all
    select st.skin_type, 'Dầu, bơ dễ gây bít tắc lỗ chân lông', co.names,
           -round(least(20, co.load * 0.8)
                  * case st.skin_type when 'oily' then 1 when 'combination' then 0.7 when 'normal' then 0.3
                                      when 'sensitive' then 0.2 else 0 end, 1)
      from st cross join co cross join r
     where co.load > 0 and r.product_type = 'leave_on'
    union all
    select st.skin_type, 'pH thấp (dưới 4)', null,
           case st.skin_type when 'sensitive' then -10 when 'dry' then -4 else 0 end
      from st cross join r
     where r.product_type = 'leave_on' and coalesce(r.ph_min, r.ph_max) < 4
  )
  select st.skin_type,
         greatest(5, least(98, round(60 + coalesce(sum(c.pts), 0))))::integer,
         coalesce(jsonb_agg(jsonb_build_object('label', c.label, 'names', c.names, 'pts', c.pts) order by c.pts desc)
                    filter (where c.pts >= 1.5), '[]'::jsonb),
         coalesce(jsonb_agg(jsonb_build_object('label', c.label, 'names', c.names, 'pts', c.pts) order by c.pts)
                    filter (where c.pts <= -1.5), '[]'::jsonb)
    from st
    left join contrib c on c.skin_type = st.skin_type
   group by st.skin_type
$$;
revoke execute on function public.skin_compat_core(text) from public, anon, authenticated;

-- Điểm của một công thức (ai xem được công thức thì xem được điểm).
-- Công thức premium: người chưa có premium chỉ thấy lý do, không thấy tên nguyên liệu.
create or replace function public.recipe_skin_scores(p_recipe_id text)
returns table (skin_type text, score integer, verdict text, pros jsonb, cons jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  show_names boolean;
begin
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) then
    return;
  end if;
  show_names := r.visibility <> 'premium' or public.is_premium() or coalesce(r.author_id = auth.uid(), false);
  return query
    select c.skin_type, c.score, public.skin_verdict(c.score),
           case when show_names then c.pros
                else (select coalesce(jsonb_agg(e - 'names'), '[]'::jsonb) from jsonb_array_elements(c.pros) e) end,
           case when show_names then c.cons
                else (select coalesce(jsonb_agg(e - 'names'), '[]'::jsonb) from jsonb_array_elements(c.cons) e) end
      from public.skin_compat_core(p_recipe_id) c
     order by array_position(array['dry', 'oily', 'combination', 'normal', 'sensitive'], c.skin_type);
end $$;

-- Công thức đã xuất bản xếp theo độ tương thích với một loại da
create or replace function public.recipes_for_skin(p_skin text, p_limit integer default 50)
returns table (recipe_id text, score integer, verdict text)
language sql stable security definer set search_path = '' as $$
  select x.id, c.score, public.skin_verdict(c.score)
    from public.recipes x
    cross join lateral public.skin_compat_core(x.id) c
   where x.status = 'published' and x.visibility in ('public', 'premium')
     and c.skin_type = p_skin
   order by c.score desc, x.title_vi
   limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

-- Gợi ý công thức cho một hồ sơ da của người dùng hiện tại:
--   điểm loại da (pha điểm da nhạy cảm theo mức độ nhạy cảm) + 4 điểm cho mỗi vấn đề da được hỗ trợ (tối đa 12);
--   loại công thức vi phạm ưu tiên (không hương liệu, không tinh dầu, thuần chay, không dầu hạt)
--   và công thức có retinoid khi hồ sơ đánh dấu mang thai / cho con bú.
create or replace function public.suggest_recipes_for_profile(p_profile uuid, p_limit integer default 6)
returns table (recipe_id text, slug text, title_vi text, visibility text, score integer, verdict text, matched text[])
language sql stable security definer set search_path = '' as $$
  with p as (
    select * from public.skin_profiles where id = p_profile and user_id = auth.uid()
  ),
  cand as (
    select x.id, x.slug, x.title_vi, x.visibility from public.recipes x
     where x.status = 'published'
       and (x.visibility in ('public', 'premium') or (x.exclusive_for is not null and x.exclusive_for = auth.uid()))
       and x.category not in ('hair_care', 'lip_care')
       and exists (select 1 from p)
  ),
  feat as (
    select ri.recipe_id,
           coalesce(array_agg(distinct u.code) filter (where u.code is not null), '{}') as traits,
           bool_or(not i.is_vegan) as non_vegan,
           bool_or('tree_nut' = any(i.allergens)) as nut
      from public.recipe_items ri
      join cand on cand.id = ri.recipe_id
      join public.ingredients i on i.id = ri.ingredient_id
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id
      left join lateral unnest(coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens))) u (code) on true
     where ri.percentage > 0
     group by ri.recipe_id
  ),
  sc as (
    select cand.id,
           max(c.score) filter (where c.skin_type = p.skin_type) as s_main,
           max(c.score) filter (where c.skin_type = 'sensitive') as s_sens
      from cand cross join p
      cross join lateral public.skin_compat_core(cand.id) c
     group by cand.id
  ),
  m as (
    select cand.*, sc.s_main, sc.s_sens, feat.traits,
           array(select distinct ct.concern from public.skin_concern_traits ct
                  where ct.concern = any(p.concerns) and ct.trait = any(feat.traits)
                  order by ct.concern) as matched,
           p.sensitivity, p.preferences, p.pregnant_or_nursing, feat.non_vegan, feat.nut
      from cand
      join sc on sc.id = cand.id
      join feat on feat.recipe_id = cand.id
      cross join p
  )
  select m.id, m.slug, m.title_vi, m.visibility,
         least(98, round(case m.sensitivity when 'high' then 0.6 * m.s_main + 0.4 * m.s_sens
                                            when 'medium' then 0.8 * m.s_main + 0.2 * m.s_sens
                                            else m.s_main end)
                   + least(12, 4 * cardinality(m.matched)))::integer as score,
         public.skin_verdict(least(98, round(case m.sensitivity when 'high' then 0.6 * m.s_main + 0.4 * m.s_sens
                                                                 when 'medium' then 0.8 * m.s_main + 0.2 * m.s_sens
                                                                 else m.s_main end)
                                        + least(12, 4 * cardinality(m.matched)))::integer),
         m.matched
    from m
   where m.s_main is not null
     and not ('fragrance_free' = any(m.preferences) and m.traits && array['fragrance', 'essential_oil'])
     and not ('essential_oil_free' = any(m.preferences) and 'essential_oil' = any(m.traits))
     and not ('vegan' = any(m.preferences) and m.non_vegan)
     and not ('no_nut_oils' = any(m.preferences) and m.nut)
     and not (m.pregnant_or_nursing and 'retinoid' = any(m.traits))
   order by 5 desc, m.title_vi
   limit least(greatest(coalesce(p_limit, 6), 1), 50)
$$;

revoke execute on function public.recipe_skin_scores(text), public.recipes_for_skin(text, integer),
  public.suggest_recipes_for_profile(uuid, integer) from public;
grant execute on function public.recipe_skin_scores(text), public.recipes_for_skin(text, integer) to anon, authenticated;
grant execute on function public.suggest_recipes_for_profile(uuid, integer) to authenticated;
