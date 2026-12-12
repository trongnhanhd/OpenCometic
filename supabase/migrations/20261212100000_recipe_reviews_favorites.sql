-- Đánh giá công thức chi tiết và công thức yêu thích.
--   * ratings mở rộng thành đánh giá chi tiết: tiêu chí tuỳ chọn 1–5 (dễ làm, cảm giác trên da / tóc, độ ổn định),
--     số tuần đã dùng, loại da của người đánh giá, nhận xét. Vẫn mỗi người một đánh giá (khoá chính cũ).
--   * Điều hành viên ẩn / hiện đánh giá (moderate_rating, ghi moderation_events); đánh giá bị ẩn không được tính điểm.
--   * Thành viên chỉ ghi được các cột nội dung (grant theo cột); không tự đổi trạng thái.
--   * recipe_favorites: mỗi người lưu công thức yêu thích, chỉ chính mình xem được.

alter table public.ratings
  add column ease       smallint check (ease between 1 and 5),
  add column feel       smallint check (feel between 1 and 5),
  add column stability  smallint check (stability between 1 and 5),
  add column used_weeks smallint check (used_weeks between 0 and 104),
  add column skin_type  text check (skin_type in ('dry', 'oily', 'combination', 'normal', 'sensitive')),
  add column body       text check (char_length(btrim(body)) between 1 and 4000),
  add column status     text not null default 'visible' check (status in ('visible', 'hidden')),
  add column updated_at timestamptz not null default now();
create index ratings_recipe_idx on public.ratings (recipe_id, status, created_at desc);

create or replace function public.rating_before_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    if auth.uid() is not null then
      new.status := 'visible';
    end if;
    return new;
  end if;
  if auth.uid() is not null then
    if new.status is distinct from old.status and not public.is_staff() then
      raise exception 'Chỉ điều hành viên được ẩn hoặc hiện đánh giá';
    end if;
    if (new.recipe_id, new.user_id) is distinct from (old.recipe_id, old.user_id) then
      raise exception 'Không được đổi công thức hoặc người viết của đánh giá';
    end if;
  end if;
  return new;
end $$;

create trigger ratings_before_write
  before insert or update on public.ratings
  for each row execute function public.rating_before_write();

-- Số liệu cộng đồng: chỉ tính đánh giá đang hiện; thêm điểm theo tiêu chí và số nhận xét (cột mới ở cuối)
create or replace view public.recipe_stats with (security_invoker = true) as
select
  r.id as recipe_id,
  (select round(avg(stars)::numeric, 2) from public.ratings x where x.recipe_id = r.id and x.status = 'visible') as avg_stars,
  (select count(*) from public.ratings x where x.recipe_id = r.id and x.status = 'visible') as rating_count,
  (select count(*) from public.recipe_makes x where x.recipe_id = r.id) as make_count,
  (select count(*) from public.comments x where x.recipe_id = r.id and x.status = 'visible') as comment_count,
  (select round(avg(ease)::numeric, 2) from public.ratings x where x.recipe_id = r.id and x.status = 'visible') as avg_ease,
  (select round(avg(feel)::numeric, 2) from public.ratings x where x.recipe_id = r.id and x.status = 'visible') as avg_feel,
  (select round(avg(stability)::numeric, 2) from public.ratings x where x.recipe_id = r.id and x.status = 'visible') as avg_stability,
  (select count(*) from public.ratings x where x.recipe_id = r.id and x.status = 'visible' and x.body is not null) as review_count
from public.recipes r;

-- ---------------------------------------------------------------------------
-- Kiểm duyệt
-- ---------------------------------------------------------------------------
alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating'));

create or replace function public.moderate_rating(p_recipe_id text, p_user_id uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được kiểm duyệt đánh giá';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.ratings where recipe_id = p_recipe_id and user_id = p_user_id for update;
  if not found then
    raise exception 'Không tìm thấy đánh giá';
  end if;
  update public.ratings set status = p_status where recipe_id = p_recipe_id and user_id = p_user_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('rating', p_recipe_id || ':' || p_user_id::text, old_status, p_status, auth.uid(), p_note);
end $$;

-- ---------------------------------------------------------------------------
-- Công thức yêu thích
-- ---------------------------------------------------------------------------
create table public.recipe_favorites (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipe_id  text not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index recipe_favorites_recipe_idx on public.recipe_favorites (recipe_id);

-- ---------------------------------------------------------------------------
-- Quyền
-- ---------------------------------------------------------------------------
drop policy ratings_read on public.ratings;
create policy ratings_read on public.ratings for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
-- Điều hành viên đổi trạng thái qua moderate_rating (security definer); ratings_write giữ nguyên cho người viết

revoke insert, update on public.ratings from anon, authenticated;
grant insert (recipe_id, user_id, stars, ease, feel, stability, used_weeks, skin_type, body) on public.ratings to authenticated;
grant update (stars, ease, feel, stability, used_weeks, skin_type, body) on public.ratings to authenticated;

alter table public.recipe_favorites enable row level security;
create policy recipe_favorites_own on public.recipe_favorites for all to authenticated
  using (user_id = auth.uid())
  -- Chỉ lưu công thức mà người dùng đang xem được (RLS của recipes áp dụng trong truy vấn con)
  with check (user_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id));
revoke all on public.recipe_favorites from anon, authenticated;
grant select, delete on public.recipe_favorites to authenticated;
grant insert (recipe_id) on public.recipe_favorites to authenticated;

revoke execute on function public.moderate_rating(text, uuid, text, text) from public, anon;
grant execute on function public.moderate_rating(text, uuid, text, text) to authenticated;
