-- OpenCosmetic – soạn công thức trên web và kiểm tra tự động
-- Chuyển các quy tắc của data/tools/build_seed.py vào cơ sở dữ liệu để chạy khi thành viên lưu và gửi duyệt:
--   tổng 100%, chất bảo quản và pH cho công thức có nước, chất bảo quản dạng axit cần pH ≤ 5,5,
--   giới hạn pháp lý EU + ASEAN, nguyên liệu pha nguội không nằm trong pha nóng, nguyên liệu tùy chọn cần nước q.s.
-- Các trường tự sinh (nhãn INCI, dị ứng, thuần chay…) được tính lại mỗi lần lưu.

-- ---------------------------------------------------------------------------
-- Slug không trùng
-- ---------------------------------------------------------------------------
create or replace function public.unique_recipe_slug(p_base text, p_exclude_id text default null)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  base text := trim(both '-' from regexp_replace(
    translate(lower(normalize(coalesce(p_base, ''), NFC)),
              'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
              'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'),
    '[^a-z0-9]+', '-', 'g'));
  candidate text;
  n integer := 1;
begin
  if base = '' then
    base := 'cong-thuc';
  end if;
  base := left(base, 80);
  candidate := base;
  while exists (select 1 from public.recipes where slug = candidate and id is distinct from p_exclude_id) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end $$;

