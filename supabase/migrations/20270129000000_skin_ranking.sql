-- Xếp hạng nguyên liệu và gợi ý công thức theo làn da, tính ngay trong cơ sở dữ liệu.
--   1. ingredients có thêm comedogenic_rating, irritation_risk, skin_benefits, skin_type_scores. Bốn cột này được tính từ
--      ingredient_skin_traits và skin_trait_weights (mô hình chấm da đang dùng), nên không có hai bộ số khác nhau.
--      Chưa đủ dữ liệu thì để null, không ghi 0: "chưa biết" khác "không gây bít tắc".
--   2. user_skin_profiles: hồ sơ da mặc định của người đang đăng nhập. Là khung nhìn chỉ đọc trên skin_profiles, không phải bảng thứ hai; ghi qua save_user_skin_profile().
--   3. rank_ingredients_for_skin() và recommend_recipes_for_skin().
-- Đây là gợi ý tham khảo khi tự pha chế, không thay thế thử trên da hoặc ý kiến bác sĩ.

-- ---------------------------------------------------------------------------
-- 1a. Vá dữ liệu gốc: nhiều hương liệu và tinh dầu đang ghi "không có đặc tính", nên được chấm như chất trung tính với da nhạy cảm
-- ---------------------------------------------------------------------------
update public.ingredient_skin_traits t
   set traits = t.traits || case when i.name_vi ilike 'tinh dầu%' then 'essential_oil' else 'fragrance' end
  from public.ingredients i
 where i.id = t.ingredient_id
   and ('fragrance' = any(i.functions) or 'fragrance' = any(i.allergens) or i.name_vi ilike 'tinh dầu%')
   and not t.traits && array['fragrance', 'essential_oil'];

-- ---------------------------------------------------------------------------
-- 1b. Cột mới của ingredients
-- ---------------------------------------------------------------------------
create function public.skin_type_scores_ok(p jsonb)
returns boolean language sql immutable strict set search_path = '' as $$
  select jsonb_typeof(p) = 'object'
     and p ?& array['oily', 'dry', 'combination', 'normal', 'sensitive']
     and (select count(*) = 5 and bool_and(case when jsonb_typeof(value) = 'number' then value::numeric between 1 and 10 else false end)
            from jsonb_each(p))
$$;

alter table public.ingredients
  add column comedogenic_rating smallint,
  add column irritation_risk smallint,
  add column skin_benefits text[] not null default '{}',
  add column skin_type_scores jsonb,
  add constraint ingredients_comedogenic_rating_check check (comedogenic_rating between 0 and 5),
  add constraint ingredients_irritation_risk_check check (irritation_risk between 0 and 5),
  add constraint ingredients_skin_benefits_check
    check (skin_benefits <@ array['acne', 'brightening', 'anti_aging', 'soothing', 'hydration', 'oil_control']),
  add constraint ingredients_skin_type_scores_check check (public.skin_type_scores_ok(skin_type_scores));

comment on column public.ingredients.comedogenic_rating is 'Mức gây bít tắc lỗ chân lông 0–5, lấy từ ingredient_skin_traits.comedogenic (sửa ở đó). null = chưa có số liệu';
comment on column public.ingredients.irritation_risk is 'Nguy cơ kích ứng 0–5, suy từ đặc tính nặng nhất với da nhạy cảm. null = chưa ghi nhận đặc tính nào';
comment on column public.ingredients.skin_benefits is 'Công dụng cho da: acne, brightening, anti_aging, soothing, hydration, oil_control';
comment on column public.ingredients.skin_type_scores is 'Điểm gốc 1–10 cho oily, dry, combination, normal, sensitive ở liều thường dùng; 5 là trung tính. null = chưa có dữ liệu';

-- Tính bốn cột cho một nguyên liệu
create function public.ingredient_skin_values(
  p_id text, p_functions text[], p_allergens text[], p_min numeric, p_max numeric,
  out comedogenic_rating smallint, out irritation_risk smallint, out skin_benefits text[], out skin_type_scores jsonb)
