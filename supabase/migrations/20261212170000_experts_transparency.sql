-- Lô 9: chuyên gia thẩm định và minh bạch kiểm duyệt.
--   * profiles.expert_title: danh hiệu chuyên gia (ví dụ "Dược sĩ", "Kỹ sư hoá mỹ phẩm"). Chỉ quản trị viên cấp / thu hồi
--     qua set_expert(); ai cũng đọc được.
--   * recipe_endorsements: chuyên gia thẩm định chuyên môn một công thức đã xuất bản (không phải của mình), kèm nhận xét.
--     Tách khỏi kiểm duyệt cộng đồng: thẩm định không đổi trạng thái công thức, chỉ ghi tên người thẩm định và phiên bản.
--     Tác giả nhận thông báo. Chuyên gia tự rút lại được; quản trị viên gỡ được.
--   * moderation_stats(), moderation_review_hours(), moderation_queue_sizes(): số liệu tổng hợp công khai cho trang
--     /transparency (không lộ người duyệt hay nội dung bị ẩn).

alter table public.profiles add column expert_title text check (char_length(btrim(expert_title)) between 2 and 80);
grant select (expert_title) on public.profiles to anon, authenticated;

create or replace function public.guard_profile_expert()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if new.expert_title is distinct from old.expert_title and auth.uid() is not null and not public.is_admin() then
    raise exception 'Chỉ quản trị viên được cấp danh hiệu chuyên gia';
  end if;
  return new;
end $fn$;
create trigger profiles_guard_expert before update on public.profiles
  for each row execute function public.guard_profile_expert();

create or replace function public.set_expert(p_user uuid, p_title text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên được cấp danh hiệu chuyên gia';
  end if;
  update public.profiles set expert_title = nullif(btrim(p_title), '') where id = p_user;
  if not found then
    raise exception 'Không tìm thấy thành viên';
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('profile', p_user::text, null, case when nullif(btrim(p_title), '') is null then 'expert_revoked' else 'expert' end, auth.uid(), nullif(btrim(p_title), ''));
end $fn$;
revoke execute on function public.set_expert(uuid, text) from public, anon;
grant execute on function public.set_expert(uuid, text) to authenticated;

create or replace function public.is_expert()
returns boolean language sql stable security definer set search_path = '' as $fn$
  select coalesce((select expert_title is not null from public.profiles where id = auth.uid()), false)
$fn$;
grant execute on function public.is_expert() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Thẩm định công thức
-- ---------------------------------------------------------------------------
create table public.recipe_endorsements (
  id          bigint generated always as identity primary key,
  recipe_id   text not null references public.recipes (id) on delete cascade,
  expert_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  version     int not null,
  note        text not null check (char_length(btrim(note)) between 20 and 2000),
  created_at  timestamptz not null default now(),
  unique (recipe_id, expert_id)
);
create index recipe_endorsements_recipe_idx on public.recipe_endorsements (recipe_id);
create index recipe_endorsements_expert_idx on public.recipe_endorsements (expert_id, created_at desc);

create or replace function public.recipe_endorsement_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  if auth.uid() is null then
    return new;
  end if;
  new.expert_id := auth.uid();
  new.created_at := now();
  new.note := btrim(new.note);
  if not public.is_expert() then
    raise exception 'Chỉ chuyên gia được thẩm định công thức';
  end if;
  select * into r from public.recipes where id = new.recipe_id;
  if not found or r.status <> 'published' then
    raise exception 'Chỉ thẩm định công thức đã xuất bản';
  end if;
  if r.author_id = auth.uid() then
    raise exception 'Không tự thẩm định công thức của mình';
  end if;
  new.version := r.version;
  return new;
end $fn$;
create trigger recipe_endorsements_before_insert before insert on public.recipe_endorsements
  for each row execute function public.recipe_endorsement_before_insert();

create or replace function public.recipe_endorsement_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_author uuid;
  v_title text;
  v_slug text;
  v_expert text;
begin
  select author_id, title_vi, slug into v_author, v_title, v_slug from public.recipes where id = new.recipe_id;
  select display_name || coalesce(' (' || expert_title || ')', '') into v_expert from public.profiles where id = new.expert_id;
  perform public.notify(v_author, 'review', format('Công thức “%s” được %s thẩm định', v_title, v_expert), new.note, '/recipes/' || v_slug || '#tham-dinh');
  return new;
end $fn$;
create trigger recipe_endorsements_after_insert after insert on public.recipe_endorsements
  for each row execute function public.recipe_endorsement_after_insert();

alter table public.recipe_endorsements enable row level security;
-- Đọc được khi xem được công thức (RLS của recipes áp dụng trong truy vấn con)
create policy recipe_endorsements_read on public.recipe_endorsements for select
  using (exists (select 1 from public.recipes r where r.id = recipe_id));
create policy recipe_endorsements_insert on public.recipe_endorsements for insert to authenticated
  with check (expert_id = auth.uid());
create policy recipe_endorsements_delete on public.recipe_endorsements for delete to authenticated
  using (expert_id = auth.uid() or public.is_admin());
revoke all on public.recipe_endorsements from anon, authenticated;
grant select on public.recipe_endorsements to anon, authenticated;
grant insert (recipe_id, note) on public.recipe_endorsements to authenticated;
grant delete on public.recipe_endorsements to authenticated;

-- ---------------------------------------------------------------------------
-- Minh bạch kiểm duyệt (số liệu tổng hợp, công khai)
-- ---------------------------------------------------------------------------
create or replace function public.moderation_stats(p_days int default 30)
returns table (entity_type text, to_status text, n int)
language sql stable security definer set search_path = '' as $fn$
  select e.entity_type, e.to_status, count(*)::int
  from public.moderation_events e
  where e.created_at > now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365))
    and e.entity_type not in ('profile', 'premium_order', 'custom_request')
  group by e.entity_type, e.to_status
  order by 1, 3 desc
