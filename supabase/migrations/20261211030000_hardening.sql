-- OpenCosmetic – các sửa đổi nhỏ sau review (11/12/2026) và công cụ cấp quyền quản trị.
--  * recipe_publish_blockers chỉ trả kết quả cho công thức người gọi được xem; khách không gọi được.
--  * unique_recipe_slug chỉ dùng nội bộ (không còn để dò slug của bản nháp người khác).
--  * recipe_publish_blockers_all(): một truy vấn cho trang /admin thay vì một lần gọi cho mỗi công thức.
--  * Nhãn INCI cộng dồn một chất xuất hiện ở nhiều dòng (khớp build_seed.py).
--  * grant_role_by_email(): cấp vai trò theo email, chỉ chạy được từ SQL Editor / psql (không qua API).

-- ---------------------------------------------------------------------------
-- Hàm tra cứu: không lộ thông tin công thức chưa xuất bản
-- ---------------------------------------------------------------------------
create or replace function public.recipe_publish_blockers(p_recipe_id text)
returns text[] language sql stable security definer set search_path = '' as $$
  select case
    when not exists (
      select 1 from public.recipes r
      where r.id = p_recipe_id
        and (r.status in ('published', 'archived') or r.author_id = auth.uid() or public.is_staff()
             or coalesce(current_setting('request.jwt.claims', true), '') = ''))
      then '{}'::text[]
    else (
      select coalesce(array_agg(w.id order by w.id), '{}')
      from public.safety_warnings w
      where w.severity = 'danger'
        and w.status in ('pending_review', 'needs_changes')
        and (
          (w.scope = 'recipe' and w.target_id = p_recipe_id)
          or (w.scope = 'ingredient' and w.target_id in (select i.ingredient_id from public.recipe_items i where i.recipe_id = p_recipe_id))
        ))
  end
$$;
revoke execute on function public.recipe_publish_blockers(text) from public, anon;
grant execute on function public.recipe_publish_blockers(text) to authenticated;

create or replace function public.recipe_publish_blockers_all()
returns table (recipe_id text, blockers text[])
language sql stable security definer set search_path = '' as $$
  select r.id, public.recipe_publish_blockers(r.id)
  from public.recipes r
  where public.is_staff() and r.status not in ('published', 'archived')
$$;
revoke execute on function public.recipe_publish_blockers_all() from public, anon;
grant execute on function public.recipe_publish_blockers_all() to authenticated;