language sql stable set search_path = '' as $$
  with src as (
    select coalesce(t.traits, public.skin_default_traits(p_functions, p_allergens)) as traits, t.full_pct, t.comedogenic,
           coalesce(p_min, 0) as lo, coalesce(p_max, p_min, 0) as hi
      from (values (1)) one left join public.ingredient_skin_traits t on t.ingredient_id = p_id
  ), use as (
    -- Liều để chấm: giữa khoảng thường dùng, giống trang "Nguyên liệu hợp làn da"
    select src.*, case when full_pct is not null then greatest(lo, least(coalesce(nullif(hi, 0), full_pct), full_pct))
                       when hi > 30 then greatest(lo, 10)
                       else coalesce(nullif((lo + hi) / 2, 0), 1) end as pct
      from src
  ), w as (
    select x.skin_type, x.weight, least(1, use.pct / coalesce(use.full_pct, d.ref_pct)) as dose
      from use cross join unnest(use.traits) u (code)
      join public.skin_traits d on d.code = u.code
      join public.skin_trait_weights x on x.trait = d.code
  ), per as (
    select skin_type, least(10, greatest(1, round(5 + sum(weight * dose) / 3, 1))) as score from w group by skin_type
  )
  select use.comedogenic,
         -- Trọng số da nhạy cảm từ −14 đến +10; phần âm nặng nhất quy về 0–5
         (select ceil(max(greatest(0, -w.weight)) / 3)::smallint from w where w.skin_type = 'sensitive'),
         array(select distinct b.benefit from unnest(use.traits) u (code)
                 join (values ('acne_active', 'acne'), ('brightening', 'brightening'), ('exfoliant_acid', 'brightening'),
                              ('gentle_exfoliant', 'brightening'), ('anti_aging', 'anti_aging'), ('retinoid', 'anti_aging'),
                              ('soothing', 'soothing'), ('humectant', 'hydration'), ('barrier_repair', 'hydration'),
                              ('oil_control', 'oil_control'), ('absorbent', 'oil_control')) b (trait, benefit) on b.trait = u.code
                order by b.benefit),
         (select jsonb_object_agg(per.skin_type, per.score) from per)
    from use
$$;

create function public.ingredients_set_skin()
returns trigger language plpgsql set search_path = '' as $$
begin
  select v.comedogenic_rating, v.irritation_risk, v.skin_benefits, v.skin_type_scores
    into new.comedogenic_rating, new.irritation_risk, new.skin_benefits, new.skin_type_scores
    from public.ingredient_skin_values(new.id, new.functions, new.allergens, new.typical_use_min, new.typical_use_max) v;
  return new;
end $$;

-- Tính lại hàng loạt; chạy với tham số trống sau khi đổi skin_traits hoặc skin_trait_weights
create function public.refresh_ingredient_skin(p_ids text[] default null)
returns integer language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  update public.ingredients i
     set comedogenic_rating = v.comedogenic_rating, irritation_risk = v.irritation_risk,
         skin_benefits = v.skin_benefits, skin_type_scores = v.skin_type_scores
    from public.ingredients s
   cross join lateral public.ingredient_skin_values(s.id, s.functions, s.allergens, s.typical_use_min, s.typical_use_max) v
   where s.id = i.id and (p_ids is null or i.id = any(p_ids))
     and (i.comedogenic_rating, i.irritation_risk, i.skin_benefits, i.skin_type_scores)
         is distinct from (v.comedogenic_rating, v.irritation_risk, v.skin_benefits, v.skin_type_scores);
  get diagnostics n = row_count;
  return n;
end $$;

create function public.ingredient_skin_traits_changed()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform public.refresh_ingredient_skin(array[case when tg_op = 'DELETE' then old.ingredient_id else new.ingredient_id end]);
  return null;
end $$;

select public.refresh_ingredient_skin();

