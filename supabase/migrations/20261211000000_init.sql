-- OpenCosmetic – lược đồ khởi đầu cho Supabase (PostgreSQL 15+)
-- Dựa trên opencosmetic-data SCHEMA.md v1.1.0.
-- Nguyên tắc:
--   * Mọi công thức và cảnh báo mới đều bắt đầu ở trạng thái chờ duyệt.
--   * Chỉ moderator/admin được duyệt; người tạo không tự duyệt cảnh báo của mình.
--   * Công thức KHÔNG thể chuyển sang `published` khi còn cảnh báo `danger` liên quan chưa được duyệt
--     (chặn ở tầng cơ sở dữ liệu bằng trigger, kể cả khi sửa trực tiếp bằng SQL).
--   * Mọi lần chuyển trạng thái được ghi vào moderation_events.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Hồ sơ người dùng và vai trò
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role         text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at   timestamptz not null default now()
);
comment on table public.profiles is 'Một hồ sơ cho mỗi tài khoản Supabase Auth. Vai trò: member, moderator, admin.';

create or replace function public.app_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('moderator', 'admin') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- Tự tạo hồ sơ khi có tài khoản mới
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'Thành viên ' || substr(new.id::text, 1, 6))
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Chỉ admin được đổi vai trò (SQL Editor chạy không có auth.uid() nên vẫn được phép)
create or replace function public.guard_profile_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Chỉ quản trị viên được đổi vai trò';
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- Dữ liệu tham chiếu
-- ---------------------------------------------------------------------------
create table public.sources (
  id        text primary key,
  title     text not null,
  publisher text,
  url       text,
  type      text not null check (type in ('regulation', 'database', 'safety_assessment', 'editorial')),
  accessed  date,
  note      text
);

create table public.ingredients (
  id              text primary key check (id ~ '^ing_[a-z0-9_]+$'),
  name_vi         text not null,
  name_en         text,
  inci_name       text not null,
  is_blend        boolean not null default false,
  inci_components text[] not null default '{}',
  functions       text[] not null default '{}',
  phase_hint      text check (phase_hint in ('water', 'oil', 'cool_down', 'solid')),
  typical_use_min numeric,
  typical_use_max numeric,
  allergens       text[] not null default '{}',
  notes           text,
  origin          text check (origin in ('plant', 'animal', 'mineral', 'synthetic', 'fermented', 'plant_derived_modified', 'plant_or_synthetic')),
  is_vegan        boolean not null default true,
  status          text not null default 'pending_review' check (status in ('draft', 'pending_review', 'approved', 'rejected')),
  source_ids      text[] not null default '{}'
);

create table public.regulatory_limits (
  id            text primary key,
  ingredient_id text not null references public.ingredients (id) on delete cascade,
  jurisdiction  text not null,
  ref           text,
  product_type  text not null check (product_type in ('all', 'leave_on', 'rinse_off')),
  max_pct       numeric not null check (max_pct > 0),
  basis         text not null default 'as_is' check (basis in ('as_is', 'as_acid')),
  acid_factor   numeric not null default 1 check (acid_factor > 0),
  conditions    text,
  source_id     text references public.sources (id),
  note          text
);

create table public.equipment (
  id       text primary key,
  name_vi  text not null,
  name_en  text,
  category text check (category in ('measuring', 'container', 'heating', 'mixing', 'safety', 'hygiene', 'packaging')),
  note     text
);

create table public.tags (
  id       text primary key,
  label_vi text not null,
  "group"  text not null check ("group" in ('format', 'area', 'level', 'safety', 'process', 'diet', 'allergy'))
);

