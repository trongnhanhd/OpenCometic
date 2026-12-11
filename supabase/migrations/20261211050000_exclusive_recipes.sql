-- OpenCosmetic – công thức độc quyền theo hồ sơ da (có tính phí).
--
--  * Công thức có hai loại: 'public' (cộng đồng, CC BY-SA 4.0) và 'exclusive' (thiết kế riêng cho một thành viên,
--    chỉ người đặt và ban quản trị xem được, giấy phép chỉ dùng cá nhân).
--  * Thành viên gửi yêu cầu kèm hồ sơ da (custom_requests). Luồng trạng thái:
--      submitted → quoted (báo giá) → paid (admin xác nhận đã nhận chuyển khoản) → in_progress → delivered
--      và cancelled (thành viên huỷ khi chưa trả tiền, hoặc ban quản trị huỷ).
--  * Công thức độc quyền vẫn qua đủ kiểm tra an toàn và kiểm duyệt như công thức cộng đồng:
--    chỉ giao được khi công thức đã xuất bản (nghĩa là mọi cảnh báo nguy hiểm đã được duyệt).
--  * Không ai sao chép (phái sinh) công thức độc quyền ra công khai được, trừ ban quản trị.

-- ---------------------------------------------------------------------------
-- Công thức: loại công khai / độc quyền
-- ---------------------------------------------------------------------------
alter table public.recipes drop constraint if exists recipes_license_check;
alter table public.recipes
  add column visibility    text not null default 'public' check (visibility in ('public', 'exclusive')),
  add column exclusive_for uuid references public.profiles (id) on delete set null,
  add column request_id    uuid;
alter table public.recipes
  add constraint recipes_license_check check (license in ('CC-BY-SA-4.0', 'PERSONAL-USE-ONLY')),
  add constraint recipes_visibility_license check (
    (visibility = 'public' and license = 'CC-BY-SA-4.0' and exclusive_for is null)
    or (visibility = 'exclusive' and license = 'PERSONAL-USE-ONLY'));
create index recipes_exclusive_for_idx on public.recipes (exclusive_for) where visibility = 'exclusive';
comment on column public.recipes.visibility is 'public: công thức cộng đồng (CC BY-SA). exclusive: thiết kế riêng cho exclusive_for, chỉ dùng cá nhân.';

create or replace function public.can_view_recipe(r public.recipes)
returns boolean language sql stable security definer set search_path = '' as $$
  select (r.status in ('published', 'archived')
          and (r.visibility = 'public' or (r.exclusive_for is not null and r.exclusive_for = auth.uid())))
      or coalesce(r.author_id = auth.uid(), false)
      or public.is_staff()
$$;
revoke execute on function public.can_view_recipe(public.recipes) from public;
grant execute on function public.can_view_recipe(public.recipes) to anon, authenticated;

drop policy recipes_read on public.recipes;
create policy recipes_read on public.recipes for select
  using ((status in ('published', 'archived')
          and (visibility = 'public' or (exclusive_for is not null and exclusive_for = auth.uid())))
         or author_id = auth.uid()
         or public.is_staff());

-- Bản sao / phiên bản mới của công thức độc quyền: chỉ ban quản trị, và bản sao vẫn là độc quyền.
create or replace function public.recipes_exclusive_inherit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.recipes;
begin
  if new.forked_from is not null then
    select * into s from public.recipes where id = new.forked_from;
    if found and s.visibility = 'exclusive' then
      if not public.is_staff() and auth.uid() is not null then
        raise exception 'Công thức độc quyền không sao chép hay phái sinh được';
      end if;
      new.visibility := 'exclusive';
      new.license := 'PERSONAL-USE-ONLY';
      new.exclusive_for := s.exclusive_for;
      new.request_id := s.request_id;
    end if;
  end if;
  return new;
end $$;
create trigger recipes_exclusive_inherit before insert on public.recipes
  for each row execute function public.recipes_exclusive_inherit();

-- Các cột độc quyền chỉ đổi qua attach_exclusive_recipe (hoặc từ SQL Editor).
create or replace function public.recipes_guard_exclusive()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('opencosmetic.exclusive_attach', true), '') <> 'on'
     and coalesce(current_setting('request.jwt.claims', true), '') <> ''
     and (new.visibility is distinct from old.visibility
          or new.exclusive_for is distinct from old.exclusive_for
          or new.request_id is distinct from old.request_id
          or new.license is distinct from old.license) then
    raise exception 'Loại công thức chỉ đổi được qua quy trình công thức độc quyền';
  end if;
  return new;
end $$;
create trigger recipes_guard_exclusive before update on public.recipes
  for each row execute function public.recipes_guard_exclusive();