-- Bốn cột tự tính lại khi dữ liệu gốc của nguyên liệu đó đổi; sửa trực tiếp vào cột thì giữ nguyên tới lần đổi dữ liệu gốc kế tiếp
create trigger ingredients_set_skin before insert or update of functions, allergens, typical_use_min, typical_use_max
  on public.ingredients for each row execute function public.ingredients_set_skin();
create trigger ingredient_skin_traits_changed after insert or update or delete
  on public.ingredient_skin_traits for each row execute function public.ingredient_skin_traits_changed();

revoke execute on function public.ingredients_set_skin(), public.ingredient_skin_traits_changed(), public.refresh_ingredient_skin(text[])
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1c. Hồ sơ da của người dùng
-- ---------------------------------------------------------------------------
-- skin_profiles đã lưu hồ sơ da (có RLS, mỗi người chỉ thấy hàng của mình) và đang được nhiều trang dùng.
-- Bảng thứ hai sẽ làm hai nơi lệch nhau, nên thêm cột còn thiếu và mở một khung nhìn đúng tên, đúng cột yêu cầu.
alter table public.skin_profiles
  add column avoid_ingredients text[] not null default '{}',
  add constraint skin_profiles_avoid_ingredients_check
    check (cardinality(avoid_ingredients) <= 30 and array_position(avoid_ingredients, null) is null
           and char_length(array_to_string(avoid_ingredients, ',')) <= 1500);
comment on column public.skin_profiles.avoid_ingredients is
  'Thành phần cần tránh: mã (fragrance, essential_oil, drying_alcohol, tree_nut…), mã nguyên liệu, hoặc tên tự ghi (hương liệu, tinh dầu, cồn khô…)';
-- Bảng này cấp quyền ghi theo từng cột
grant insert (avoid_ingredients), update (avoid_ingredients) on public.skin_profiles to authenticated;

create view public.user_skin_profiles with (security_invoker = true) as
  select id, user_id, name, skin_type, concerns, avoid_ingredients, updated_at
    from public.skin_profiles where is_default;
comment on view public.user_skin_profiles is 'Hồ sơ da mặc định của người đang đăng nhập; chạy bằng quyền người gọi nên áp dụng RLS của skin_profiles. Chỉ đọc: ghi qua save_user_skin_profile()';
revoke all on public.user_skin_profiles from public, anon, authenticated;
grant select on public.user_skin_profiles to authenticated;

-- Lưu hồ sơ da: sửa hồ sơ mặc định, chưa có thì tạo. Tham số bỏ trống giữ nguyên giá trị cũ
create function public.save_user_skin_profile(p_skin_type text, p_concerns text[] default null, p_avoid_ingredients text[] default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
begin
  update public.skin_profiles p
     set skin_type = p_skin_type, concerns = coalesce(p_concerns, p.concerns),
         avoid_ingredients = coalesce(p_avoid_ingredients, p.avoid_ingredients)
   where p.user_id = (select auth.uid()) and p.is_default returning p.id into v_id;
  if v_id is null then
    insert into public.skin_profiles (name, skin_type, concerns, avoid_ingredients)
    values ('Da của tôi', p_skin_type, coalesce(p_concerns, '{}'), coalesce(p_avoid_ingredients, '{}')) returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.save_user_skin_profile(text, text[], text[]) from public, anon;
grant execute on function public.save_user_skin_profile(text, text[], text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 2a. Hàm phụ: vấn đề da → công dụng, và chất cần tránh
-- ---------------------------------------------------------------------------
-- Nhận cả mã vấn đề da của hồ sơ (dark_spots, aging…) và mã công dụng (brightening, anti_aging…)
create function public.skin_benefits_for(p_concerns text[])
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct m.benefit), '{}')
    from (values ('acne', 'acne'), ('acne', 'oil_control'), ('blackheads', 'acne'), ('blackheads', 'oil_control'),
                 ('oiliness', 'oil_control'), ('pores', 'oil_control'), ('oil_control', 'oil_control'),
                 ('dark_spots', 'brightening'), ('sun_damage', 'brightening'), ('sun_damage', 'soothing'),
                 ('dullness', 'brightening'), ('uneven_texture', 'brightening'), ('brightening', 'brightening'),
                 ('aging', 'anti_aging'), ('anti_aging', 'anti_aging'),
                 ('dehydration', 'hydration'), ('hydration', 'hydration'), ('eczema_prone', 'hydration'),
                 ('eczema_prone', 'soothing'), ('redness', 'soothing'), ('soothing', 'soothing')) m (concern, benefit)
   where m.concern = any(p_concerns)
