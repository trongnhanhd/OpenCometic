-- Huy hiệu hợp da trên thẻ công thức: search_recipes() nhận làn da của người xem, trả thêm skin_match_score và skin_warning,
-- và xếp được theo p_sort = 'skin_match'.
--
-- Điểm tính từ tỷ lệ % của từng nguyên liệu, nhưng so với liều phát huy tác dụng của chất đó (skin_compat_core), không lấy trung bình
-- cộng theo %. Trung bình theo % bị nước, dầu nền chi phối: kem bơ ca cao cho da khô chỉ được 60 trong khi trang công thức ghi 98.
-- Dùng chung một cách tính nên huy hiệu, trang công thức (profile_recipe_fit) và Phòng pha chế cho cùng một con số.

-- Tên nguyên liệu đứng giữa câu: "Dầu dừa" thành "dầu dừa", "Axit salicylic (BHA)" thành "axit salicylic", giữ nguyên "CI 77891"
create function public.name_in_sentence(p_name text)
returns text language sql immutable parallel safe set search_path = '' as $$
  select case when substr(n, 2, 1) ~ '[[:upper:][:digit:] .-]' then n else lower(left(n, 1)) || substr(n, 2) end
    from (select regexp_replace(p_name, '\s+\(.*\)$', '') as n) x
$$;

-- "a", "a và b", "a, b và 3 chất khác"
create function public.first_two(p_names text[])
returns text language sql immutable parallel safe set search_path = '' as $$
  select case cardinality(p_names) when 1 then p_names[1] when 2 then p_names[1] || ' và ' || p_names[2]
              else p_names[1] || ', ' || p_names[2] || ' và ' || (cardinality(p_names) - 2) || ' chất khác' end
$$;

