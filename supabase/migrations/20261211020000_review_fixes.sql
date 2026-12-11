-- OpenCosmetic – sửa các lỗi tìm thấy khi review (11/12/2026) và thêm mô hình "phiên bản mới / bản phái sinh".
--
--  1. Giới hạn pháp lý cộng dồn khi một nguyên liệu xuất hiện ở nhiều dòng.
--  2. Chất bảo quản: dưới liều tối thiểu là lỗi; hệ bảo quản phải phủ cả vi khuẩn lẫn nấm.
--  3. Mọi thay đổi bảng recipes đi qua hàm (save_recipe, fork_recipe, set_recipe_status):
--     không còn quyền INSERT/UPDATE trực tiếp qua Data API, nên không thể gửi duyệt hay xuất bản tắt.
--  4. Trigger kiểm tra lại khi xuất bản: validate_recipe, cảnh báo bảo quản đã duyệt, cấm tự xuất bản.
--  5. Đề xuất cảnh báo của thành viên: chỉ cho công thức, tối đa 5 đề xuất/24 giờ,
--     không hiện công khai trước khi được duyệt (trừ cảnh báo do hệ thống/biên tập tạo).
--  6. Cấm tự duyệt: không đổi được người tạo cảnh báo; tác giả công thức không duyệt cảnh báo
--     của công thức mình; không xoá cảnh báo nguy hiểm đang chờ; mọi lần xoá được ghi lịch sử.
--  7. Công thức đã xuất bản không sửa trực tiếp. Tác giả tạo phiên bản mới (bản sao, phiên bản + 1);
--     khi phiên bản mới được xuất bản, bản cũ chuyển sang "archived" và trỏ tới bản mới.
--     Người khác tạo bản phái sinh (phiên bản 1, ghi nguồn bản gốc theo CC BY-SA).

-- ---------------------------------------------------------------------------
-- Cột mới và ràng buộc
-- ---------------------------------------------------------------------------
alter table public.recipes
  add column forked_from    text references public.recipes (id) on delete set null,
  add column superseded_by  text references public.recipes (id) on delete set null,
  add column is_new_version boolean not null default false;
comment on column public.recipes.forked_from is 'Công thức gốc mà bản này được sao chép từ đó (phiên bản trước hoặc bản gốc của bản phái sinh).';
comment on column public.recipes.superseded_by is 'Phiên bản mới thay thế bản này (khi status = archived).';
comment on column public.recipes.is_new_version is 'true: phiên bản mới của chính tác giả; false: bản phái sinh của người khác.';
create index recipes_forked_from_idx on public.recipes (forked_from);

-- Bản nháp có nước được lưu khi chưa nhập pH; validate_recipe (no_ph) chặn lúc gửi duyệt.
alter table public.recipes drop constraint water_needs_ph;
alter table public.recipes add constraint water_needs_ph
  check (not contains_water or status in ('draft', 'rejected') or (ph_min is not null and ph_max is not null));

-- Phạm vi tác dụng của chất bảo quản. Không đặt khoá ngoại vì seed nguyên liệu chạy sau migration.
create table public.preservative_coverage (
  ingredient_id text primary key check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  covers        text[] not null check (covers <@ array['bacteria', 'fungi'] and cardinality(covers) > 0),
  note          text
);
comment on table public.preservative_coverage is 'Chất bảo quản phủ vi khuẩn, nấm hay cả hai. Công thức có nước phải phủ đủ cả hai.';
insert into public.preservative_coverage (ingredient_id, covers, note) values
  ('ing_phenoxyethanol',   array['bacteria', 'fungi'], 'Phổ rộng, yếu hơn với nấm mốc; thường dùng kèm ethylhexylglycerin.'),
  ('ing_sodium_benzoate',  array['bacteria', 'fungi'], 'Chỉ hiệu quả ở pH thấp (≤ 5,5); mạnh với nấm men/mốc, vừa phải với vi khuẩn.'),
  ('ing_potassium_sorbate', array['fungi'],            'Chủ yếu chống nấm men và nấm mốc; không đủ một mình với vi khuẩn.')
