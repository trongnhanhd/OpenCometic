-- Nối xếp hạng theo làn da vào trang web.
--   * rank_ingredients_for_skin: thêm độ nhạy cảm (pha điểm da nhạy cảm như profile_recipe_fit), chấm riêng vài nguyên liệu (p_ids),
--     xem từ dưới lên để liệt kê chất nên tránh (p_worst_first); lọc mã trước khi dò tên nên nhanh hơn khi có chất cần tránh.
--   * recommend_recipes_for_skin: thêm độ nhạy cảm.
--   * profile_recipe_fit (điểm hợp hồ sơ trên trang công thức): tính cả chất cần tránh trong hồ sơ.
-- Hàm đổi danh sách tham số nên phải bỏ bản cũ, tránh hai bản cùng tên. Chưa trang nào gọi bản cũ.
drop function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer);
drop function public.recommend_recipes_for_skin(text, text[], text[], integer);
drop function public.skin_rank_input(text, text[], text[]);

-- Đầu vào chung của hai hàm: không truyền loại da thì lấy hồ sơ mặc định của người đang đăng nhập
create function public.skin_rank_input(
  p_skin_type text, p_concerns text[], p_avoid_tags text[], p_sensitivity text,
  out skin_type text, out sensitive boolean, out sens_share numeric, out acne boolean, out benefits text[],
  out avoid_labels text[], out avoid_codes jsonb, out avoid_terms text[], out avoid_any text[], out avoid_text boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.skin_profiles;
  v_concerns text[] := coalesce(p_concerns, '{}');
  v_avoid text[] := coalesce(p_avoid_tags, '{}');
  v_bad text;
  v_sensitivity text := p_sensitivity;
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
    v_sensitivity := coalesce(p_sensitivity, p.sensitivity);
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
  if v_sensitivity not in ('low', 'medium', 'high') then
    raise exception 'Độ nhạy cảm phải là low, medium hoặc high' using errcode = 'check_violation';
  end if;
  select c into v_bad from unnest(v_concerns) c
   where c is not null and c not in ('scalp_dandruff', 'other') and public.skin_benefits_for(array[c]) = '{}' limit 1;
  if v_bad is not null then
    raise exception 'Không có vấn đề da "%"', left(v_bad, 60) using errcode = 'check_violation';
  end if;
  sensitive := skin_type = 'sensitive' or coalesce(v_sensitivity = 'high', false);
  -- Da khác nhưng độ nhạy vừa hoặc cao: pha một phần điểm của da nhạy cảm, giống profile_recipe_fit
  sens_share := case v_sensitivity when 'high' then 0.4 when 'medium' then 0.2 else 0 end;
  acne := v_concerns && array['acne', 'blackheads'];
  benefits := public.skin_benefits_for(v_concerns);
  select coalesce(array_agg(t.label order by t.label), '{}'), coalesce(jsonb_agg(to_jsonb(t.codes) order by t.label), '[]'),
         coalesce(array_agg(t.term order by t.label), '{}')
    into avoid_labels, avoid_codes, avoid_terms
    from public.skin_avoid_terms(v_avoid) t;
  -- Lọc nhanh trước khi tìm từng nhãn: mọi mã gộp lại, và có chất nào phải tìm theo tên không
  avoid_any := array(select jsonb_array_elements_text(c) from jsonb_array_elements(avoid_codes) c);
  avoid_text := exists (select 1 from unnest(avoid_terms) x where x is not null);
end $$;

-- match_score = 20 + 6 × điểm gốc của loại da (trung tính 50, cao nhất 80); độ nhạy vừa hoặc cao thì pha 20% hoặc 40% điểm da nhạy cảm
--   + 10 cho mỗi công dụng đúng vấn đề da, tối đa 20
--   − 25 / 35 / 45 khi bít tắc 3 / 4 / 5 và da dầu hoặc có mụn
--   − 20 / 25 / 30 / 35 khi kích ứng 2 / 3 / 4 / 5 và da nhạy cảm; − 20 nếu chỉ có chất dễ gây dị ứng
--   Trùng chất cần tránh: gắn cờ đỏ và không quá 10 điểm, để không bao giờ đứng đầu danh sách.
create function public.rank_ingredients_for_skin(
  p_skin_type text default null, p_concerns text[] default null, p_avoid_tags text[] default null,
  p_category_filter text default null, p_limit integer default 50, p_offset integer default 0,
  p_sensitivity text default null, p_ids text[] default null, p_worst_first boolean default false)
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
  select * into q from public.skin_rank_input(p_skin_type, p_concerns, p_avoid_tags, p_sensitivity);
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
           coalesce((1 - q.sens_share) * (i.skin_type_scores ->> q.skin_type)::numeric + q.sens_share * (i.skin_type_scores ->> 'sensitive')::numeric, 5) as pts,
           case when q.benefits <> '{}' then array(select b from unnest(i.skin_benefits) b where b = any(q.benefits)) else '{}' end as matched,
           case when v_avoid and (q.avoid_text or i.allergens && q.avoid_any or coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)) && q.avoid_any)
             then public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
               i.allergens || coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)), q.avoid_labels, q.avoid_codes, q.avoid_terms) else '{}' end as hits
      from public.ingredients i
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id and v_avoid
     where i.status = 'approved' and i.id <> 'ing_aqua'
       and i.typical_use_max is distinct from 0   -- 0 là chất không được dùng
       and (p_ids is null or i.id = any(p_ids))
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
     order by case when p_worst_first then -s.score else s.score end desc, s.known desc, used desc, s.name_vi, s.id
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
   order by case when p_worst_first then -p.score else p.score end desc, p.known desc, p.used desc, p.name_vi, p.id;