$$;

-- Mỗi chất cần tránh thành: nhãn hiển thị, các mã khớp với đặc tính hoặc chất gây dị ứng, và cụm từ tìm trong tên (nếu có)
create function public.skin_avoid_terms(p_tags text[])
returns table (label text, codes text[], term text)
language sql immutable set search_path = '' as $$
  select distinct on (coalesce(a.label, k.tag)) coalesce(a.label, k.tag), coalesce(a.codes, array[k.tag]),
         case when a.by_name is distinct from false then k.tag end
    from (select lower(btrim(x)) as tag from unnest(p_tags[1:60]) x where btrim(x) <> '') k
    left join (values
      -- Tinh dầu cũng là chất thơm, nên tránh hương liệu là tránh cả hai
      ('hương liệu',  array['fragrance', 'essential_oil'], false, array['fragrance', 'fragrance_free', 'parfum', 'perfume', 'huong lieu', 'chat tao huong', 'mui huong', 'nuoc hoa']),
      ('tinh dầu',    array['essential_oil'],              false, array['essential_oil', 'essential_oil_free', 'essential oil', 'essential oils', 'tinh dau']),
      ('cồn khô',     array['drying_alcohol'],             false, array['drying_alcohol', 'alcohol', 'alcohol denat', 'alcohol denat.', 'con', 'con kho', 'con bien tinh']),
      ('dầu hạt cây', array['tree_nut'],                   false, array['tree_nut', 'no_nut_oils', 'hat cay', 'dau hat', 'cac loai hat']),
      ('đậu phộng',   array['peanut'],                     true,  array['peanut', 'dau phong', 'dau phung', 'lac']),
      ('đậu nành',    array['soy'],                        true,  array['soy', 'dau nanh', 'dau tuong']),
      ('sữa',         array['milk'],                       false, array['milk', 'sua', 'sua bo']),
      ('gluten',      array['gluten', 'wheat'],            false, array['gluten', 'wheat', 'lua mi']),
      ('keo ong',     array['propolis'],                   true,  array['propolis', 'keo ong']),
      ('retinoid',    array['retinoid'],                   true,  array['retinoid', 'retinoids', 'retinol', 'vitamin a']),
      ('axit tẩy da chết', array['exfoliant_acid'],        false, array['exfoliant_acid', 'aha', 'bha', 'aha/bha', 'axit tay da chet'])
    ) a (label, codes, by_name, aliases) on public.vn_fold(k.tag) = any(a.aliases)
   order by coalesce(a.label, k.tag)
$$;

-- Nhãn của những chất cần tránh mà nguyên liệu này trùng. Cụm từ dưới 3 ký tự phải khớp cả từ ("bơ" không khớp "bơm")
create function public.skin_avoid_hits(p_id text, p_names text, p_codes text[], p_labels text[], p_label_codes jsonb, p_terms text[])
returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(p_labels[g.n] order by g.n), '{}')
    from generate_subscripts(p_labels, 1) g (n)
   where p_label_codes -> (g.n - 1) ?| p_codes or p_terms[g.n] = p_id
      or (p_terms[g.n] is not null and case when char_length(p_terms[g.n]) >= 3 then position(p_terms[g.n] in lower(p_names)) > 0
            else p_terms[g.n] = any(regexp_split_to_array(lower(p_names), '[^[:alnum:]]+')) end)
$$;

