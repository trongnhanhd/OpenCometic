-- Thư viện nguyên liệu: đánh giá nguyên liệu của thành viên và ghi chú duyệt cho tác giả ("cần sửa").
--   * ingredient_reviews: mỗi thành viên một đánh giá cho mỗi nguyên liệu đã duyệt – sao 1–5, tiêu chí tuỳ chọn
--     (chất lượng, dễ dùng, mùi), nơi mua, nhận xét. Hiện ngay; điều hành viên ẩn / hiện, ghi moderation_events.
--   * ingredient_review_stats: điểm trung bình theo nguyên liệu, chỉ tính đánh giá đang hiện.
--   * recipe_review_notes: tác giả (và điều hành viên) đọc ghi chú kiểm duyệt của công thức mình
--     mà không mở quyền đọc cả bảng moderation_events.

create table public.ingredient_reviews (
  id            bigint generated always as identity primary key,
  ingredient_id text not null references public.ingredients (id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  stars         smallint not null check (stars between 1 and 5),
  quality       smallint check (quality between 1 and 5),
  ease          smallint check (ease between 1 and 5),
  scent         smallint check (scent between 1 and 5),
  where_to_buy  text check (char_length(btrim(where_to_buy)) between 1 and 200),
  body          text check (char_length(btrim(body)) between 1 and 4000),
  status        text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint ingredient_reviews_one_per_user unique (ingredient_id, user_id)
);
create index ingredient_reviews_ingredient_idx on public.ingredient_reviews (ingredient_id, status, created_at desc);
create index ingredient_reviews_user_idx on public.ingredient_reviews (user_id, created_at desc);

create or replace function public.ingredient_review_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := coalesce(auth.uid(), new.user_id);
  new.status := 'visible';
  new.created_at := now();
  new.updated_at := now();
  if auth.uid() is not null and not public.is_staff() then
    if (select count(*) from public.ingredient_reviews r where r.user_id = auth.uid() and r.created_at > now() - interval '1 hour') >= 20 then
      raise exception 'Bạn đánh giá quá nhanh: tối đa 20 đánh giá mỗi giờ, hãy thử lại sau';
    end if;
  end if;
  return new;
end $$;

create trigger ingredient_reviews_before_insert
  before insert on public.ingredient_reviews
  for each row execute function public.ingredient_review_before_insert();

create or replace function public.ingredient_review_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    if new.status is distinct from old.status and not public.is_staff() then
      raise exception 'Chỉ điều hành viên được ẩn hoặc hiện đánh giá';
    end if;
    if new.user_id is distinct from old.user_id then
      raise exception 'Không được đổi người viết đánh giá';
    end if;
    if (new.stars, new.quality, new.ease, new.scent, new.where_to_buy, new.body)
       is distinct from (old.stars, old.quality, old.ease, old.scent, old.where_to_buy, old.body)
       and old.user_id is distinct from auth.uid() then
      raise exception 'Chỉ người viết được sửa nội dung đánh giá';
    end if;
  end if;
  return new;
end $$;

create trigger ingredient_reviews_before_update
  before update on public.ingredient_reviews
  for each row execute function public.ingredient_review_before_update();

-- Điểm trung bình: chỉ đánh giá đang hiện (security_invoker để vẫn theo RLS của bảng gốc)
create view public.ingredient_review_stats with (security_invoker = true) as
  select ingredient_id,
         count(*)::int                       as review_count,
         round(avg(stars)::numeric, 2)       as avg_stars,
         round(avg(quality)::numeric, 2)     as avg_quality,
         round(avg(ease)::numeric, 2)        as avg_ease,
         round(avg(scent)::numeric, 2)       as avg_scent
  from public.ingredient_reviews
  where status = 'visible'
  group by ingredient_id;

-- ---------------------------------------------------------------------------
-- Kiểm duyệt
-- ---------------------------------------------------------------------------
alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review'));

create or replace function public.moderate_ingredient_review(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được kiểm duyệt đánh giá nguyên liệu';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.ingredient_reviews where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy đánh giá %', p_id;
  end if;
  update public.ingredient_reviews set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('ingredient_review', p_id::text, old_status, p_status, auth.uid(), p_note);
end $$;

-- Ghi chú kiểm duyệt của một công thức: tác giả hoặc điều hành viên đọc được (mới nhất trước)
create or replace function public.recipe_review_notes(p_recipe_id text)
returns table (from_status text, to_status text, note text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select e.from_status, e.to_status, e.note, e.created_at
  from public.moderation_events e
  join public.recipes r on r.id = e.entity_id
  where e.entity_type = 'recipe'
    and e.entity_id = p_recipe_id
    and (public.is_staff() or (auth.uid() is not null and r.author_id = auth.uid()))
  order by e.created_at desc, e.id desc
$$;

-- ---------------------------------------------------------------------------
-- Quyền
-- ---------------------------------------------------------------------------
alter table public.ingredient_reviews enable row level security;

create policy ingredient_reviews_read on public.ingredient_reviews for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
create policy ingredient_reviews_insert on public.ingredient_reviews for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.ingredients i where i.id = ingredient_id and i.status = 'approved'));
create policy ingredient_reviews_update on public.ingredient_reviews for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy ingredient_reviews_delete on public.ingredient_reviews for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());

revoke all on public.ingredient_reviews from anon, authenticated;
grant select on public.ingredient_reviews, public.ingredient_review_stats to anon, authenticated;
grant insert (ingredient_id, stars, quality, ease, scent, where_to_buy, body) on public.ingredient_reviews to authenticated;
grant update (stars, quality, ease, scent, where_to_buy, body) on public.ingredient_reviews to authenticated;
grant delete on public.ingredient_reviews to authenticated;

revoke execute on function public.moderate_ingredient_review(bigint, text, text) from public, anon;
grant execute on function public.moderate_ingredient_review(bigint, text, text) to authenticated;
revoke execute on function public.recipe_review_notes(text) from public, anon;
grant execute on function public.recipe_review_notes(text) to authenticated;
