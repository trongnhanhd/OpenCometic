-- OpenCosmetic – G4 "Hồ sơ PIF": bản nháp hồ sơ thông tin sản phẩm theo ASEAN cho người mang công thức đi gia công.
--
--  * pif_dossiers: một hồ sơ chụp lại một phiên bản công thức (snapshot), sửa công thức gốc sau đó không đổi hồ sơ.
--    Thông tin hành chính (tổ chức chịu trách nhiệm, xưởng), lời quảng cáo và căn cứ, đường dẫn tệp đã tải lên.
--  * pif_materials: thẻ II, mỗi nguyên liệu một dòng (lô, nơi mua, tiêu chuẩn, COA, SDS, IFRA).
--  * pif_tests: thẻ III, kết quả phiếu kiểm nghiệm (vi sinh, kim loại nặng, ổn định, thử thách, pH).
--  * Chỉ chủ hồ sơ đọc và ghi; điều hành viên và quản trị viên cũng không đọc được.
--  * Lập hồ sơ qua create_pif_dossier(): chỉ gói Pro, chỉ công thức của chính mình hoặc công thức mở CC BY-SA 4.0
--    đã xuất bản. Công thức Pro và Đặt thiết kế cần giấy phép thương mại (đợt sau).
--  * Hồ sơ không bao giờ chuyển sang 'ready' khi chưa có báo cáo đánh giá an toàn đã ký và lý lịch người đánh giá.
--  * Tệp nằm trong bucket riêng tư "pif", thư mục mang id chủ hồ sơ (chỉ tạo khi có schema storage).