end $fn$;
comment on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer, text, text[], boolean) is
  'Xếp hạng nguyên liệu theo làn da, match_score 0–100 giảm dần. Bỏ trống p_skin_type thì dùng hồ sơ da mặc định của người đang đăng nhập';

create function public.recommend_recipes_for_skin(
  p_skin_type text default null, p_concerns text[] default null, p_avoid_tags text[] default null, p_limit integer default 6,
  p_sensitivity text default null)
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
  select * into q from public.skin_rank_input(p_skin_type, p_concerns, p_avoid_tags, p_sensitivity);
  v_avoid := cardinality(q.avoid_labels) > 0;

  with items as (
    select r.id, r.product_type, ri.percentage as pct, i.typical_use_min as lo, i.skin_benefits, i.comedogenic_rating as com,
           case when v_avoid and (q.avoid_text or i.allergens && q.avoid_any or coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)) && q.avoid_any)
             then public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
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
comment on function public.recommend_recipes_for_skin(text, text[], text[], integer, text) is
  'Mặc định 6 công thức đang đăng hợp làn da nhất và đạt kiểm pháp lý Việt Nam. Bỏ trống p_skin_type thì dùng hồ sơ da mặc định của người đang đăng nhập';

create or replace function public.profile_recipe_fit(p_recipe_id text, p_profile_id uuid)
returns table (score integer, verdict text, skin_score integer, matched text[], conflicts text[])
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  p public.skin_profiles;
  show_names boolean;
  s_main integer;
  s_sens integer;
  v_traits text[];
  v_non_vegan boolean;
  v_nut boolean;
  v_hits text[];
  v_avoid text[];
  v_matched text[];
  v_conflicts text[] := '{}';
  v_score integer;
