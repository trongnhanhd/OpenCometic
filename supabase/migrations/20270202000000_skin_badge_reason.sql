-- Huy hiệu "Không khuyên dùng" luôn kèm lý do: công thức dưới 50 điểm mà không trúng cảnh báo nào thì nêu điều bị trừ điểm nhiều nhất.
-- Chỉ thay recipe_skin_match(); search_recipes() gọi hàm này nên không phải đổi.

-- Chấm nhiều công thức đang đăng theo một làn da.
--   score    thang 5–98 như trang công thức; trùng chất cần tránh thì tối đa 40. null với nhóm tóc, môi.
--   warning  chất cần tránh, chất dễ bít tắc (từ 3/5, da dầu hoặc có mụn), hoặc chất dễ kích ứng (da nhạy cảm). Chỉ dùng chỉ số bít tắc có nguồn.
--            Dưới 50 điểm mà không có câu nào ở trên thì nêu điều bị trừ điểm nhiều nhất.
-- Chạy bằng quyền chủ bảng vì phải đọc bảng thành phần. Công thức Pro mà người xem chưa mở được thì không nêu tên nguyên liệu,
-- và không dò theo tên tự ghi: nếu không, ai cũng có thể thử từng tên để biết công thức có gì.
create or replace function public.recipe_skin_match(p_ids text[], p_skin_type text, p_concerns text[] default '{}', p_avoid_tags text[] default '{}', p_sensitivity text default null)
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
         nullif(concat_ws('. ', coalesce(nullif(concat_ws('. ',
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
                else 'Có chất cần lưu ý cho da nhạy cảm' end), ''),
             case when s.base + least(12, 4 * coalesce(helped.n, 0)) < 50 then 'Bị trừ điểm vì ' || lower(left(s.con, 1)) || substr(s.con, 2) end),
           case when not r.open and q.avoid_text then 'Chưa đối chiếu được tên chất bạn tự ghi' end), '')
    from r
    left join found f on f.id = r.id
    left join labels on labels.id = r.id
    left join helped on helped.id = r.id
    left join lateral (
      -- Giống profile_recipe_fit
      select round((1 - q.sens_share) * max(c.score) filter (where c.skin_type = p_skin_type)
                   + q.sens_share * max(c.score) filter (where c.skin_type = 'sensitive'))::integer as base,
             (array_agg(c.cons -> 0 ->> 'label' order by c.skin_type <> p_skin_type) filter (where c.skin_type in (p_skin_type, 'sensitive') and c.cons <> '[]'))[1] as con
        from public.skin_compat_core(r.id) c) s on true;
end $$;