-- Chấm nhiều công thức đang đăng theo một làn da.
--   score    thang 5–98 như trang công thức; trùng chất cần tránh thì tối đa 40. null với nhóm tóc, môi.
--   warning  chất cần tránh, chất dễ bít tắc (từ 3/5, da dầu hoặc có mụn), hoặc chất dễ kích ứng (da nhạy cảm). Chỉ dùng chỉ số bít tắc có nguồn.
-- Chạy bằng quyền chủ bảng vì phải đọc bảng thành phần. Công thức Pro mà người xem chưa mở được thì không nêu tên nguyên liệu,
-- và không dò theo tên tự ghi: nếu không, ai cũng có thể thử từng tên để biết công thức có gì.
create function public.recipe_skin_match(p_ids text[], p_skin_type text, p_concerns text[] default '{}', p_avoid_tags text[] default '{}', p_sensitivity text default null)
returns table (recipe_id text, score integer, warning text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  q record;
  v_pro boolean;
  v_uid uuid := auth.uid();
begin
  if p_skin_type is null or p_ids is null then
    return;
  end if;
  select * into q from public.skin_rank_input(p_skin_type, coalesce(p_concerns, '{}'), p_avoid_tags, coalesce(p_sensitivity, 'low'));
  v_pro := public.is_premium();

  return query
  with r as materialized (
    select x.id, x.visibility = 'public' or v_pro or coalesce(x.author_id = v_uid, false) as open
      from public.recipes x
     where x.id = any (p_ids) and x.status = 'published' and x.visibility in ('public', 'premium')
  ), it as materialized (
    select r.id, r.open, public.name_in_sentence(i.name_vi) as name, ri.percentage as pct, i.irritation_risk as irr,
           case when i.comedogenic_basis <> 'estimate' then i.comedogenic_rating end as com, t.traits,
           case when q.avoid_labels <> '{}' then
             public.skin_avoid_hits(i.id, concat_ws(' ', i.name_vi, i.name_en, i.inci_name, array_to_string(i.synonyms, ' ')),
               i.allergens || t.traits || case when i.is_vegan then '{}' else array['animal'] end,
               q.avoid_labels, q.avoid_codes, case when r.open then q.avoid_terms else array_fill(null::text, array[cardinality(q.avoid_labels)]) end)
           else '{}' end as hits
      from r
      join public.recipe_items ri on ri.recipe_id = r.id and ri.percentage > 0
      join public.ingredients i on i.id = ri.ingredient_id
      left join public.ingredient_skin_traits s on s.ingredient_id = i.id
     cross join lateral (select coalesce(s.traits, public.skin_default_traits(i.functions, i.allergens)) as traits) t
  ), found as (
    select it.id, it.open,
           array_agg(it.name order by it.pct desc, it.name) filter (where it.hits <> '{}') as avoid_names,
           array_agg(it.name || ' (' || it.com || '/5)' order by it.pct desc, it.name) filter (where it.com >= 3) as clog,
           array_agg(it.name order by it.pct desc, it.name) filter (where it.irr >= 4 or it.traits && array['fragrance', 'essential_oil']) as harsh
      from it group by it.id, it.open
  ), labels as (
    select it.id, string_agg(distinct x.l, ', ') as list from it cross join lateral unnest(it.hits) x (l) group by it.id
  ), helped as (
    select it.id, count(distinct ct.concern) as n
      from it cross join lateral unnest(it.traits) u (code)
      join public.skin_concern_traits ct on ct.trait = u.code and ct.concern = any (p_concerns)
     group by it.id
  )
  select r.id,
         case when s.base is not null then
           least(98, s.base + least(12, 4 * coalesce(helped.n, 0)), case when f.avoid_names is not null then 40 end)::integer end,
         nullif(concat_ws('. ',
           case when f.avoid_names is null then null
                when r.open then 'Chứa ' || public.first_two(f.avoid_names) || ', bạn đang tránh ' || labels.list
                else 'Có ' || labels.list || ', bạn đang tránh' end,
           -- Hai câu dưới là chuyện của da, không nhắc ở công thức cho tóc và môi
           case when s.base is null or f.clog is null or not (p_skin_type = 'oily' or q.acne) then null
                when r.open then 'Chứa ' || public.first_two(f.clog) || ', dễ gây bít tắc'
                else 'Có chất dễ gây bít tắc' end,
           -- Đã báo chất cần tránh thì không lặp lại bằng câu nhắc chung
           case when s.base is null or f.avoid_names is not null or f.harsh is null or not q.sensitive then null
                when r.open then 'Chứa ' || public.first_two(f.harsh) || ', lưu ý cho da nhạy cảm'
                else 'Có chất cần lưu ý cho da nhạy cảm' end,
           case when not r.open and q.avoid_text then 'Chưa đối chiếu được tên chất bạn tự ghi' end), '')
    from r
    left join found f on f.id = r.id
    left join labels on labels.id = r.id
    left join helped on helped.id = r.id
    left join lateral (
      -- Giống profile_recipe_fit
      select round((1 - q.sens_share) * max(c.score) filter (where c.skin_type = p_skin_type)
                   + q.sens_share * max(c.score) filter (where c.skin_type = 'sensitive'))::integer as base
        from public.skin_compat_core(r.id) c) s on true;
end $$;

-- Bốn tham số mới đều có giá trị mặc định, nên các lời gọi cũ giữ nguyên kết quả.
--   p_user_*  làn da của người xem. Khác p_skin_type: không lọc bớt công thức nào. Bỏ trống p_user_skin_type thì hai cột mới là null
--   p_sort    thêm 'skin_match': hợp làn da nhất trước, công thức không chấm được (tóc, môi) xếp cuối
drop function public.search_recipes(text, text, text[], text, text[], text, text, integer, integer, boolean);
create function public.search_recipes(
  p_category   text    default null,
  p_skin_type  text    default null,
  p_region     text[]  default null,
  p_difficulty text    default null,
  p_tags       text[]  default null,
  p_search     text    default null,
  p_sort       text    default null,
  p_limit      integer default 12,
  p_offset     integer default 0,
  p_is_pro     boolean default null,
  p_user_skin_type   text   default null,
  p_user_concerns    text[] default '{}',
  p_user_avoid_tags  text[] default '{}',
  p_user_sensitivity text   default null
)
returns jsonb
language plpgsql stable security invoker
set search_path = ''
-- Điều kiện nào để trống thì bộ lập kế hoạch bỏ hẳn, nhờ vậy vẫn dùng được chỉ mục
set plan_cache_mode = force_custom_plan
as $$
declare
  v_words text[] := public.search_patterns(p_search);
  v_sort  text   := coalesce(p_sort, case when p_skin_type is null then 'name' else 'fit' end);
  v_out   jsonb;
begin
  if v_sort not in ('name', 'rating', 'fit', 'skin_match') then
    raise exception 'p_sort chỉ nhận name, rating, fit, skin_match' using errcode = '22023';
  end if;
  if p_skin_type not in ('dry', 'oily', 'combination', 'normal', 'sensitive') then
    raise exception 'p_skin_type không hợp lệ' using errcode = '22023';
  end if;

  with hit as materialized (
    select f.recipe_id, f.title_vi, f.rating_avg, f.rating_count
      from public.recipe_facets f
     where (p_is_pro is null or f.is_pro = p_is_pro)
       and (p_category is null or f.category = p_category)
       and (p_difficulty is null or f.difficulty = p_difficulty)
       and (p_region is null or f.target_regions @> p_region)
       and (p_tags is null or f.tags @> p_tags)
       and (v_words is null or f.recipe_id in (select r.id from public.recipes r where r.search_plain like any (v_words)))
  ),
  fit as materialized (
    select s.recipe_id, s.score, s.verdict
      from public.recipe_skin_scores(p_skin_type, case when p_skin_type is null then '{}' else array(select h.recipe_id from hit h) end) s
     where s.score >= 50
  ),
  kept as materialized (
    select h.*, fit.score, fit.verdict
      from hit h left join fit on fit.recipe_id = h.recipe_id
     where p_skin_type is null or fit.recipe_id is not null
  ),
  -- Xếp theo làn da thì phải chấm mọi công thức khớp bộ lọc; cách xếp khác chỉ chấm những thẻ của trang này (ở dưới)
  mine as materialized (
    select m.*
      from public.recipe_skin_match(case when v_sort = 'skin_match' and p_user_skin_type is not null then array(select k.recipe_id from kept k) end,
             p_user_skin_type, p_user_concerns, p_user_avoid_tags, p_user_sensitivity) m
  ),
  page as materialized (
    select k.recipe_id, k.score, k.verdict,
           row_number() over (order by
             -- Chưa có đánh giá xếp cuối; bằng điểm thì nhiều đánh giá hơn đứng trước
             case when v_sort = 'rating' then k.rating_avg end desc nulls last,
             case when v_sort = 'rating' then k.rating_count end desc nulls last,
             case when v_sort = 'fit' then k.score end desc nulls last,
             mine.score desc nulls last,
             k.title_vi, k.recipe_id) as n
      from kept k left join mine on mine.recipe_id = k.recipe_id
     order by n
     limit least(greatest(coalesce(p_limit, 12), 1), 500)
    offset greatest(coalesce(p_offset, 0), 0)
  ),
  badge as materialized (
    select * from mine
    union all
    select m.*
      from public.recipe_skin_match(case when v_sort <> 'skin_match' and p_user_skin_type is not null then array(select p.recipe_id from page p) end,
             p_user_skin_type, p_user_concerns, p_user_avoid_tags, p_user_sensitivity) m
  )
  select jsonb_build_object(
           'total_count', (select count(*) from kept),
           'items', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', r.id, 'slug', r.slug, 'title_vi', r.title_vi, 'title_en', r.title_en, 'description_vi', r.description_vi,
                      'category', r.category, 'product_type', r.product_type, 'difficulty', r.difficulty,
                      'skin_types', f.skin_types, 'target_regions', f.target_regions, 'tags', f.tags, 'allergen_flags', r.allergen_flags,
                      'is_pro', f.is_pro, 'rating_avg', f.rating_avg, 'rating_count', f.rating_count, 'make_count', f.make_count,
                      'skin_score', p.score, 'skin_verdict', p.verdict,
                      'skin_match_score', b.score, 'skin_warning', b.warning) order by p.n)
               from page p
               join public.recipe_facets f on f.recipe_id = p.recipe_id
               join public.recipes r on r.id = p.recipe_id
               left join badge b on b.recipe_id = p.recipe_id), '[]'))
    into v_out;
  return v_out;
end $$;

revoke execute on function public.name_in_sentence(text), public.first_two(text[]), public.recipe_skin_match(text[], text, text[], text[], text),
  public.search_recipes(text, text, text[], text, text[], text, text, integer, integer, boolean, text, text[], text[], text) from public;
grant execute on function public.name_in_sentence(text), public.first_two(text[]), public.recipe_skin_match(text[], text, text[], text[], text),
  public.search_recipes(text, text, text[], text, text[], text, text, integer, integer, boolean, text, text[], text[], text) to anon, authenticated;