begin
  select * into p from public.skin_profiles x where x.id = p_profile_id and x.user_id = auth.uid();
  if not found then
    return;
  end if;
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) then
    return;
  end if;
  show_names := r.visibility <> 'premium' or public.is_premium() or coalesce(r.author_id = auth.uid(), false);

  select max(c.score) filter (where c.skin_type = p.skin_type), max(c.score) filter (where c.skin_type = 'sensitive')
    into s_main, s_sens
    from public.skin_compat_core(r.id) c;
  if s_main is null then
    return;  -- nhóm tóc, môi hoặc chưa có thành phần
  end if;

  select coalesce(array_agg(distinct u.code) filter (where u.code is not null), '{}'),
         coalesce(bool_or(not i.is_vegan), false),
         coalesce(bool_or('tree_nut' = any(i.allergens)), false)
    into v_traits, v_non_vegan, v_nut
    from public.recipe_items ri
    join public.ingredients i on i.id = ri.ingredient_id
    left join public.ingredient_skin_traits t on t.ingredient_id = i.id
    left join lateral unnest(coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens))) u (code) on true
   where ri.recipe_id = r.id and ri.percentage > 0;

  -- Dị ứng người dùng tự ghi (cách nhau bằng dấu phẩy, chấm phẩy hoặc xuống dòng), so với tên nguyên liệu
  if coalesce(btrim(p.allergies), '') <> '' then
    select array_agg(distinct i.name_vi order by i.name_vi) into v_hits
      from public.recipe_items ri
      join public.ingredients i on i.id = ri.ingredient_id
     where ri.recipe_id = r.id and ri.percentage > 0
       and exists (
         select 1 from regexp_split_to_table(lower(p.allergies), '\s*[,;\n]+\s*') a (term)
          where char_length(btrim(a.term)) >= 3
            and (position(btrim(a.term) in lower(i.name_vi)) > 0
                 or position(btrim(a.term) in lower(i.inci_name)) > 0
                 or position(btrim(a.term) in lower(coalesce(i.name_en, ''))) > 0
                 or btrim(a.term) = any(i.allergens)));
  end if;

  v_matched := array(select distinct ct.concern from public.skin_concern_traits ct
                      where ct.concern = any(p.concerns) and ct.trait = any(v_traits) order by ct.concern);

  if 'fragrance_free' = any(p.preferences) and v_traits && array['fragrance', 'essential_oil'] then
    v_conflicts := v_conflicts || 'Có hương liệu hoặc tinh dầu, trái với ưu tiên không hương liệu của bạn'::text;
  elsif 'essential_oil_free' = any(p.preferences) and 'essential_oil' = any(v_traits) then
    v_conflicts := v_conflicts || 'Có tinh dầu, trái với ưu tiên không tinh dầu của bạn'::text;
  end if;
  if 'vegan' = any(p.preferences) and v_non_vegan then
    v_conflicts := v_conflicts || 'Có nguyên liệu không thuần chay'::text;
  end if;
  if 'no_nut_oils' = any(p.preferences) and v_nut then
    v_conflicts := v_conflicts || 'Có dầu từ hạt cây, trái với ưu tiên không dầu hạt'::text;
  end if;
  if p.pregnant_or_nursing and 'retinoid' = any(v_traits) then
    v_conflicts := v_conflicts || 'Có retinoid, không nên dùng khi đang mang thai hoặc cho con bú'::text;
  end if;
  if cardinality(v_hits) > 0 then
    v_conflicts := v_conflicts || (case when show_names
      then 'Có thành phần trùng với dị ứng bạn đã ghi: ' || array_to_string(v_hits, ', ')
      else 'Có thành phần trùng với dị ứng bạn đã ghi' end);
  end if;

  -- Chất cần tránh đã chọn trong hồ sơ
  if p.avoid_ingredients <> '{}' then
    select array_agg(distinct h.label order by h.label) into v_avoid
      from (select array_agg(a.label order by a.label) as labels, jsonb_agg(to_jsonb(a.codes) order by a.label) as codes, array_agg(a.term order by a.label) as terms
              from public.skin_avoid_terms(p.avoid_ingredients) a) q
      join public.recipe_items ri on ri.recipe_id = r.id and ri.percentage > 0
      join public.ingredients i on i.id = ri.ingredient_id
      left join public.ingredient_skin_traits t on t.ingredient_id = i.id
     cross join lateral unnest(public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
             i.allergens || coalesce(t.traits, public.skin_default_traits(i.functions, i.allergens)), q.labels, q.codes, q.terms)) h (label);
    -- Ba ưu tiên ở trên đã có câu riêng
    v_avoid := array(select a from unnest(v_avoid) a
                      where not (a in ('hương liệu', 'tinh dầu') and p.preferences && array['fragrance_free', 'essential_oil_free'])
                        and not (a = 'dầu hạt cây' and 'no_nut_oils' = any(p.preferences)));
    if v_avoid <> '{}' then
      v_conflicts := v_conflicts || ('Có chất bạn cần tránh: ' || array_to_string(v_avoid, ', '));
    end if;
  end if;

  v_score := least(98, round(case p.sensitivity when 'high' then 0.6 * s_main + 0.4 * s_sens
                                                when 'medium' then 0.8 * s_main + 0.2 * s_sens
                                                else s_main end)
                       + least(12, 4 * cardinality(v_matched)))::integer;
  -- Có xung đột thì tối đa ở mức "Không khuyến nghị"
  if cardinality(v_conflicts) > 0 then
    v_score := least(v_score, 40);
  end if;

  return query select v_score, public.skin_verdict(v_score), s_main, v_matched, v_conflicts;
end $$;

revoke execute on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer, text, text[], boolean),
  public.recommend_recipes_for_skin(text, text[], text[], integer, text) from public;
grant execute on function public.rank_ingredients_for_skin(text, text[], text[], text, integer, integer, text, text[], boolean),
  public.recommend_recipes_for_skin(text, text[], text[], integer, text) to anon, authenticated;