on conflict (ingredient_id) do nothing;
alter table public.preservative_coverage enable row level security;
create policy preservative_coverage_read on public.preservative_coverage for select using (true);
create policy preservative_coverage_admin_write on public.preservative_coverage for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.preservative_coverage to anon, authenticated;
revoke insert, update, delete on public.preservative_coverage from anon;
grant insert, update, delete on public.preservative_coverage to authenticated;

-- ---------------------------------------------------------------------------
-- Quyền ghi trực tiếp qua Data API
-- ---------------------------------------------------------------------------
-- recipes: chỉ ghi qua hàm security definer. Xoá bản nháp vẫn được (policy recipes_delete).
drop policy recipes_insert on public.recipes;
drop policy recipes_update_author on public.recipes;
drop policy recipes_update_staff on public.recipes;
revoke insert, update on public.recipes from anon, authenticated;

-- Cảnh báo: chỉ sửa nội dung; trạng thái, người tạo, đối tượng chỉ đổi qua review_warning.
revoke update on public.safety_warnings from anon, authenticated;
grant update (text_vi, severity, category, source_ids) on public.safety_warnings to authenticated;

-- Bình luận: chỉ sửa nội dung; ẩn/hiện qua moderate_comment, không chuyển sang công thức khác.
revoke update on public.comments from anon, authenticated;
grant update (body) on public.comments to authenticated;

-- Công thức: công khai cả bản đã lưu trữ (phiên bản cũ) để liên kết và bản tải về cũ vẫn tra được.
drop policy recipes_read on public.recipes;
create policy recipes_read on public.recipes for select
  using (status in ('published', 'archived') or author_id = auth.uid() or public.is_staff());

-- Cảnh báo: cảnh báo nguy hiểm đang chờ chỉ hiện công khai nếu do hệ thống/biên tập tạo (created_by null).
-- Tác giả công thức thấy mọi cảnh báo gắn với công thức của mình để biết điều gì đang chặn xuất bản.
drop policy warnings_read on public.safety_warnings;
create policy warnings_read on public.safety_warnings for select
  using (status = 'approved'
         or (severity = 'danger' and status in ('pending_review', 'needs_changes') and created_by is null)
         or created_by = auth.uid()
         or public.is_staff()
         or (scope = 'recipe' and exists (select 1 from public.recipes r where r.id = target_id and r.author_id = auth.uid())));

