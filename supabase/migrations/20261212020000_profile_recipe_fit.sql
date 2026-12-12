-- Đánh giá độ phù hợp của công thức với hồ sơ da của người dùng
--   1. Tự động: profile_recipe_fit chấm công thức theo một hồ sơ da (loại da, độ nhạy cảm, vấn đề da,
--      ưu tiên, dị ứng đã ghi, mang thai / cho con bú) và nêu các điểm xung đột.
--   2. Người dùng tự ghi nhận: sau khi dùng, chọn Hợp / Bình thường / Không hợp cho từng hồ sơ da.
--      Ghi nhận được tổng hợp ẩn danh theo loại da để người khác tham khảo; ghi chú chỉ người viết xem.

-- ---------------------------------------------------------------------------
-- Chấm công thức theo một hồ sơ da
-- ---------------------------------------------------------------------------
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
revoke execute on function public.profile_recipe_fit(text, uuid) from public, anon;
grant execute on function public.profile_recipe_fit(text, uuid) to authenticated;

-- Gợi ý theo hồ sơ dùng chung cách chấm ở trên, bỏ công thức có xung đột
create or replace function public.suggest_recipes_for_profile(p_profile uuid, p_limit integer default 6)
returns table (recipe_id text, slug text, title_vi text, visibility text, score integer, verdict text, matched text[])
language sql stable security definer set search_path = '' as $$
  select x.id, x.slug, x.title_vi, x.visibility, f.score, f.verdict, f.matched
    from public.recipes x
    cross join lateral public.profile_recipe_fit(x.id, p_profile) f
   where x.status = 'published'
     and (x.visibility in ('public', 'premium') or (x.exclusive_for is not null and x.exclusive_for = auth.uid()))
     and x.category not in ('hair_care', 'lip_care')
     and cardinality(f.conflicts) = 0
   order by f.score desc, x.title_vi
   limit least(greatest(coalesce(p_limit, 6), 1), 50)
$$;

-- ---------------------------------------------------------------------------
-- Ghi nhận của người dùng
-- ---------------------------------------------------------------------------
create table public.recipe_skin_feedback (
  recipe_id    text not null references public.recipes (id) on delete cascade,
  profile_id   uuid not null references public.skin_profiles (id) on delete cascade,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  skin_type    text not null check (skin_type in ('dry', 'oily', 'combination', 'normal', 'sensitive')),
  sensitivity  text not null check (sensitivity in ('low', 'medium', 'high')),
  verdict      smallint not null check (verdict in (-1, 0, 1)),   -- 1 hợp, 0 bình thường, -1 không hợp
  note         text check (char_length(note) <= 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (recipe_id, profile_id)
);
create index recipe_skin_feedback_user_idx on public.recipe_skin_feedback (user_id);

alter table public.recipe_skin_feedback enable row level security;
create policy recipe_skin_feedback_read on public.recipe_skin_feedback for select to authenticated
  using (user_id = auth.uid());
revoke all on public.recipe_skin_feedback from anon, authenticated;
grant select on public.recipe_skin_feedback to authenticated;

-- Lưu / đổi / xoá (p_verdict null) ghi nhận cho một hồ sơ da
create or replace function public.set_recipe_skin_feedback(p_recipe_id text, p_profile_id uuid, p_verdict smallint, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  p public.skin_profiles;
begin
  select * into p from public.skin_profiles x where x.id = p_profile_id and x.user_id = auth.uid();
  if not found then
    raise exception 'Không tìm thấy hồ sơ da';
  end if;
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) or r.status not in ('published', 'archived') then
    raise exception 'Chỉ đánh giá được công thức đã xuất bản';
  end if;
  if p_verdict is null then
    delete from public.recipe_skin_feedback where recipe_id = p_recipe_id and profile_id = p_profile_id;
    return;
  end if;
  if p_verdict not in (-1, 0, 1) then
    raise exception 'Mức đánh giá không hợp lệ';
  end if;
  insert into public.recipe_skin_feedback (recipe_id, profile_id, user_id, skin_type, sensitivity, verdict, note)
  values (p_recipe_id, p_profile_id, auth.uid(), p.skin_type, p.sensitivity, p_verdict, nullif(btrim(p_note), ''))
  on conflict (recipe_id, profile_id) do update
    set verdict = excluded.verdict, note = excluded.note, skin_type = excluded.skin_type,
        sensitivity = excluded.sensitivity, updated_at = now();
end $$;
revoke execute on function public.set_recipe_skin_feedback(text, uuid, smallint, text) from public, anon;
grant execute on function public.set_recipe_skin_feedback(text, uuid, smallint, text) to authenticated;

-- Tổng hợp ẩn danh theo loại da (không kèm ghi chú, không kèm người viết)
create or replace function public.recipe_skin_feedback_summary(p_recipe_id text)
returns table (skin_type text, good integer, neutral integer, bad integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
begin
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) then
    return;
  end if;
  return query
    select f.skin_type, (count(*) filter (where f.verdict = 1))::integer,
           (count(*) filter (where f.verdict = 0))::integer, (count(*) filter (where f.verdict = -1))::integer
      from public.recipe_skin_feedback f
     where f.recipe_id = p_recipe_id
     group by f.skin_type;
end $$;
revoke execute on function public.recipe_skin_feedback_summary(text) from public;
grant execute on function public.recipe_skin_feedback_summary(text) to anon, authenticated;