-- ---------------------------------------------------------------------------
-- Trường tự sinh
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
  -- Thành phần của hỗn hợp nhận % của hỗn hợp (gần đúng, như build_seed.py).
  with items as (
    select ri.percentage, i.inci_components, ph.position * 1000 + ri.position as ord
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  ), comps as (
    select c.comp, max(it.percentage) as pct, min(it.ord * 100 + c.n) as first_seen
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

-- ---------------------------------------------------------------------------
-- Kiểm tra công thức. level: error (chặn gửi duyệt/xuất bản) hoặc notice (chỉ lưu ý)
-- ---------------------------------------------------------------------------
create or replace function public.validate_recipe(p_recipe_id text)
returns table (level text, code text, message text)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  v_total numeric;
  v_items integer;
  lim record;
  it record;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found or not (r.status = 'published' or coalesce(r.author_id = auth.uid(), false) or public.is_staff()
                        or coalesce(current_setting('request.jwt.claims', true), '') = '') then  -- SQL Editor / psql
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;

  select count(*), coalesce(sum(percentage), 0) into v_items, v_total
  from public.recipe_items where recipe_id = p_recipe_id;

  if v_items = 0 then
    return query select 'error', 'no_items', 'Công thức chưa có nguyên liệu nào.';
  elsif abs(v_total - 100) > 0.001 then
    return query select 'error', 'total', format('Tổng phần trăm là %s%%, phải bằng 100%%. Dùng nước “vừa đủ” để bù phần còn lại.', round(v_total, 3));
  end if;

  if not exists (select 1 from public.recipe_steps where recipe_id = p_recipe_id) then
    return query select 'error', 'no_steps', 'Công thức chưa có bước thực hiện nào.';
  end if;

  if exists (select 1 from public.recipe_phases ph where ph.recipe_id = p_recipe_id
             and not exists (select 1 from public.recipe_items ri where ri.recipe_id = ph.recipe_id and ri.phase_code = ph.code)) then
    return query select 'error', 'empty_phase', 'Có pha chưa có nguyên liệu. Xoá pha đó hoặc thêm nguyên liệu.';
  end if;

  -- Nguyên liệu gốc nước mà không đánh dấu “có nước”
  if not r.contains_water and exists (
       select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = p_recipe_id and i.phase_hint = 'water' and i.functions && array['solvent', 'botanical_extract']) then
    return query select 'error', 'water_flag', 'Công thức có nguyên liệu gốc nước (nước, nước ép, hydrosol…) nên phải đánh dấu “Chứa nước”.';
  end if;

  if r.contains_water then
    if not exists (select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
                   where ri.recipe_id = p_recipe_id and 'preservative' = any (i.functions)) then
      return query select 'error', 'no_preservative', 'Công thức có nước bắt buộc phải có chất bảo quản phổ rộng.';
    end if;
    if r.ph_min is null or r.ph_max is null then
      return query select 'error', 'no_ph', 'Công thức có nước phải ghi pH mục tiêu.';
    end if;
  end if;

  if r.ph_min is not null and r.ph_max is not null and r.ph_min > r.ph_max then
    return query select 'error', 'ph_range', 'pH tối thiểu đang lớn hơn pH tối đa.';
  end if;

  -- Chất bảo quản dạng axit hữu cơ (natri benzoat, kali sorbat…) chỉ hiệu quả ở pH thấp
  if coalesce(r.ph_max, 99) > 5.5 and exists (
       select 1 from public.recipe_items ri
       join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.basis = 'as_acid'
       where ri.recipe_id = p_recipe_id) then
    return query select 'error', 'acid_preservative_ph', 'Natri benzoat / kali sorbat chỉ hiệu quả khi pH ≤ 5,5. Hạ pH mục tiêu tối đa xuống 5,5 hoặc đổi chất bảo quản.';
  end if;

  -- Giới hạn pháp lý (mọi khu vực có trong bảng, hiện là EU và ASEAN)
  for lim in
    select l.*, ri.percentage, i.name_vi
    from public.recipe_items ri
    join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.product_type in ('all', r.product_type)
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id and ri.percentage * l.acid_factor > l.max_pct
  loop
    return query select 'error', 'regulatory_limit',
      format('%s %s%% vượt giới hạn %s %s: tối đa %s%%%s.', lim.name_vi, lim.percentage, lim.jurisdiction, coalesce(lim.ref, ''),
             lim.max_pct, case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
  end loop;

  for it in
    select i.name_vi, ph.code, ri.percentage, ri.is_qs, ri.is_optional, i.phase_hint, i.typical_use_min, i.typical_use_max, coalesce(ph.temp_min, 0) as hot
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  loop
    if it.hot >= 60 and it.phase_hint = 'cool_down' then
      return query select 'error', 'cool_down_in_heat', format('%s là nguyên liệu pha nguội, không được cho vào pha %s đun từ %s °C.', it.name_vi, it.code, it.hot);
    end if;
    if it.is_optional and not exists (select 1 from public.recipe_items x where x.recipe_id = p_recipe_id and x.ingredient_id = 'ing_aqua' and x.is_qs) then
      return query select 'error', 'optional_without_qs', format('%s là tùy chọn nhưng công thức không có nước “vừa đủ” để bù khi bỏ ra.', it.name_vi);
    end if;
    if not it.is_qs and it.typical_use_min is not null and it.typical_use_max is not null
       and (it.percentage < it.typical_use_min or it.percentage > it.typical_use_max) then
      return query select 'notice', 'typical_use', format('%s %s%% nằm ngoài khoảng thường dùng %s–%s%%.', it.name_vi, it.percentage, it.typical_use_min, it.typical_use_max);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Lưu công thức (tạo mới hoặc sửa) trong một giao dịch
-- payload: { id?, title_vi, title_en, description_vi, category, product_type, contains_water, difficulty,
--            default_batch_g, ph_min, ph_max, estimated_shelf_life_months, active_time_min, cost_tier, storage_vi,
--            skin_types[], tag_ids[], equipment_ids[], steps[],
--            phases[{ code, name_vi, temp_min, temp_max, items[{ ingredient_id, percentage, is_qs, is_optional, note }] }] }
-- ---------------------------------------------------------------------------
create or replace function public.save_recipe(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_id text := nullif(p ->> 'id', '');
  r public.recipes;
  v_status text;
  v_version integer;
  ph jsonb;
  ph_pos bigint;
  item jsonb;
  item_pos bigint;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để lưu công thức';
  end if;
  if coalesce(trim(p ->> 'title_vi'), '') = '' then
    raise exception 'Công thức cần có tên';
  end if;
  if jsonb_array_length(coalesce(p -> 'phases', '[]')) > 10 or jsonb_array_length(coalesce(p -> 'steps', '[]')) > 40 then
    raise exception 'Công thức quá dài (tối đa 10 pha, 40 bước)';
  end if;

  if v_id is null then
    insert into public.recipes (slug, title_vi, category, product_type, author_id, author_name, status)
    values (public.unique_recipe_slug(coalesce(p ->> 'slug', p ->> 'title_vi')), trim(p ->> 'title_vi'), p ->> 'category', p ->> 'product_type',
            auth.uid(), (select display_name from public.profiles where id = auth.uid()), 'draft')
    returning * into r;
    v_status := 'draft';
    v_version := 1;
  else
    select * into r from public.recipes where id = v_id for update;
    if not found then
      raise exception 'Không tìm thấy công thức %', v_id;
    end if;
    if not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
      raise exception 'Bạn chỉ sửa được công thức nháp hoặc bị từ chối của chính mình';
    end if;
    -- Sửa bản đã xuất bản: tăng phiên bản và đưa về chờ duyệt. Sửa bản bị từ chối: về nháp.
    v_status := case r.status when 'published' then 'pending_review' when 'rejected' then 'draft' else r.status end;
    v_version := case when r.status = 'published' then r.version + 1 else r.version end;
    if v_status is distinct from r.status then
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('recipe', r.id, r.status, v_status, auth.uid(), 'Sửa nội dung');
    end if;
  end if;

  update public.recipes set
    title_vi = trim(p ->> 'title_vi'),
    title_en = nullif(trim(p ->> 'title_en'), ''),
    description_vi = nullif(trim(p ->> 'description_vi'), ''),
    category = p ->> 'category',
    product_type = p ->> 'product_type',
    contains_water = coalesce((p ->> 'contains_water')::boolean, false),
    difficulty = coalesce(p ->> 'difficulty', 'beginner'),
    default_batch_g = coalesce(nullif(p ->> 'default_batch_g', '')::numeric, 100),
    ph_min = nullif(p ->> 'ph_min', '')::numeric,
    ph_max = nullif(p ->> 'ph_max', '')::numeric,
    estimated_shelf_life_months = nullif(p ->> 'estimated_shelf_life_months', '')::integer,
    active_time_min = nullif(p ->> 'active_time_min', '')::integer,
    cost_tier = nullif(p ->> 'cost_tier', ''),
    storage_vi = nullif(trim(p ->> 'storage_vi'), ''),
    skin_types = coalesce(array(select jsonb_array_elements_text(p -> 'skin_types')), '{}'),
    version = v_version,
    status = v_status
  where id = r.id;

  delete from public.recipe_phases where recipe_id = r.id;      -- xoá kèm recipe_items
  delete from public.recipe_steps where recipe_id = r.id;
  delete from public.recipe_equipment where recipe_id = r.id;
  delete from public.recipe_tags where recipe_id = r.id;

  for ph, ph_pos in select * from jsonb_array_elements(coalesce(p -> 'phases', '[]')) with ordinality loop
    insert into public.recipe_phases (recipe_id, code, name_vi, temp_min, temp_max, position)
    values (r.id, upper(ph ->> 'code'), coalesce(nullif(trim(ph ->> 'name_vi'), ''), 'Pha ' || upper(ph ->> 'code')),
            nullif(ph ->> 'temp_min', '')::numeric, nullif(ph ->> 'temp_max', '')::numeric, ph_pos);
    for item, item_pos in select * from jsonb_array_elements(coalesce(ph -> 'items', '[]')) with ordinality loop
      insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage, is_qs, is_optional, note)
      values (r.id, upper(ph ->> 'code'), item_pos, item ->> 'ingredient_id', coalesce(nullif(item ->> 'percentage', '')::numeric, 0),
              coalesce((item ->> 'is_qs')::boolean, false), coalesce((item ->> 'is_optional')::boolean, false), nullif(trim(item ->> 'note'), ''));
    end loop;
  end loop;

  insert into public.recipe_steps (recipe_id, step_no, text_vi)
  select r.id, n, trim(s)
  from jsonb_array_elements_text(coalesce(p -> 'steps', '[]')) with ordinality as x(s, n)
  where trim(s) <> '';
  -- đánh số lại liên tục sau khi bỏ bước trống
  with renum as (select step_no, row_number() over (order by step_no) as rn from public.recipe_steps where recipe_id = r.id)
  update public.recipe_steps s set step_no = renum.rn + 1000 from renum where s.recipe_id = r.id and s.step_no = renum.step_no;
  update public.recipe_steps set step_no = step_no - 1000 where recipe_id = r.id;

  insert into public.recipe_equipment (recipe_id, equipment_id)
  select distinct r.id, e from jsonb_array_elements_text(coalesce(p -> 'equipment_ids', '[]')) e;

  insert into public.recipe_tags (recipe_id, tag_id)
  select distinct r.id, t from jsonb_array_elements_text(coalesce(p -> 'tag_ids', '[]')) t;

  perform public.refresh_recipe_derived(r.id);

  select * into r from public.recipes where id = r.id;
  return jsonb_build_object('id', r.id, 'slug', r.slug, 'status', r.status, 'version', r.version);
end $$;

-- ---------------------------------------------------------------------------
-- Đổi trạng thái: thêm bước kiểm tra trước khi gửi duyệt hoặc xuất bản
-- ---------------------------------------------------------------------------
create or replace function public.set_recipe_status(p_id text, p_status text, p_note text default null)
returns public.recipes
language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  old_status text;
  v_errors text;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  old_status := r.status;
  if not public.is_staff() then
    if r.author_id is distinct from auth.uid() or auth.uid() is null
       or p_status not in ('draft', 'pending_review')
       or old_status not in ('draft', 'pending_review') then
      raise exception 'Bạn không có quyền đổi trạng thái công thức này';
    end if;
  end if;

  if p_status in ('pending_review', 'published') then
    perform public.refresh_recipe_derived(p_id);
    select string_agg(v.message, ' ') into v_errors from public.validate_recipe(p_id) v where v.level = 'error';
    if v_errors is not null then
      raise exception 'Công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
    end if;
    -- Quy tắc 7: công thức có nước luôn cần một cảnh báo bảo quản mức nguy hiểm, được duyệt trước khi xuất bản
    if r.contains_water and not exists (
         select 1 from public.safety_warnings w
         where w.scope = 'recipe' and w.target_id = p_id and w.severity = 'danger' and w.category = 'preservation'
           and w.status <> 'rejected') then
      perform set_config('opencosmetic.system_insert', 'on', true);
      insert into public.safety_warnings (scope, target_id, severity, category, text_vi, created_by, created_by_name)
      values ('recipe', p_id, 'danger', 'preservation',
              'Sản phẩm có nước là môi trường cho vi khuẩn và nấm mốc phát triển. Bắt buộc dùng đúng chất bảo quản phổ rộng ở liều ghi trong công thức, kiểm tra pH sau khi pha, sát khuẩn dụng cụ và bao bì. Bỏ đi nếu thấy đổi màu, đổi mùi, tách lớp hoặc có đốm mốc.',
              null, 'Hệ thống OpenCosmetic');
      perform set_config('opencosmetic.system_insert', 'off', true);
    end if;
  end if;

  update public.recipes
     set status = p_status,
         reviewed_by = case when p_status in ('published', 'rejected') then auth.uid() else reviewed_by end,
         reviewed_at = case when p_status in ('published', 'rejected') then now() else reviewed_at end
   where id = p_id
  returning * into r;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', p_id, old_status, p_status, auth.uid(), p_note);
  return r;
end $$;

-- Cảnh báo do hệ thống tạo (created_by = null) để bất kỳ điều hành viên nào cũng duyệt được,
-- kể cả khi dự án chỉ có một quản trị viên. Cờ chỉ bật trong giao dịch của set_recipe_status.
create or replace function public.guard_warning()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
    if auth.uid() is not null and coalesce(current_setting('opencosmetic.system_insert', true), '') <> 'on' then
      new.created_by := auth.uid();
    end if;
    return new;
  end if;

  if (new.text_vi, new.severity, new.scope, new.target_id, new.category)
     is distinct from (old.text_vi, old.severity, old.scope, old.target_id, old.category)
     and new.status is not distinct from old.status then
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;

  if new.status is distinct from old.status and new.status <> 'pending_review' then
    if auth.uid() is not null and not public.is_staff() then
      raise exception 'Chỉ điều hành viên hoặc quản trị viên được duyệt cảnh báo';
    end if;
    if auth.uid() is not null and new.created_by = auth.uid() then
      raise exception 'Người tạo không được tự duyệt cảnh báo của mình';
    end if;
    new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
    new.reviewed_at := now();
  end if;
  return new;
end $$;

revoke execute on function public.save_recipe(jsonb) from public, anon;
revoke execute on function public.refresh_recipe_derived(text) from public, anon, authenticated;
revoke execute on function public.unique_recipe_slug(text, text) from public, anon;
grant execute on function public.save_recipe(jsonb) to authenticated;
grant execute on function public.unique_recipe_slug(text, text) to authenticated;
grant execute on function public.validate_recipe(text) to anon, authenticated;