-- Đầu vào chung của hai hàm: không truyền loại da thì lấy hồ sơ mặc định của người đang đăng nhập
create function public.skin_rank_input(
  p_skin_type text, p_concerns text[], p_avoid_tags text[],
  out skin_type text, out sensitive boolean, out sens_share numeric, out acne boolean, out benefits text[],
  out avoid_labels text[], out avoid_codes jsonb, out avoid_terms text[])
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.skin_profiles;
  v_concerns text[] := coalesce(p_concerns, '{}');
  v_avoid text[] := coalesce(p_avoid_tags, '{}');
  v_bad text;
begin
  if cardinality(v_avoid) > 30 or cardinality(v_concerns) > 20 then
    raise exception 'Tối đa 20 vấn đề da và 30 chất cần tránh' using errcode = 'check_violation';
  end if;
  skin_type := p_skin_type;
  if skin_type is null then
    select * into p from public.skin_profiles x where x.user_id = auth.uid() and x.is_default;
    if not found then
      raise exception 'Hãy chọn loại da, hoặc đăng nhập và lưu hồ sơ da trước' using errcode = 'check_violation';
    end if;
    skin_type := p.skin_type;
    v_concerns := coalesce(p_concerns, p.concerns);
    -- Chất cần tránh trong hồ sơ luôn được giữ, kể cả khi có truyền thêm
    v_avoid := v_avoid || p.avoid_ingredients
            || array(select x from unnest(p.preferences) x where x in ('fragrance_free', 'essential_oil_free', 'no_nut_oils'))
            || regexp_split_to_array(coalesce(p.allergies, ''), '\s*[,;\n]+\s*')
            || case when p.pregnant_or_nursing then array['retinoid'] else '{}' end;
  end if;
  if skin_type not in ('oily', 'dry', 'combination', 'normal', 'sensitive') then
    raise exception 'Loại da phải là oily, dry, combination, normal hoặc sensitive' using errcode = 'check_violation';
  end if;
  select c into v_bad from unnest(v_concerns) c
   where c is not null and c not in ('scalp_dandruff', 'other') and public.skin_benefits_for(array[c]) = '{}' limit 1;
  if v_bad is not null then
    raise exception 'Không có vấn đề da "%"', left(v_bad, 60) using errcode = 'check_violation';
  end if;
  sensitive := skin_type = 'sensitive' or coalesce(p.sensitivity = 'high', false);
  -- Da khác nhưng độ nhạy vừa hoặc cao: pha một phần điểm của da nhạy cảm, giống profile_recipe_fit
  sens_share := case p.sensitivity when 'high' then 0.4 when 'medium' then 0.2 else 0 end;
  acne := v_concerns && array['acne', 'blackheads'];
  benefits := public.skin_benefits_for(v_concerns);
  select coalesce(array_agg(t.label order by t.label), '{}'), coalesce(jsonb_agg(to_jsonb(t.codes) order by t.label), '[]'),
         coalesce(array_agg(t.term order by t.label), '{}')
    into avoid_labels, avoid_codes, avoid_terms
    from public.skin_avoid_terms(v_avoid) t;
end $$;

create function public.skin_benefit_labels(p_benefits text[])
returns text language sql immutable set search_path = '' as $$
  select string_agg(b.name, ', ' order by b.n)
    from (values ('oil_control', 'kiểm soát dầu', 1), ('acne', 'chăm sóc da mụn', 2), ('hydration', 'cấp ẩm', 3),
                 ('soothing', 'làm dịu', 4), ('brightening', 'làm sáng da', 5), ('anti_aging', 'chống lão hoá', 6)) b (code, name, n)
   where b.code = any(p_benefits)
$$;

