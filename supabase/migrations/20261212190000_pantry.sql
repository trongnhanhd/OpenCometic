-- Lô 11: tủ nguyên liệu.
--   * my_pantry: nguyên liệu thành viên đang có (riêng tư).
--   * pantry_matches(): công thức đã xuất bản người xem đọc được (RLS của recipes áp dụng), xếp theo số nguyên liệu bắt buộc
--     còn thiếu. Nước cất (ing_aqua) coi như luôn có; nguyên liệu tuỳ chọn không tính.

create table public.my_pantry (
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (user_id, ingredient_id)
);

alter table public.my_pantry enable row level security;
create policy my_pantry_all on public.my_pantry for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.my_pantry from anon, authenticated;
grant select, delete on public.my_pantry to authenticated;
grant insert (ingredient_id) on public.my_pantry to authenticated;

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
    left join public.my_pantry p on p.ingredient_id = q.ingredient_id and p.user_id = auth.uid()
    group by q.recipe_id
  )
  select a.recipe_id, r.slug, r.title_vi, r.category, a.required, a.have, coalesce(a.missing, '{}')
  from agg a join public.recipes r on r.id = a.recipe_id
  where a.required - a.have <= least(greatest(coalesce(p_max_missing, 3), 0), 20)
  order by a.required - a.have, a.have desc, r.title_vi
  limit 100
$fn$;
revoke execute on function public.pantry_matches(int) from public, anon;
grant execute on function public.pantry_matches(int) to authenticated;