-- ---------------------------------------------------------------------------
-- Yêu cầu công thức độc quyền + hồ sơ da
-- ---------------------------------------------------------------------------
create table public.custom_requests (
  id                   uuid primary key default gen_random_uuid(),
  member_id            uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  status               text not null default 'submitted'
                         check (status in ('submitted', 'quoted', 'paid', 'in_progress', 'delivered', 'cancelled')),
  -- Sản phẩm mong muốn
  category             text not null check (category in ('lip_care', 'body_care', 'skin_care', 'hair_care', 'face_care', 'other')),
  product_form         text not null check (char_length(product_form) between 2 and 120),
  -- Hồ sơ da
  skin_type            text not null check (skin_type in ('dry', 'oily', 'combination', 'normal', 'sensitive')),
  concerns             text[] not null default '{}'
                         check (concerns <@ array['acne', 'dark_spots', 'aging', 'dehydration', 'redness', 'pores', 'dullness', 'eczema_prone', 'scalp_dandruff', 'other']::text[]),
  sensitivity          text not null default 'low' check (sensitivity in ('low', 'medium', 'high')),
  allergies            text check (char_length(allergies) <= 1000),
  current_products     text check (char_length(current_products) <= 1000),
  climate              text check (char_length(climate) <= 200),
  pregnant_or_nursing  boolean not null default false,
  preferences          text[] not null default '{}'
                         check (preferences <@ array['vegan', 'fragrance_free', 'essential_oil_free', 'no_nut_oils', 'light_texture', 'rich_texture']::text[]),
  goals                text not null check (char_length(goals) between 5 and 2000),
  consent_at           timestamptz not null default now(),
  -- Báo giá & thanh toán (chuyển khoản, admin xác nhận)
  price_vnd            integer check (price_vnd is null or price_vnd between 1000 and 100000000),
  payment_code         text not null unique default ('OC' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  paid_at              timestamptz,
  paid_confirmed_by    uuid references public.profiles (id) on delete set null,
  -- Thiết kế & giao
  designer_id          uuid references public.profiles (id) on delete set null,
  recipe_id            text references public.recipes (id) on delete set null,
  staff_note           text check (char_length(staff_note) <= 2000),
  delivered_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index custom_requests_member_idx on public.custom_requests (member_id, created_at desc);
create index custom_requests_status_idx on public.custom_requests (status);
alter table public.recipes
  add constraint recipes_request_fk foreign key (request_id) references public.custom_requests (id) on delete set null;

alter table public.custom_requests enable row level security;
create policy custom_requests_read on public.custom_requests for select to authenticated
  using (member_id = auth.uid() or public.is_staff());
create policy custom_requests_insert on public.custom_requests for insert to authenticated
  with check (member_id = auth.uid() and status = 'submitted');

-- Thành viên chỉ chèn các trường hồ sơ; mọi thay đổi sau đó đi qua hàm.
revoke all on public.custom_requests from anon, authenticated;
grant select on public.custom_requests to authenticated;
grant insert (category, product_form, skin_type, concerns, sensitivity, allergies, current_products, climate,
              pregnant_or_nursing, preferences, goals) on public.custom_requests to authenticated;

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request'));

create or replace function public.custom_requests_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger custom_requests_touch before update on public.custom_requests
  for each row execute function public.custom_requests_touch();

create or replace function public.custom_requests_log_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('custom_request', new.id::text, null, new.status, auth.uid(), null);
  return new;
end $$;
create trigger custom_requests_log_insert after insert on public.custom_requests
  for each row execute function public.custom_requests_log_insert();

-- ---------------------------------------------------------------------------
-- Chuyển trạng thái yêu cầu
-- ---------------------------------------------------------------------------
--  p_action: quote (cần p_price), confirm_paid, start, deliver, cancel, note
create or replace function public.update_custom_request(p_id uuid, p_action text, p_price integer default null, p_note text default null)
returns public.custom_requests
language plpgsql security definer set search_path = '' as $$
declare
  q public.custom_requests;
  r public.recipes;
  old_status text;
  new_status text;
begin
  select * into q from public.custom_requests where id = p_id for update;
  if not found or not (q.member_id = auth.uid() or public.is_staff()) then
    raise exception 'Không tìm thấy yêu cầu';
  end if;
  old_status := q.status;

  if not public.is_staff() then
    -- Thành viên chỉ huỷ được khi chưa trả tiền
    if p_action <> 'cancel' or q.status not in ('submitted', 'quoted') then
      raise exception 'Bạn chỉ huỷ được yêu cầu khi chưa thanh toán';
    end if;
  end if;

  case p_action
    when 'quote' then
      if q.status not in ('submitted', 'quoted') then
        raise exception 'Chỉ báo giá được khi yêu cầu chưa thanh toán';
      end if;
      if p_price is null or p_price < 1000 then
        raise exception 'Cần nhập giá (VNĐ)';
      end if;
      update public.custom_requests set status = 'quoted', price_vnd = p_price,
             staff_note = coalesce(p_note, staff_note) where id = p_id returning * into q;
    when 'confirm_paid' then
      if q.status <> 'quoted' then
        raise exception 'Chỉ xác nhận thanh toán cho yêu cầu đã báo giá';
      end if;
      update public.custom_requests set status = 'paid', paid_at = now(), paid_confirmed_by = auth.uid()
       where id = p_id returning * into q;
    when 'start' then
      if q.status not in ('paid', 'in_progress') then
        raise exception 'Chỉ bắt đầu thiết kế sau khi đã nhận tiền';
      end if;
      update public.custom_requests set status = 'in_progress', designer_id = coalesce(designer_id, auth.uid())
       where id = p_id returning * into q;
    when 'deliver' then
      if q.status not in ('paid', 'in_progress') then
        raise exception 'Chỉ giao công thức cho yêu cầu đã thanh toán';
      end if;
      if q.recipe_id is null then
        raise exception 'Chưa gắn công thức cho yêu cầu này';
      end if;
      select * into r from public.recipes where id = q.recipe_id;
      if r.status <> 'published' then
        raise exception 'Công thức phải được duyệt và xuất bản (qua kiểm duyệt an toàn) trước khi giao';
      end if;
      update public.custom_requests set status = 'delivered', delivered_at = now()
       where id = p_id returning * into q;
    when 'cancel' then
      if q.status in ('delivered', 'cancelled') then
        raise exception 'Yêu cầu đã kết thúc';
      end if;
      if q.status in ('paid', 'in_progress') and not public.is_staff() then
        raise exception 'Yêu cầu đã thanh toán, hãy liên hệ ban quản trị';
      end if;
      update public.custom_requests set status = 'cancelled', staff_note = coalesce(p_note, staff_note)
       where id = p_id returning * into q;
    when 'note' then
      update public.custom_requests set staff_note = p_note where id = p_id returning * into q;
    else
      raise exception 'Thao tác không hợp lệ: %', p_action;
  end case;

  new_status := q.status;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('custom_request', p_id::text, old_status, new_status, auth.uid(),
          concat_ws(' · ', p_action, case when p_action = 'quote' then p_price::text || ' VNĐ' end,
                    case when p_action <> 'note' then p_note end));
  return q;
end $$;

-- Gắn một công thức (do ban quản trị soạn) vào yêu cầu: công thức chuyển thành độc quyền cho người đặt.
create or replace function public.attach_exclusive_recipe(p_request_id uuid, p_recipe_id text)
returns public.custom_requests
language plpgsql security definer set search_path = '' as $$
declare
  q public.custom_requests;
  r public.recipes;
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị được gắn công thức độc quyền';
  end if;
  select * into q from public.custom_requests where id = p_request_id for update;
  if not found then
    raise exception 'Không tìm thấy yêu cầu';
  end if;
  if q.status not in ('paid', 'in_progress') then
    raise exception 'Chỉ gắn công thức sau khi đã nhận tiền';
  end if;
  select * into r from public.recipes where id = p_recipe_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;
  if r.visibility = 'public' and r.status in ('published', 'archived') then
    raise exception 'Không chuyển công thức cộng đồng đã xuất bản thành độc quyền; hãy tạo bản mới';
  end if;
  if r.visibility = 'exclusive' and r.request_id is distinct from p_request_id then
    raise exception 'Công thức này đã thuộc một yêu cầu khác';
  end if;

  perform set_config('opencosmetic.exclusive_attach', 'on', true);
  update public.recipes
     set visibility = 'exclusive', license = 'PERSONAL-USE-ONLY', exclusive_for = q.member_id, request_id = q.id
   where id = p_recipe_id;
  perform set_config('opencosmetic.exclusive_attach', 'off', true);

  update public.custom_requests
     set recipe_id = p_recipe_id, status = 'in_progress', designer_id = coalesce(designer_id, auth.uid())
   where id = p_request_id returning * into q;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('custom_request', p_request_id::text, 'paid', q.status, auth.uid(), 'Gắn công thức ' || p_recipe_id);
  return q;
end $$;

revoke execute on function public.update_custom_request(uuid, text, integer, text) from public, anon;
grant execute on function public.update_custom_request(uuid, text, integer, text) to authenticated;
revoke execute on function public.attach_exclusive_recipe(uuid, text) from public, anon;
grant execute on function public.attach_exclusive_recipe(uuid, text) to authenticated;
revoke execute on function public.recipes_exclusive_inherit(), public.recipes_guard_exclusive(),
  public.custom_requests_log_insert(), public.custom_requests_touch() from public, anon, authenticated;

-- Tra cứu cảnh báo chặn xuất bản: tôn trọng quyền xem công thức độc quyền
create or replace function public.recipe_publish_blockers(p_recipe_id text)
returns text[] language sql stable security definer set search_path = '' as $$
  select case
    when not exists (
      select 1 from public.recipes r
      where r.id = p_recipe_id
        and (public.can_view_recipe(r) or coalesce(current_setting('request.jwt.claims', true), '') = ''))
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

-- Bình luận trên công thức độc quyền chỉ người xem được công thức mới đọc được
drop policy comments_read on public.comments;
create policy comments_read on public.comments for select
  using ((status = 'visible' and exists (select 1 from public.recipes r where r.id = recipe_id))
         or user_id = auth.uid() or public.is_staff());