-- ---------------------------------------------------------------------------
-- Hồ sơ: tên hiển thị quá dài không làm hỏng đăng ký
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 80), ''), 'Thành viên ' || substr(new.id::text, 1, 6))
  );
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Kiểm tra công thức
-- ---------------------------------------------------------------------------
create or replace function public.validate_recipe(p_recipe_id text)
returns table (level text, code text, message text)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  v_total numeric;
  v_items integer;
  v_cover text[];
  lim record;
  it record;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found or not (r.status in ('published', 'archived') or coalesce(r.author_id = auth.uid(), false) or public.is_staff()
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

  if not r.contains_water and exists (
       select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = p_recipe_id and i.phase_hint = 'water' and i.functions && array['solvent', 'botanical_extract']) then
    return query select 'error', 'water_flag', 'Công thức có nguyên liệu gốc nước (nước, nước ép, hydrosol…) nên phải đánh dấu “Chứa nước”.';
  end if;

  if r.contains_water then
    if not exists (select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
                   where ri.recipe_id = p_recipe_id and 'preservative' = any (i.functions)) then
      return query select 'error', 'no_preservative', 'Công thức có nước bắt buộc phải có chất bảo quản phổ rộng.';
    else
      -- Chỉ tính chất bảo quản đạt liều tối thiểu; tổng các dòng của cùng một chất
      select coalesce(array_agg(distinct c), '{}') into v_cover
      from (select ri.ingredient_id, sum(ri.percentage) as pct
            from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
      join public.ingredients i on i.id = s.ingredient_id
      join public.preservative_coverage pc on pc.ingredient_id = s.ingredient_id,
      unnest(pc.covers) c
      where s.pct >= coalesce(i.typical_use_min, 0);
      if not (v_cover @> array['bacteria', 'fungi']) then
        return query select 'error', 'preservative_spectrum',
          'Hệ bảo quản chưa phủ cả vi khuẩn lẫn nấm (ví dụ kali sorbat chỉ chống nấm). Thêm phenoxyethanol hoặc natri benzoat ở liều thường dùng.';
      end if;
    end if;
    if r.ph_min is null or r.ph_max is null then
      return query select 'error', 'no_ph', 'Công thức có nước phải ghi pH mục tiêu.';
    end if;
  end if;

  if r.ph_min is not null and r.ph_max is not null and r.ph_min > r.ph_max then
    return query select 'error', 'ph_range', 'pH tối thiểu đang lớn hơn pH tối đa.';
  end if;

  if coalesce(r.ph_max, 99) > 5.5 and exists (
       select 1 from public.recipe_items ri
       join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.basis = 'as_acid'
       where ri.recipe_id = p_recipe_id) then
    return query select 'error', 'acid_preservative_ph', 'Natri benzoat / kali sorbat chỉ hiệu quả khi pH ≤ 5,5. Hạ pH mục tiêu tối đa xuống 5,5 hoặc đổi chất bảo quản.';
  end if;

  -- Giới hạn pháp lý: cộng dồn mọi dòng của cùng một nguyên liệu
  for lim in
    select l.jurisdiction, l.ref, l.max_pct, l.basis, l.acid_factor, s.pct as percentage, s.n, i.name_vi
    from (select ri.ingredient_id, sum(ri.percentage) as pct, count(*) as n
          from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
    join public.regulatory_limits l on l.ingredient_id = s.ingredient_id and l.product_type in ('all', r.product_type)
    join public.ingredients i on i.id = s.ingredient_id
    where s.pct * l.acid_factor > l.max_pct
  loop
    return query select 'error', 'regulatory_limit',
      format('%s %s%%%s vượt giới hạn %s %s: tối đa %s%%%s.', lim.name_vi, round(lim.percentage, 3),
             case when lim.n > 1 then format(' (tổng %s dòng)', lim.n) else '' end,
             lim.jurisdiction, coalesce(lim.ref, ''),
             lim.max_pct, case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
  end loop;

  for it in
    select i.name_vi, ph.code, ri.percentage, ri.is_qs, ri.is_optional, i.phase_hint, i.functions,
           i.typical_use_min, i.typical_use_max, coalesce(ph.temp_min, 0) as hot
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
    if 'preservative' = any (it.functions) and it.typical_use_min is not null and it.percentage < it.typical_use_min then
      return query select 'error', 'preservative_dose',
        format('%s %s%% thấp hơn liều tối thiểu %s%%: chất bảo quản dưới liều không bảo vệ được sản phẩm.', it.name_vi, it.percentage, it.typical_use_min);
    elsif not it.is_qs and it.typical_use_min is not null and it.typical_use_max is not null
       and (it.percentage < it.typical_use_min or it.percentage > it.typical_use_max) then
      return query select 'notice', 'typical_use', format('%s %s%% nằm ngoài khoảng thường dùng %s–%s%%.', it.name_vi, it.percentage, it.typical_use_min, it.typical_use_max);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Trigger công thức: kiểm tra lại mọi thứ khi chuyển sang published
-- ---------------------------------------------------------------------------
create or replace function public.guard_recipe()
returns trigger language plpgsql set search_path = '' as $$
declare
  blockers text[];
  v_errors text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if tg_op = 'INSERT' and auth.uid() is not null and new.status <> 'draft' then
    raise exception 'Công thức mới phải bắt đầu ở trạng thái nháp';
  end if;

  if auth.uid() is not null and not public.is_staff()
     and new.status not in ('draft', 'pending_review')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được đổi công thức sang trạng thái %', new.status;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if auth.uid() is not null and new.author_id = auth.uid() then
      raise exception 'Không được tự xuất bản công thức của chính mình: cần một điều hành viên khác duyệt'
        using errcode = 'check_violation';
    end if;

    blockers := public.recipe_publish_blockers(new.id);
    if cardinality(blockers) > 0 then
      raise exception 'Không thể xuất bản: còn cảnh báo nguy hiểm chưa được duyệt (%)', array_to_string(blockers, ', ')
        using errcode = 'check_violation';
    end if;

    if tg_op = 'UPDATE' then
      select string_agg(v.message, ' ') into v_errors from public.validate_recipe(new.id) v where v.level = 'error';
      if v_errors is not null then
        raise exception 'Không thể xuất bản: công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
      end if;
      if new.contains_water and not exists (
           select 1 from public.safety_warnings w
           where w.scope = 'recipe' and w.target_id = new.id and w.severity = 'danger'
             and w.category = 'preservation' and w.status = 'approved') then
        raise exception 'Không thể xuất bản: công thức có nước cần một cảnh báo bảo quản mức nguy hiểm đã được duyệt'
          using errcode = 'check_violation';
      end if;
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Trigger cảnh báo
-- ---------------------------------------------------------------------------
create or replace function public.guard_warning()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_system boolean := coalesce(current_setting('opencosmetic.system_insert', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not v_system and not public.is_staff() then
      if new.scope <> 'recipe' then
        raise exception 'Thành viên chỉ đề xuất cảnh báo cho một công thức cụ thể; cảnh báo cho nguyên liệu do điều hành viên tạo';
      end if;
      if (select count(*) from public.safety_warnings
          where created_by = auth.uid() and created_at > now() - interval '24 hours') >= 5 then
        raise exception 'Bạn đã gửi 5 đề xuất cảnh báo trong 24 giờ qua. Hãy chờ điều hành viên xem xét trước khi gửi thêm.';
      end if;
    end if;
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
    if auth.uid() is not null and not v_system then
      new.created_by := auth.uid();
    end if;
    return new;
  end if;

  if new.created_by is distinct from old.created_by and auth.uid() is not null then
    raise exception 'Không được đổi người tạo cảnh báo';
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
    if auth.uid() is not null and old.created_by = auth.uid() then
      raise exception 'Người tạo không được tự duyệt cảnh báo của mình';
    end if;
    if auth.uid() is not null and new.scope = 'recipe' and exists (
         select 1 from public.recipes r where r.id = new.target_id and r.author_id = auth.uid()) then
      raise exception 'Tác giả công thức không được tự duyệt cảnh báo của công thức mình';
    end if;
    new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
    new.reviewed_at := now();
  end if;
  return new;
end $$;

create or replace function public.guard_warning_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and old.severity = 'danger' and old.status in ('pending_review', 'needs_changes') then
    raise exception 'Không xoá cảnh báo nguy hiểm đang chờ duyệt. Hãy từ chối (rejected) để giữ lịch sử kiểm duyệt.';
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('warning', old.id, old.status, 'deleted', auth.uid(), left(old.text_vi, 200));
  return old;
end $$;

create trigger safety_warnings_guard_delete
  before delete on public.safety_warnings
  for each row execute function public.guard_warning_delete();

-- ---------------------------------------------------------------------------
-- Lưu công thức: không sửa trực tiếp bản đã xuất bản hoặc đã lưu trữ
-- ---------------------------------------------------------------------------
create or replace function public.save_recipe(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_id text := nullif(p ->> 'id', '');
  r public.recipes;
  v_status text;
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
  else
    select * into r from public.recipes where id = v_id for update;
    if not found then
      raise exception 'Không tìm thấy công thức %', v_id;
    end if;
    if r.status in ('published', 'archived') then
      raise exception 'Công thức đã xuất bản không sửa trực tiếp được. Hãy tạo phiên bản mới (tác giả) hoặc bản phái sinh.';
    end if;
    if not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
      raise exception 'Bạn chỉ sửa được công thức nháp hoặc bị từ chối của chính mình';
    end if;
    v_status := case r.status when 'rejected' then 'draft' else r.status end;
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
-- Phiên bản mới / bản phái sinh
-- ---------------------------------------------------------------------------
create or replace function public.fork_recipe(p_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s public.recipes;
  r public.recipes;
  v_new boolean;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để tạo phiên bản mới hoặc bản phái sinh';
  end if;
  select * into s from public.recipes where id = p_id;
  if not found or s.status <> 'published' then
    raise exception 'Chỉ tạo được phiên bản mới hoặc bản phái sinh từ công thức đang xuất bản';
  end if;
  v_new := coalesce(s.author_id = auth.uid(), false);

  -- Đã có bản đang soạn từ công thức này thì mở lại bản đó
  select * into r from public.recipes
  where forked_from = s.id and author_id = auth.uid() and status in ('draft', 'pending_review', 'rejected')
  order by created_at desc limit 1;
  if found then
    return jsonb_build_object('id', r.id, 'slug', r.slug, 'status', r.status, 'version', r.version, 'existing', true);
  end if;

  insert into public.recipes (slug, title_vi, title_en, description_vi, category, product_type, contains_water, difficulty,
                              default_batch_g, ph_min, ph_max, estimated_shelf_life_months, skin_types, active_time_min,
                              cost_tier, storage_vi, author_id, author_name, version, status, source_ids, forked_from, is_new_version)
  values (public.unique_recipe_slug(case when v_new then s.slug || '-v' || (s.version + 1) else s.slug end),
          s.title_vi, s.title_en, s.description_vi, s.category, s.product_type, s.contains_water, s.difficulty,
          s.default_batch_g, s.ph_min, s.ph_max, s.estimated_shelf_life_months, s.skin_types, s.active_time_min,
          s.cost_tier, s.storage_vi, auth.uid(), (select display_name from public.profiles where id = auth.uid()),
          case when v_new then s.version + 1 else 1 end, 'draft', s.source_ids, s.id, v_new)
  returning * into r;

  insert into public.recipe_phases (recipe_id, code, name_vi, temp_min, temp_max, position)
  select r.id, code, name_vi, temp_min, temp_max, position from public.recipe_phases where recipe_id = s.id;
  insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage, is_qs, is_optional, note)
  select r.id, phase_code, position, ingredient_id, percentage, is_qs, is_optional, note from public.recipe_items where recipe_id = s.id;
  insert into public.recipe_steps (recipe_id, step_no, text_vi)
  select r.id, step_no, text_vi from public.recipe_steps where recipe_id = s.id;
  insert into public.recipe_equipment (recipe_id, equipment_id)
  select r.id, equipment_id from public.recipe_equipment where recipe_id = s.id;
  insert into public.recipe_tags (recipe_id, tag_id)
  select r.id, tag_id from public.recipe_tags where recipe_id = s.id;
  perform public.refresh_recipe_derived(r.id);

  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', r.id, null, 'draft', auth.uid(),
          case when v_new then format('Phiên bản %s của %s', r.version, s.id) else format('Bản phái sinh của %s', s.id) end);

  return jsonb_build_object('id', r.id, 'slug', r.slug, 'status', r.status, 'version', r.version, 'existing', false);
end $$;

-- ---------------------------------------------------------------------------
-- Đổi trạng thái
-- ---------------------------------------------------------------------------
create or replace function public.set_recipe_status(p_id text, p_status text, p_note text default null)
returns public.recipes
language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  old_status text;
  v_errors text;
  v_prev text;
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
  end if;

  -- Quy tắc 7: công thức có nước luôn cần một cảnh báo bảo quản mức nguy hiểm, tạo khi gửi duyệt
  if p_status = 'pending_review' and r.contains_water and not exists (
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

  update public.recipes
     set status = p_status,
         reviewed_by = case when p_status in ('published', 'rejected') then auth.uid() else reviewed_by end,
         reviewed_at = case when p_status in ('published', 'rejected') then now() else reviewed_at end
   where id = p_id
  returning * into r;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', p_id, old_status, p_status, auth.uid(), p_note);

  -- Xuất bản phiên bản mới: bản trước chuyển sang lưu trữ và trỏ tới bản mới
  if p_status = 'published' and r.is_new_version and r.forked_from is not null then
    update public.recipes set status = 'archived', superseded_by = r.id
     where id = r.forked_from and status = 'published'
    returning id into v_prev;
    if v_prev is not null then
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('recipe', v_prev, 'published', 'archived', auth.uid(), format('Thay bằng phiên bản %s (%s)', r.version, r.id));
    end if;
  end if;
  return r;
end $$;

revoke execute on function public.fork_recipe(text) from public, anon;
grant execute on function public.fork_recipe(text) to authenticated;
revoke execute on function public.save_recipe(jsonb) from public, anon;
grant execute on function public.save_recipe(jsonb) to authenticated;
revoke execute on function public.set_recipe_status(text, text, text) from public, anon;
grant execute on function public.set_recipe_status(text, text, text) to authenticated;
grant execute on function public.validate_recipe(text) to anon, authenticated;
revoke execute on function public.guard_warning_delete() from public, anon, authenticated;