-- ---------------------------------------------------------------------------
-- 2b. Xếp hạng nguyên liệu
-- ---------------------------------------------------------------------------
-- match_score = 20 + 6 × điểm gốc của loại da (trung tính 50, cao nhất 80)
--   + 10 cho mỗi công dụng đúng vấn đề da, tối đa 20
--   − 25 / 35 / 45 khi bít tắc 3 / 4 / 5 và da dầu hoặc có mụn
--   − 20 / 25 / 30 / 35 khi kích ứng 2 / 3 / 4 / 5 và da nhạy cảm; − 20 nếu chỉ có chất dễ gây dị ứng
--   Trùng chất cần tránh: gắn cờ đỏ và không quá 10 điểm, để không bao giờ đứng đầu danh sách.
create function public.rank_ingredients_for_skin(
  p_skin_type text default null, p_concerns text[] default null, p_avoid_tags text[] default null,
  p_category_filter text default null, p_limit integer default 50, p_offset integer default 0)
returns table (
  ingredient_id text, name_vi text, inci_name text, functions text[],
  comedogenic_rating smallint, irritation_risk smallint, skin_benefits text[],
  match_score integer, is_flagged boolean, flagged_by text[], matched_benefits text[], reason_vi text)
language plpgsql stable security invoker set search_path = '' as $fn$
#variable_conflict use_column
declare
  q record;
  v_functions text[];
  v_avoid boolean;
begin
  select * into q from public.skin_rank_input(p_skin_type, p_concerns, p_avoid_tags);
  v_avoid := cardinality(q.avoid_labels) > 0;
  if nullif(btrim(p_category_filter), '') is not null then
    select f.codes into v_functions from (values
      (array['humectant', 'moisturizer', 'chat duong am', 'duong am', 'chat hut am'], array['humectant']),
      (array['oil', 'base_oil', 'dau nen', 'dau, bo'], array['emollient', 'butter']),
      (array['active', 'hoat chat'], array['active', 'exfoliant'])) f (aliases, codes)
     where public.vn_fold(btrim(p_category_filter)) = any(f.aliases);
    v_functions := coalesce(v_functions, array[lower(btrim(p_category_filter))]);
    if not v_functions <@ array['active', 'antioxidant', 'botanical_extract', 'butter', 'co_emulsifier', 'colorant', 'conditioning',
         'emollient', 'emulsifier', 'exfoliant', 'fragrance', 'humectant', 'ph_adjuster', 'preservative', 'preservative_booster',
         'solvent', 'surfactant', 'thickener', 'wax'] then
      raise exception 'Không có nhóm chức năng "%"', left(p_category_filter, 60) using errcode = 'check_violation';
    end if;
  end if;

  return query
  with base as (
    select i.id, i.name_vi, i.comedogenic_rating as com, i.irritation_risk as irr, i.skin_type_scores is not null as known,
           cardinality(i.allergens) > 0 as allergenic,
           coalesce((i.skin_type_scores ->> q.skin_type)::numeric, 5) as pts,
           case when q.benefits <> '{}' then array(select b from unnest(i.skin_benefits) b where b = any(q.benefits)) else '{}' end as matched,
           case when v_avoid then public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
             i.allergens || coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)), q.avoid_labels, q.avoid_codes, q.avoid_terms) else '{}' end as hits
      from public.ingredients i
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id and v_avoid
     where i.status = 'approved' and i.id <> 'ing_aqua'
       and i.typical_use_max is distinct from 0   -- 0 là chất không được dùng
       and (v_functions is null or i.functions && v_functions)
  ), scored as (
    select b.*,
           least(case when b.hits <> '{}' then 10 else 100 end, greatest(0, round(
             20 + 6 * b.pts + least(20, 10 * cardinality(b.matched))
             - case when b.com >= 3 and (q.skin_type = 'oily' or q.acne) then 10 * b.com - 5 else 0 end
             - case when not q.sensitive then 0 when b.irr >= 2 then 5 * b.irr + 10 when b.allergenic then 20 else 0 end)))::integer as score
      from base b
  ), page as (
    select s.*, coalesce(c.recipe_count, 0) as used
      from scored s left join public.ingredient_usage_counts c on c.ingredient_id = s.id
     -- Bằng điểm: chất đã có dữ liệu da, rồi chất được dùng nhiều đứng trước
     order by s.score desc, s.known desc, used desc, s.name_vi, s.id
     limit least(greatest(coalesce(p_limit, 50), 1), 500) offset greatest(coalesce(p_offset, 0), 0)
  )
  select i.id, i.name_vi, i.inci_name, i.functions, i.comedogenic_rating, i.irritation_risk, i.skin_benefits,
         p.score, p.hits <> '{}', p.hits, p.matched,
         upper(left(r.txt, 1)) || substr(r.txt, 2)
    from page p
    join public.ingredients i on i.id = p.id
   cross join lateral (
     select coalesce(nullif(concat_ws(', ',
              case when p.hits <> '{}' then 'trùng chất bạn cần tránh (' || array_to_string(p.hits, ', ') || ')' end,
              case when p.com = 0 then 'không gây bít tắc (0/5)' when p.com < 3 then 'ít gây bít tắc (' || p.com || '/5)'
                   when p.com >= 3 then 'dễ gây bít tắc lỗ chân lông (' || p.com || '/5)' end,
              case when p.irr >= 2 then 'nguy cơ kích ứng ' || p.irr || '/5' when q.sensitive and p.allergenic then 'có chất dễ gây dị ứng' end,
              case when p.matched <> '{}' then 'hỗ trợ ' || public.skin_benefit_labels(p.matched)
                   when i.skin_benefits <> '{}' then 'công dụng: ' || public.skin_benefit_labels(i.skin_benefits) end), ''),
            case when p.known then 'không có tác động đáng kể với loại da này'
                 else 'chưa có dữ liệu tác động trên da, tạm chấm trung tính' end) as txt) r
   order by p.score desc, p.known desc, p.used desc, p.name_vi, p.id;