-- ---------------------------------------------------------------------------
-- Công thức
-- ---------------------------------------------------------------------------
create table public.recipes (
  id                          text primary key default ('rcp_' || replace(gen_random_uuid()::text, '-', '')) check (id ~ '^rcp_[a-z0-9_]+$'),
  slug                        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title_vi                    text not null check (char_length(title_vi) >= 3),
  title_en                    text,
  description_vi              text,
  category                    text not null check (category in ('lip_care', 'body_care', 'skin_care', 'hair_care', 'face_care', 'other')),
  product_type                text not null check (product_type in ('leave_on', 'rinse_off')),
  contains_water              boolean not null default false,
  difficulty                  text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  default_batch_g             numeric not null default 100 check (default_batch_g > 0),
  ph_min                      numeric check (ph_min between 0 and 14),
  ph_max                      numeric check (ph_max between 0 and 14),
  estimated_shelf_life_months integer,
  skin_types                  text[] not null default '{}',
  active_time_min             integer,
  cost_tier                   text check (cost_tier in ('low', 'medium', 'high')),
  storage_vi                  text,
  license                     text not null default 'CC-BY-SA-4.0' check (license = 'CC-BY-SA-4.0'),
  author_id                   uuid references public.profiles (id) on delete set null default auth.uid(),
  author_name                 text,
  version                     integer not null default 1 check (version >= 1),
  status                      text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'rejected', 'archived')),
  reviewed_by                 uuid references public.profiles (id) on delete set null,
  reviewed_at                 timestamptz,
  source_ids                  text[] not null default '{}',
  -- Trường tự sinh (từ tools/build_seed.py)
  inci_label                  text[] not null default '{}',
  allergen_flags              text[] not null default '{}',
  is_vegan                    boolean,
  requires_heating            boolean,
  preservative_system         text[] not null default '{}',
  requires_allergen_labelling boolean,
  search_text                 text,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),
  constraint water_needs_ph check (not contains_water or (ph_min is not null and ph_max is not null))
);
create index recipes_status_idx on public.recipes (status);

create table public.recipe_phases (
  recipe_id text not null references public.recipes (id) on delete cascade,
  code      text not null check (code ~ '^[A-Z]$'),
  name_vi   text not null,
  temp_min  numeric,
  temp_max  numeric,
  position  integer not null default 0,
  primary key (recipe_id, code)
);

create table public.recipe_items (
  id            bigint generated always as identity primary key,
  recipe_id     text not null,
  phase_code    text not null,
  position      integer not null default 0,
  ingredient_id text not null references public.ingredients (id),
  percentage    numeric(7, 3) not null check (percentage between 0 and 100),
  is_qs         boolean not null default false,
  is_optional   boolean not null default false,
  note          text,
  foreign key (recipe_id, phase_code) references public.recipe_phases (recipe_id, code) on delete cascade on update cascade
);
create index recipe_items_recipe_idx on public.recipe_items (recipe_id);
create index recipe_items_ingredient_idx on public.recipe_items (ingredient_id);

create table public.recipe_steps (
  recipe_id text not null references public.recipes (id) on delete cascade,
  step_no   integer not null check (step_no >= 1),
  text_vi   text not null,
  primary key (recipe_id, step_no)
);

create table public.recipe_equipment (
  recipe_id    text not null references public.recipes (id) on delete cascade,
  equipment_id text not null references public.equipment (id),
  primary key (recipe_id, equipment_id)
);