create table public.pif_dossiers (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipe_id          text references public.recipes (id) on delete set null,
  recipe_version     integer not null,
  snapshot           jsonb not null,
  brand              text check (char_length(brand) <= 120),
  product_name       text check (char_length(product_name) <= 200),
  net_content        text check (char_length(net_content) <= 60),
  batch_code_rule    text check (char_length(batch_code_rule) <= 300),
  shelf_life_months  integer check (shelf_life_months between 1 and 60),
  notification_no    text check (char_length(notification_no) <= 60),
  sensitive_use      boolean not null default false,
  claim_text         text check (char_length(claim_text) <= 500),
  claim_evidence     jsonb not null default '{}'::jsonb,
  responsible        jsonb not null default '{}'::jsonb,
  manufacturer       jsonb not null default '{}'::jsonb,
  gmp_path           text,
  stability_make_id  bigint references public.recipe_makes (id) on delete set null,
  safety_report_path text,
  assessor_name      text check (char_length(assessor_name) <= 200),
  assessor_cv_path   text,
  safety_signed_on   date,
  efficacy_path      text,
  template_ref       text not null,
  status             text not null default 'draft' check (status in ('draft', 'ready', 'archived')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index pif_dossiers_owner_idx on public.pif_dossiers (owner_id, updated_at desc);

create table public.pif_materials (
  dossier_id    uuid not null references public.pif_dossiers (id) on delete cascade,
  ingredient_id text not null check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  supplier_name text check (char_length(supplier_name) <= 200),
  lot_no        text check (char_length(lot_no) <= 100),
  spec_path     text,
  coa_path      text,
  sds_path      text,
  ifra_path     text,
  primary key (dossier_id, ingredient_id)
);

create table public.pif_tests (
  id          bigint generated always as identity primary key,
  dossier_id  uuid not null references public.pif_dossiers (id) on delete cascade,
  kind        text not null check (kind in ('micro', 'heavy_metal', 'ph', 'stability', 'challenge')),
  lab_name    text check (char_length(lab_name) <= 200),
  tested_on   date check (tested_on <= current_date),
  report_path text,
  results     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index pif_tests_dossier_idx on public.pif_tests (dossier_id, kind);

-- Chủ hồ sơ (dùng trong RLS của bảng con)
create or replace function public.pif_owns(p_dossier uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pif_dossiers d where d.id = p_dossier and d.owner_id = auth.uid())
$$;

-- Giữ nguyên bản chụp, kiểm tra mẻ thử ổn định thuộc chủ hồ sơ, chặn 'ready' khi thiếu đánh giá an toàn đã ký
create or replace function public.pif_dossiers_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if tg_op = 'UPDATE' then
    if new.owner_id <> old.owner_id or new.snapshot <> old.snapshot or new.recipe_version <> old.recipe_version
       or new.recipe_id is distinct from old.recipe_id and new.recipe_id is not null or new.template_ref <> old.template_ref
       or new.created_at <> old.created_at then
      raise exception 'Không sửa được bản chụp công thức của hồ sơ; hãy lập hồ sơ mới cho phiên bản mới';
    end if;
  end if;
  if new.stability_make_id is not null and new.stability_make_id is distinct from (case when tg_op = 'UPDATE' then old.stability_make_id end)
     and not exists (select 1 from public.recipe_makes m where m.id = new.stability_make_id and m.user_id = new.owner_id) then
    raise exception 'Chỉ gắn được mẻ của chính bạn';
  end if;
  if new.status = 'ready' and (new.safety_report_path is null or new.assessor_name is null or btrim(new.assessor_name) = ''
                               or new.assessor_cv_path is null or new.safety_signed_on is null) then
    raise exception 'Hồ sơ chỉ sẵn sàng khi có báo cáo đánh giá an toàn đã ký và lý lịch người đánh giá';
  end if;
  new.updated_at := now();
  return new;
end $fn$;
create trigger pif_dossiers_guard before insert or update on public.pif_dossiers
  for each row execute function public.pif_dossiers_guard();

alter table public.pif_dossiers enable row level security;
alter table public.pif_materials enable row level security;
alter table public.pif_tests enable row level security;

-- Không có policy insert cho pif_dossiers: chỉ lập qua create_pif_dossier()
create policy pif_dossiers_read on public.pif_dossiers for select to authenticated using (owner_id = auth.uid());
create policy pif_dossiers_update on public.pif_dossiers for update to authenticated
  using (owner_id = auth.uid() and public.is_premium()) with check (owner_id = auth.uid());
create policy pif_dossiers_delete on public.pif_dossiers for delete to authenticated using (owner_id = auth.uid());

create policy pif_materials_read on public.pif_materials for select to authenticated using (public.pif_owns(dossier_id));
create policy pif_materials_update on public.pif_materials for update to authenticated
  using (public.pif_owns(dossier_id) and public.is_premium()) with check (public.pif_owns(dossier_id));

create policy pif_tests_read on public.pif_tests for select to authenticated using (public.pif_owns(dossier_id));
create policy pif_tests_write on public.pif_tests for insert to authenticated
  with check (public.pif_owns(dossier_id) and public.is_premium());
create policy pif_tests_update on public.pif_tests for update to authenticated
  using (public.pif_owns(dossier_id) and public.is_premium()) with check (public.pif_owns(dossier_id));
create policy pif_tests_delete on public.pif_tests for delete to authenticated using (public.pif_owns(dossier_id));

grant select, update, delete on public.pif_dossiers to authenticated;
grant select, update on public.pif_materials to authenticated;
grant select, insert, update, delete on public.pif_tests to authenticated;

-- Bản chụp công thức: thông tin, nguyên liệu (kèm INCI, chức năng), pha, bước. Chạy theo quyền người gọi.
create or replace function public.pif_snapshot(p_recipe_id text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'recipe', jsonb_build_object(
      'id', r.id, 'slug', r.slug, 'title_vi', r.title_vi, 'category', r.category, 'product_type', r.product_type,
      'version', r.version, 'ph_min', r.ph_min, 'ph_max', r.ph_max, 'shelf_life_months', r.estimated_shelf_life_months,
      'storage_vi', r.storage_vi, 'benefits_vi', r.benefits_vi, 'usage_vi', r.usage_vi, 'contraindications_vi', r.contraindications_vi,
      'license', r.license, 'author_name', r.author_name, 'visibility', r.visibility, 'contains_water', r.contains_water,
      'label_claim_vi', r.label_claim_vi, 'inci_label', to_jsonb(r.inci_label), 'allergen_flags', to_jsonb(r.allergen_flags)),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'ingredient_id', i.id, 'name_vi', i.name_vi, 'name_en', i.name_en, 'inci_name', i.inci_name,
               'functions', to_jsonb(i.functions), 'allergens', to_jsonb(i.allergens), 'phase_code', ri.phase_code,
               'percentage', ri.percentage, 'is_qs', ri.is_qs, 'typical_max', i.typical_use_max)
             order by ri.percentage desc, ri.position)
        from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = r.id), '[]'::jsonb),
    'phases', coalesce((
      select jsonb_agg(jsonb_build_object('code', p.code, 'name_vi', p.name_vi, 'temp_min', p.temp_min, 'temp_max', p.temp_max) order by p.position)
        from public.recipe_phases p where p.recipe_id = r.id), '[]'::jsonb),
    'steps', coalesce((
      select jsonb_agg(jsonb_build_object('step_no', s.step_no, 'text_vi', s.text_vi) order by s.step_no)
        from public.recipe_steps s where s.recipe_id = r.id), '[]'::jsonb))
  from public.recipes r where r.id = p_recipe_id