end $fn$;
comment on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer) is
  'Xếp hạng nguyên liệu theo làn da, match_score 0–100 giảm dần. Bỏ trống p_skin_type thì dùng hồ sơ da mặc định của người đang đăng nhập';

-- ---------------------------------------------------------------------------
-- 3. Gợi ý công thức
-- ---------------------------------------------------------------------------
-- Dùng điểm hợp da của cả công thức (skin_compat_core: tính theo tỷ lệ %, loại sản phẩm, pH) để khớp với trang công thức.
-- Bỏ hẳn công thức có chất cần tránh. Chỉ trả công thức mà kiểm pháp lý cho Việt Nam đạt,
-- hoặc đã được điều hành viên xác nhận với khu vực có Việt Nam. Công thức Pro chỉ hiện cho hội viên, nên không dò được thành phần.
create function public.recommend_recipes_for_skin(
  p_skin_type text default null, p_concerns text[] default null, p_avoid_tags text[] default null, p_limit integer default 6)
returns table (
  recipe_id text, slug text, title_vi text, category text, product_type text, visibility text,
  match_score integer, verdict text, matched_benefits text[], reason_vi text)
language plpgsql stable security definer set search_path = '' as $fn$
#variable_conflict use_column
declare
  q record;
  v_limit integer := least(greatest(coalesce(p_limit, 6), 1), 24);
  v_pro boolean := public.is_premium();
  v_avoid boolean;
  v_ids text[];
  v_scores integer[];
  v_matched jsonb;
  v_ok text[] := '{}';
  v_from integer := 1;