create table public.recipe_tags (
  recipe_id text not null references public.recipes (id) on delete cascade,
  tag_id    text not null references public.tags (id),
  primary key (recipe_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Cảnh báo an toàn và lịch sử kiểm duyệt
-- ---------------------------------------------------------------------------
create table public.safety_warnings (
  id              text primary key default ('wrn_' || replace(gen_random_uuid()::text, '-', '')) check (id ~ '^wrn_[a-z0-9_]+$'),
  scope           text not null check (scope in ('global', 'ingredient', 'recipe')),
  target_id       text,
  severity        text not null check (severity in ('info', 'warning', 'danger')),
  category        text not null check (category in ('allergy', 'hygiene', 'process', 'legal', 'dosage', 'handling', 'preservation', 'storage', 'usage', 'misconception')),
  text_vi         text not null check (char_length(text_vi) >= 10),
  source_ids      text[] not null default '{}',
  status          text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected', 'needs_changes')),
  created_by      uuid references public.profiles (id) on delete set null default auth.uid(),
  created_by_name text,
  created_at      timestamptz not null default now(),
  reviewed_by     uuid references public.profiles (id) on delete set null,
  reviewed_at     timestamptz,
  review_note     text,
  constraint scope_target check ((scope = 'global') = (target_id is null))
);
create index safety_warnings_target_idx on public.safety_warnings (target_id);
create index safety_warnings_status_idx on public.safety_warnings (status);

create table public.moderation_events (
  id          bigint generated always as identity primary key,
  entity_type text not null check (entity_type in ('recipe', 'warning', 'ingredient', 'comment')),
  entity_id   text not null,
  from_status text,
  to_status   text not null,
  actor_id    uuid references public.profiles (id) on delete set null,
  note        text,
  created_at  timestamptz not null default now()
);
create index moderation_events_entity_idx on public.moderation_events (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- Cộng đồng: bình luận, đánh giá, "đã làm thử"
-- ---------------------------------------------------------------------------
create table public.comments (
  id         bigint generated always as identity primary key,
  recipe_id  text not null references public.recipes (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 4000),
  status     text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_recipe_idx on public.comments (recipe_id, created_at);

create table public.ratings (
  recipe_id  text not null references public.recipes (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  stars      smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (recipe_id, user_id)
);

create table public.recipe_makes (
  id         bigint generated always as identity primary key,
  recipe_id  text not null references public.recipes (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  batch_g    numeric check (batch_g > 0),
  note       text check (char_length(note) <= 2000),
  made_on    date not null default current_date,
  created_at timestamptz not null default now()
);
create index recipe_makes_recipe_idx on public.recipe_makes (recipe_id);

-- ---------------------------------------------------------------------------
-- Logic kiểm duyệt
-- ---------------------------------------------------------------------------

-- Các cảnh báo `danger` gắn với công thức (trực tiếp hoặc qua nguyên liệu) mà chưa được duyệt.
-- Cảnh báo đã bị từ chối (`rejected`) không còn chặn: điều hành viên đã kết luận nó không đúng.
create or replace function public.recipe_publish_blockers(p_recipe_id text)
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(w.id order by w.id), '{}')
  from public.safety_warnings w
  where w.severity = 'danger'
    and w.status in ('pending_review', 'needs_changes')
    and (
      (w.scope = 'recipe' and w.target_id = p_recipe_id)
      or (w.scope = 'ingredient' and w.target_id in (select i.ingredient_id from public.recipe_items i where i.recipe_id = p_recipe_id))
    )
$$;

create or replace function public.guard_recipe()
returns trigger language plpgsql set search_path = '' as $$
declare
  blockers text[];
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  -- Thành viên chỉ được để công thức ở nháp hoặc gửi duyệt
  if auth.uid() is not null and not public.is_staff()
     and new.status not in ('draft', 'pending_review')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được đổi công thức sang trạng thái %', new.status;
  end if;

  -- Chặn xuất bản khi còn cảnh báo nguy hiểm chưa duyệt
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    blockers := public.recipe_publish_blockers(new.id);
    if cardinality(blockers) > 0 then
      raise exception 'Không thể xuất bản: còn cảnh báo nguy hiểm chưa được duyệt (%)', array_to_string(blockers, ', ')
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

create trigger recipes_guard
  before insert or update on public.recipes
  for each row execute function public.guard_recipe();

create or replace function public.guard_warning()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    -- Không có đường tự động duyệt: mọi cảnh báo mới đều chờ duyệt
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
    if auth.uid() is not null then
      new.created_by := auth.uid();
    end if;
    return new;
  end if;

  -- Sửa nội dung thì phải duyệt lại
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

create trigger safety_warnings_guard
  before insert or update on public.safety_warnings
  for each row execute function public.guard_warning();

create or replace function public.guard_comment()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status and not public.is_staff() then
    raise exception 'Chỉ điều hành viên được ẩn hoặc hiện bình luận';
  end if;
  if new.body is distinct from old.body and new.user_id is distinct from auth.uid() and auth.uid() is not null then
    raise exception 'Chỉ tác giả được sửa nội dung bình luận';
  end if;
  return new;
end $$;

create trigger comments_guard
  before update on public.comments
  for each row execute function public.guard_comment();

-- Duyệt cảnh báo (dùng từ trang quản trị)
create or replace function public.review_warning(p_id text, p_status text, p_note text default null)
returns public.safety_warnings
language plpgsql security definer set search_path = '' as $$
declare
  w public.safety_warnings;
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được duyệt cảnh báo';
  end if;
  if p_status not in ('approved', 'rejected', 'needs_changes', 'pending_review') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select * into w from public.safety_warnings where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy cảnh báo %', p_id;
  end if;
  old_status := w.status;
  update public.safety_warnings
     set status = p_status,
         review_note = p_note,
         reviewed_by = case when p_status = 'pending_review' then null else auth.uid() end,
         reviewed_at = case when p_status = 'pending_review' then null else now() end
   where id = p_id
  returning * into w;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('warning', p_id, old_status, p_status, auth.uid(), p_note);
  return w;
end $$;

-- Đổi trạng thái công thức. Tác giả được gửi duyệt hoặc rút về nháp; điều hành viên được làm mọi việc.
create or replace function public.set_recipe_status(p_id text, p_status text, p_note text default null)
returns public.recipes
language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  old_status text;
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

-- Ẩn/hiện bình luận và ghi lịch sử
create or replace function public.moderate_comment(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được kiểm soát bình luận';
  end if;
  select status into old_status from public.comments where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy bình luận %', p_id;
  end if;
  update public.comments set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('comment', p_id::text, old_status, p_status, auth.uid(), p_note);
end $$;

-- Số liệu cộng đồng cho từng công thức (áp dụng RLS của người gọi)
create view public.recipe_stats with (security_invoker = true) as
select
  r.id as recipe_id,
  (select round(avg(stars)::numeric, 2) from public.ratings x where x.recipe_id = r.id) as avg_stars,
  (select count(*) from public.ratings x where x.recipe_id = r.id) as rating_count,
  (select count(*) from public.recipe_makes x where x.recipe_id = r.id) as make_count,
  (select count(*) from public.comments x where x.recipe_id = r.id and x.status = 'visible') as comment_count
from public.recipes r;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.sources           enable row level security;
alter table public.ingredients       enable row level security;
alter table public.regulatory_limits enable row level security;
alter table public.equipment         enable row level security;
alter table public.tags              enable row level security;
alter table public.recipes           enable row level security;
alter table public.recipe_phases     enable row level security;
alter table public.recipe_items      enable row level security;
alter table public.recipe_steps      enable row level security;
alter table public.recipe_equipment  enable row level security;
alter table public.recipe_tags       enable row level security;
alter table public.safety_warnings   enable row level security;
alter table public.moderation_events enable row level security;
alter table public.comments          enable row level security;
alter table public.ratings           enable row level security;
alter table public.recipe_makes      enable row level security;

-- Hồ sơ: ai cũng xem được tên hiển thị; tự sửa hồ sơ của mình; admin sửa mọi hồ sơ
create policy profiles_read on public.profiles for select using (true);
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Dữ liệu tham chiếu: đọc công khai, chỉ admin ghi
do $$
declare t text;
begin
  foreach t in array array['sources', 'ingredients', 'regulatory_limits', 'equipment', 'tags'] loop
    execute format('create policy %I on public.%I for select using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;
end $$;

-- Công thức: công khai khi đã xuất bản; tác giả thấy bản của mình; điều hành viên thấy tất cả
create policy recipes_read on public.recipes for select
  using (status = 'published' or author_id = auth.uid() or public.is_staff());
create policy recipes_insert on public.recipes for insert to authenticated
  with check (author_id = auth.uid() or public.is_staff());
create policy recipes_update_author on public.recipes for update to authenticated
  using (author_id = auth.uid() and status in ('draft', 'rejected'))
  with check (author_id = auth.uid() and status in ('draft', 'pending_review'));
create policy recipes_update_staff on public.recipes for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy recipes_delete on public.recipes for delete to authenticated
  using (public.is_admin() or (author_id = auth.uid() and status = 'draft'));

-- Bảng con của công thức: xem theo quyền xem công thức; sửa khi là tác giả của bản nháp hoặc điều hành viên
do $$
declare t text;
begin
  foreach t in array array['recipe_phases', 'recipe_items', 'recipe_steps', 'recipe_equipment', 'recipe_tags'] loop
    execute format('create policy %I on public.%I for select using (exists (select 1 from public.recipes r where r.id = recipe_id))', t || '_read', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (exists (select 1 from public.recipes r where r.id = recipe_id and (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected')))))
      with check (exists (select 1 from public.recipes r where r.id = recipe_id and (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected')))))$p$,
      t || '_write', t);
  end loop;
end $$;

-- Cảnh báo: công khai khi đã duyệt; cảnh báo `danger` đang chờ duyệt vẫn hiện (kèm nhãn) để không giấu rủi ro
create policy warnings_read on public.safety_warnings for select
  using (status = 'approved'
         or (severity = 'danger' and status in ('pending_review', 'needs_changes'))
         or created_by = auth.uid()
         or public.is_staff());
create policy warnings_propose on public.safety_warnings for insert to authenticated
  with check (true);  -- trigger ép trạng thái pending_review và created_by
create policy warnings_update_creator on public.safety_warnings for update to authenticated
  using (created_by = auth.uid() and status in ('pending_review', 'needs_changes'))
  with check (created_by = auth.uid());
create policy warnings_update_admin on public.safety_warnings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy warnings_delete_admin on public.safety_warnings for delete to authenticated
  using (public.is_admin());

-- Lịch sử kiểm duyệt: chỉ điều hành viên xem; chỉ ghi qua hàm security definer
create policy moderation_read on public.moderation_events for select to authenticated
  using (public.is_staff());

-- Bình luận
create policy comments_read on public.comments for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
create policy comments_insert on public.comments for insert to authenticated
  with check (user_id = auth.uid() and status = 'visible'
              and exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy comments_update on public.comments for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());

-- Đánh giá và "đã làm thử": xem công khai, mỗi người quản lý bản ghi của mình
create policy ratings_read on public.ratings for select using (true);
create policy ratings_write on public.ratings for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));

create policy makes_read on public.recipe_makes for select using (true);
create policy makes_write on public.recipe_makes for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));

-- ---------------------------------------------------------------------------
-- Quyền truy cập qua Data API (ghi rõ, không phụ thuộc mặc định của dự án)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on
  public.recipes, public.recipe_phases, public.recipe_items, public.recipe_steps, public.recipe_equipment, public.recipe_tags,
  public.safety_warnings, public.comments, public.ratings, public.recipe_makes, public.profiles,
  public.sources, public.ingredients, public.regulatory_limits, public.equipment, public.tags
  to authenticated;
revoke all on public.moderation_events from anon;

revoke execute on function public.review_warning(text, text, text) from public, anon;
revoke execute on function public.set_recipe_status(text, text, text) from public, anon;
revoke execute on function public.moderate_comment(bigint, text, text) from public, anon;
grant execute on function public.review_warning(text, text, text) to authenticated;
grant execute on function public.set_recipe_status(text, text, text) to authenticated;
grant execute on function public.moderate_comment(bigint, text, text) to authenticated;
grant execute on function public.recipe_publish_blockers(text) to anon, authenticated;
grant execute on function public.is_staff(), public.is_admin(), public.app_role() to anon, authenticated;