$$;

-- Phạm vi lập hồ sơ: null nếu được, ngược lại là lý do
create or replace function public.pif_scope_error(r public.recipes)
returns text language sql stable set search_path = '' as $$
  select case
    when r.author_id = auth.uid() then null
    when r.visibility in ('premium', 'exclusive') then 'Công thức Pro và Đặt thiết kế cần giấy phép thương mại (sắp có)'
    when r.visibility = 'public' and r.status = 'published' and r.license = 'CC-BY-SA-4.0' then null
    else 'Chỉ lập hồ sơ cho công thức của bạn hoặc công thức mở CC BY-SA 4.0 đã xuất bản'
  end
$$;

create or replace function public.create_pif_dossier(p_recipe_id text)
returns uuid language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v_err text;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  if not public.is_premium() then raise exception 'Lập hồ sơ PIF dành cho thành viên gói Pro'; end if;
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) then raise exception 'Không tìm thấy công thức'; end if;
  v_err := public.pif_scope_error(r);
  if v_err is not null then raise exception '%', v_err; end if;
  if (select count(*) from public.pif_dossiers where owner_id = auth.uid()) >= 50 then
    raise exception 'Tối đa 50 hồ sơ; hãy xoá hồ sơ cũ';
  end if;
  insert into public.pif_dossiers (owner_id, recipe_id, recipe_version, snapshot, product_name, shelf_life_months, claim_text, template_ref)
  values (auth.uid(), r.id, r.version, public.pif_snapshot(r.id), r.title_vi,
          case when r.estimated_shelf_life_months between 1 and 60 then r.estimated_shelf_life_months end,
          left(r.label_claim_vi, 500),
          'Phiếu công bố: Phụ lục 01-MP Thông tư 06/2011/TT-BYT, sửa bởi Thông tư 34/2025/TT-BYT · rà soát 15/12/2026')
  returning id into v_id;
  insert into public.pif_materials (dossier_id, ingredient_id)
  select distinct v_id, ri.ingredient_id from public.recipe_items ri where ri.recipe_id = r.id and ri.ingredient_id ~ '^ing_[a-z0-9_]+$';
  return v_id;
end $fn$;
revoke all on function public.create_pif_dossier(text) from public, anon;
grant execute on function public.create_pif_dossier(text) to authenticated;
grant execute on function public.pif_snapshot(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Supabase Storage (bỏ qua khi không có schema storage)
-- ---------------------------------------------------------------------------
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Không có schema storage: bỏ qua bucket pif';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('pif', 'pif', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  execute $p$drop policy if exists pif_files_upload on storage.objects$p$;
  execute $p$drop policy if exists pif_files_view on storage.objects$p$;
  execute $p$drop policy if exists pif_files_remove on storage.objects$p$;
  -- Chỉ chủ thư mục; không có ngoại lệ cho điều hành viên
  execute $p$create policy pif_files_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'pif' and (storage.foldername(name))[1] = auth.uid()::text and public.is_premium())$p$;
  execute $p$create policy pif_files_view on storage.objects for select to authenticated
    using (bucket_id = 'pif' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  execute $p$create policy pif_files_remove on storage.objects for delete to authenticated
    using (bucket_id = 'pif' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
end
$do$;