begin
  select * into q from public.skin_rank_input(p_skin_type, p_concerns, p_avoid_tags);
  v_avoid := cardinality(q.avoid_labels) > 0;

  with items as (
    select r.id, r.product_type, ri.percentage as pct, i.typical_use_min as lo, i.skin_benefits, i.comedogenic_rating as com,
           case when v_avoid then public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
             i.allergens || coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)), q.avoid_labels, q.avoid_codes, q.avoid_terms) else '{}' end as hits
      from public.recipes r
      join public.recipe_items ri on ri.recipe_id = r.id and ri.percentage > 0
      join public.ingredients i on i.id = ri.ingredient_id
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id and v_avoid
     where r.status = 'published' and r.superseded_by is null and r.category not in ('hair_care', 'lip_care')
       and (r.visibility = 'public' or (r.visibility = 'premium' and v_pro))
  ), fit as (
    select it.id,
           -- Chỉ tính công dụng khi chất đó đủ liều thường dùng
           array(select distinct b from items x, unnest(x.skin_benefits) b
                  where x.id = it.id and b = any(q.benefits) and x.pct >= coalesce(x.lo, 0) order by b) as matched,
           -- Da dầu đã bị trừ bít tắc trong skin_compat_core; da khác có mụn thì trừ thêm ở đây
           case when q.acne and q.skin_type <> 'oily' and it.product_type = 'leave_on'
                then least(20, 0.8 * coalesce(sum(it.pct * (it.com - 2)) filter (where it.com >= 3), 0)) else 0 end as clog
      from items it group by it.id, it.product_type
    having bool_and(it.hits = '{}')
  ), scored as (
    select f.id, f.matched, greatest(0, least(100, round((1 - q.sens_share) * c.main + q.sens_share * c.sens
             + least(12, 4 * cardinality(f.matched)) - f.clog)))::integer as score
      from fit f
     cross join lateral (select max(k.score) filter (where k.skin_type = q.skin_type) as main,
                                max(k.score) filter (where k.skin_type = 'sensitive') as sens
                           from public.skin_compat_core(f.id) k) c
     where c.main is not null
  )
  select array_agg(s.id order by s.score desc, s.id), array_agg(s.score order by s.score desc, s.id), jsonb_object_agg(s.id, s.matched)
    into v_ids, v_scores, v_matched from scored s;

  -- Kiểm pháp lý theo từng đợt từ điểm cao xuống, dừng khi đủ số công thức
  while v_from <= coalesce(cardinality(v_ids), 0) and cardinality(v_ok) < v_limit loop
    v_ok := v_ok || array(
      select l.recipe_id from public.recipe_legal_states(v_ids[v_from:v_from + 23]) l
       where 'VN' = any(l.suggest)
          or (l.confirmed_at is not null and l.regions @> '[{"code": "VN", "state": "review"}]')
       order by array_position(v_ids, l.recipe_id));
    v_from := v_from + 24;
  end loop;

  return query
  select r.id, r.slug, r.title_vi, r.category, r.product_type, r.visibility, v_scores[o.n], public.skin_verdict(v_scores[o.n]), m.list,
         upper(left(t.txt, 1)) || substr(t.txt, 2)
    from unnest(v_ok[1:v_limit]) k (id)
   cross join lateral (select array_position(v_ids, k.id) as n) o
    join public.recipes r on r.id = k.id
   cross join lateral (select array(select jsonb_array_elements_text(v_matched -> k.id)) as list) m
   cross join lateral (
     select concat_ws('. ',
              coalesce('hợp nhờ ' || (select string_agg(lower(e ->> 'label'), ', ') from jsonb_path_query(c.pros, '$[0 to 2]') e), 'không có điểm trừ lớn với loại da này'),
              'Hỗ trợ ' || public.skin_benefit_labels(m.list),
              'Lưu ý: ' || lower(c.cons -> 0 ->> 'label'),
              'Đạt kiểm tra giới hạn thành phần của Việt Nam') as txt
       from public.skin_compat_core(k.id) c where c.skin_type = q.skin_type) t
   order by o.n;
end $fn$;
comment on function public.recommend_recipes_for_skin(text, text[], text[], integer) is
  'Mặc định 6 công thức đang đăng hợp làn da nhất và đạt kiểm pháp lý Việt Nam. Bỏ trống p_skin_type thì dùng hồ sơ da mặc định của người đang đăng nhập';

-- ---------------------------------------------------------------------------
-- Quyền
-- ---------------------------------------------------------------------------
revoke execute on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer),
  public.recommend_recipes_for_skin(text, text[], text[], integer) from public;
grant execute on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer),
  public.recommend_recipes_for_skin(text, text[], text[], integer) to anon, authenticated;