revoke execute on function public.unique_recipe_slug(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Trường tự sinh: nhãn INCI cộng dồn
-- ---------------------------------------------------------------------------
create or replace function public.refresh_recipe_derived(p_recipe_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  v_label text[];
  v_allergens text[];
  v_vegan boolean;
  v_heating boolean;
  v_pres text[];
  v_allergen_label boolean;
  v_has_fragrance boolean;
  v_search text;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found then
    return;
  end if;

  -- Nhãn INCI: >1% giảm dần, ≤1% theo thứ tự xuất hiện, 0% (q.s. chỉnh pH) cuối cùng.
  -- Thành phần của hỗn hợp nhận % của hỗn hợp (gần đúng, như build_seed.py); một chất ở nhiều dòng thì cộng dồn.
  with items as (
    select ri.percentage, i.inci_components, ph.position * 1000 + ri.position as ord
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  ), comps as (
    select c.comp, sum(it.percentage) as pct, min(it.ord * 100 + c.n) as first_seen
    from items it, unnest(it.inci_components) with ordinality as c(comp, n)
    group by c.comp
  )
  select coalesce(array_agg(comp order by
           case when pct > 1 then 0 when pct > 0 then 1 else 2 end,
           case when pct > 1 then -pct else 0 end,
           first_seen), '{}')
    into v_label
  from comps;

  select coalesce(array_agg(distinct a order by a), '{}')
    into v_allergens
  from public.recipe_items ri
  join public.ingredients i on i.id = ri.ingredient_id, unnest(i.allergens) a
  where ri.recipe_id = p_recipe_id;

  select coalesce(bool_and(i.is_vegan), true),
         coalesce(bool_or('fragrance' = any (i.functions)), false),
         coalesce(bool_or('fragrance' = any (i.functions)
                          and ri.percentage > case when r.product_type = 'rinse_off' then 0.01 else 0.001 end), false)
    into v_vegan, v_has_fragrance, v_allergen_label
  from public.recipe_items ri
  join public.ingredients i on i.id = ri.ingredient_id
  where ri.recipe_id = p_recipe_id;

  select coalesce(bool_or(coalesce(temp_min, 0) > 0), false) into v_heating
  from public.recipe_phases where recipe_id = p_recipe_id;

  select coalesce(array_agg(inci_name order by ord), '{}') into v_pres
  from (
    select i.inci_name, min(ph.position * 1000 + ri.position) as ord
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id and i.functions && array['preservative', 'preservative_booster']
    group by i.inci_name
  ) s;

  select lower(concat_ws(' ', r.title_vi, r.title_en, r.description_vi,
                         (select string_agg(i.name_vi, ' ' order by ph.position, ri.position) from public.recipe_items ri
                          join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
                          join public.ingredients i on i.id = ri.ingredient_id where ri.recipe_id = p_recipe_id),
                         array_to_string(v_label, ' ')))
    into v_search;

  update public.recipes
     set inci_label = v_label,
         allergen_flags = v_allergens,
         is_vegan = v_vegan,
         requires_heating = v_heating,
         preservative_system = v_pres,
         requires_allergen_labelling = v_allergen_label,
         search_text = v_search
   where id = p_recipe_id;

  -- Tag tự động
  delete from public.recipe_tags where recipe_id = p_recipe_id and tag_id in ('vegan', 'nut_free', 'fragrance_free');
  insert into public.recipe_tags (recipe_id, tag_id)
  select p_recipe_id, t.id
  from public.tags t
  where (t.id = 'vegan' and v_vegan)
     or (t.id = 'nut_free' and not ('tree_nut' = any (v_allergens)))
     or (t.id = 'fragrance_free' and not v_has_fragrance)
  on conflict do nothing;
end $$;

revoke execute on function public.refresh_recipe_derived(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Cấp vai trò theo email (dùng để tạo tài khoản quản trị đầu tiên)
-- Mọi lần đổi vai trò được ghi vào moderation_events (entity_type = 'profile').
-- Cách dùng trong Supabase SQL Editor, sau khi người đó đã đăng nhập ít nhất một lần:
--   select public.grant_role_by_email('ten@example.com', 'admin');
-- ---------------------------------------------------------------------------
alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile'));

create or replace function public.grant_role_by_email(p_email text, p_role text default 'admin')
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_old text;
begin
  if auth.uid() is not null then
    raise exception 'Chỉ chạy được từ SQL Editor hoặc psql. Trong ứng dụng, quản trị viên đổi vai trò ở trang Kiểm duyệt.';
  end if;
  if p_role not in ('member', 'moderator', 'admin') then
    raise exception 'Vai trò không hợp lệ: %', p_role;
  end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'Chưa có tài khoản cho %. Người đó cần đăng nhập bằng liên kết email ít nhất một lần trước.', p_email;
  end if;
  select role into v_old from public.profiles where id = v_id for update;
  if v_old is null then
    raise exception 'Tài khoản % chưa có hồ sơ', p_email;
  end if;
  update public.profiles set role = p_role where id = v_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('profile', v_id::text, v_old, p_role, null, 'Cấp vai trò từ SQL Editor: ' || lower(trim(p_email)));
  return format('%s: %s -> %s', p_email, v_old, p_role);
end $$;
revoke execute on function public.grant_role_by_email(text, text) from public, anon, authenticated;