$fn$;

-- Thời gian từ lúc gửi duyệt (sự kiện chuyển sang pending_review / pending) đến quyết định kế tiếp
create or replace function public.moderation_review_hours(p_days int default 30)
returns table (entity_type text, decisions int, median_hours numeric, p90_hours numeric)
language sql stable security definer set search_path = '' as $fn$
  with ev as (
    select e.entity_type, e.from_status, e.created_at,
           lag(e.created_at) over w as prev_at,
           lag(e.to_status) over w as prev_to
    from public.moderation_events e
    where e.entity_type in ('recipe', 'warning')
    window w as (partition by e.entity_type, e.entity_id order by e.created_at, e.id)
  ), d as (
    select entity_type, extract(epoch from created_at - prev_at) / 3600.0 as h
    from ev
    where from_status in ('pending_review', 'pending') and prev_to = from_status
      and created_at > now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365))
  )
  select entity_type, count(*)::int,
         round((percentile_cont(0.5) within group (order by h))::numeric, 1),
         round((percentile_cont(0.9) within group (order by h))::numeric, 1)
  from d group by entity_type
$fn$;

create or replace function public.moderation_queue_sizes()
returns table (queue text, n int)
language sql stable security definer set search_path = '' as $fn$
  select 'recipe', count(*)::int from public.recipes where status = 'pending_review'
  union all select 'warning', count(*)::int from public.safety_warnings where status = 'pending_review'
  union all select 'photo', count(*)::int from public.recipe_photos where status = 'pending'
  union all select 'ingredient_proposal', count(*)::int from public.ingredient_proposals where status = 'pending'
  union all select 'ingredient_substitute', count(*)::int from public.ingredient_substitutes where status = 'pending'
  union all select 'report', count(*)::int from public.content_reports where status = 'open'
$fn$;

revoke execute on function public.moderation_stats(int), public.moderation_review_hours(int), public.moderation_queue_sizes() from public;
grant execute on function public.moderation_stats(int), public.moderation_review_hours(int), public.moderation_queue_sizes() to anon, authenticated;
