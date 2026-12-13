-- Lô 28: gợi ý từ tủ nguyên liệu bỏ qua món đã dùng hết (amount_g = 0).
--   Mẻ đã ghi có thể trừ lượng khỏi tủ; món về 0 g không còn tính là "có".

create or replace function public.pantry_matches(p_max_missing int default 3)
returns table (recipe_id text, slug text, title_vi text, category text, required int, have int, missing text[])
language sql stable security invoker set search_path = '' as $fn$
  with req as (
    select ri.recipe_id, ri.ingredient_id
    from public.recipe_items ri
    join public.recipes r on r.id = ri.recipe_id and r.status = 'published'
    where not ri.is_optional and ri.ingredient_id <> 'ing_aqua'
    group by ri.recipe_id, ri.ingredient_id
  ), agg as (
    select q.recipe_id,
           count(*)::int as required,
           count(p.ingredient_id)::int as have,
           array_agg(i.name_vi order by i.name_vi) filter (where p.ingredient_id is null) as missing
    from req q
    join public.ingredients i on i.id = q.ingredient_id
    left join public.my_pantry p on p.ingredient_id = q.ingredient_id and p.user_id = auth.uid() and (p.amount_g is null or p.amount_g > 0)
    group by q.recipe_id
  )
  select a.recipe_id, r.slug, r.title_vi, r.category, a.required, a.have, coalesce(a.missing, '{}')
  from agg a join public.recipes r on r.id = a.recipe_id
  where a.required - a.have <= least(greatest(coalesce(p_max_missing, 3), 0), 20)
  order by a.required - a.have, a.have desc, r.title_vi
  limit 100
$fn$;
