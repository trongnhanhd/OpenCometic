-- Cộng đồng: bài viết thảo luận, hỏi đáp, tin luật, tin hoạt chất / sản phẩm và tin tức, kèm trả lời.
--   * Thảo luận và hỏi đáp hiện ngay; tin luật và tin tức của thành viên chờ điều hành viên duyệt và phải có nguồn.
--   * Điều hành viên ẩn / hiện, ghim, khoá bài; mọi lần đổi trạng thái ghi vào moderation_events.
--   * Giới hạn tần suất: thành viên đăng tối đa 5 bài và 30 trả lời mỗi giờ.

create table public.forum_posts (
  id               bigint generated always as identity primary key,
  author_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category         text not null check (category in ('discussion', 'question', 'recipe', 'active', 'product', 'law', 'news')),
  title            text not null check (char_length(btrim(title)) between 5 and 200),
  body             text not null check (char_length(btrim(body)) between 1 and 20000),
  source_url       text check (source_url is null or source_url ~* '^https?://[^\s]+$'),
  recipe_id        text references public.recipes (id) on delete set null,
  ingredient_id    text references public.ingredients (id) on delete set null,
  status           text not null default 'visible' check (status in ('pending', 'visible', 'hidden')),
  pinned           boolean not null default false,
  locked           boolean not null default false,
  reply_count      integer not null default 0,
  last_activity_at timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- Tin luật và tin tức phải dẫn nguồn
  constraint forum_posts_news_source check (category not in ('law', 'news') or source_url is not null)
);
create index forum_posts_list_idx on public.forum_posts (status, pinned desc, last_activity_at desc);
create index forum_posts_category_idx on public.forum_posts (category, last_activity_at desc);
create index forum_posts_recipe_idx on public.forum_posts (recipe_id) where recipe_id is not null;
create index forum_posts_ingredient_idx on public.forum_posts (ingredient_id) where ingredient_id is not null;
create index forum_posts_author_idx on public.forum_posts (author_id, created_at desc);

create table public.forum_replies (
  id         bigint generated always as identity primary key,
  post_id    bigint not null references public.forum_posts (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 8000),
  status     text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index forum_replies_post_idx on public.forum_replies (post_id, created_at);
create index forum_replies_author_idx on public.forum_replies (author_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Ràng buộc khi đăng / sửa
-- ---------------------------------------------------------------------------
create or replace function public.forum_post_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := coalesce(auth.uid(), new.author_id);
  new.reply_count := 0;
  new.last_activity_at := now();
  new.created_at := now();
  new.updated_at := now();
  if auth.uid() is not null and not public.is_staff() then
    new.pinned := false;
    new.locked := false;
    new.status := case when new.category in ('law', 'news') then 'pending' else 'visible' end;
    if (select count(*) from public.forum_posts p where p.author_id = auth.uid() and p.created_at > now() - interval '1 hour') >= 5 then
      raise exception 'Bạn đăng quá nhanh: tối đa 5 bài mỗi giờ, hãy thử lại sau';
    end if;
  end if;
  return new;
end $$;

create trigger forum_posts_before_insert
  before insert on public.forum_posts
  for each row execute function public.forum_post_before_insert();

-- Bộ đếm trả lời (cờ app.forum_counter) chỉ đổi reply_count / last_activity_at, không qua kiểm tra quyền
create or replace function public.forum_post_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_setting('app.forum_counter', true) = 'on' then
    return new;
  end if;
  new.updated_at := now();
  if auth.uid() is not null and not public.is_staff() then
    if new.status is distinct from old.status or new.pinned is distinct from old.pinned or new.locked is distinct from old.locked then
      raise exception 'Chỉ điều hành viên được duyệt, ẩn, ghim hoặc khoá bài';
    end if;
    if old.category in ('law', 'news') and old.status = 'visible'
       and (new.title is distinct from old.title or new.body is distinct from old.body or new.source_url is distinct from old.source_url) then
      new.status := 'pending';
    end if;
  end if;
  return new;
end $$;

create trigger forum_posts_before_update
  before update on public.forum_posts
  for each row execute function public.forum_post_before_update();

create or replace function public.forum_reply_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := coalesce(auth.uid(), new.author_id);
  new.status := 'visible';
  new.created_at := now();
  new.updated_at := now();
  if auth.uid() is not null and not public.is_staff() then
    if exists (select 1 from public.forum_posts p where p.id = new.post_id and p.locked) then
      raise exception 'Bài viết đã khoá, không nhận thêm trả lời';
    end if;
    if (select count(*) from public.forum_replies r where r.author_id = auth.uid() and r.created_at > now() - interval '1 hour') >= 30 then
      raise exception 'Bạn trả lời quá nhanh: tối đa 30 trả lời mỗi giờ, hãy thử lại sau';
    end if;
  end if;
  return new;
end $$;

create trigger forum_replies_before_insert
  before insert on public.forum_replies
  for each row execute function public.forum_reply_before_insert();

create or replace function public.forum_reply_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status is distinct from old.status and auth.uid() is not null and not public.is_staff() then
    raise exception 'Chỉ điều hành viên được ẩn hoặc hiện trả lời';
  end if;
  return new;
end $$;

create trigger forum_replies_before_update
  before update on public.forum_replies
  for each row execute function public.forum_reply_before_update();

-- Đếm trả lời đang hiện và thời điểm hoạt động gần nhất của bài
create or replace function public.forum_refresh_post(p_post_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.forum_posts p set
    reply_count = (select count(*) from public.forum_replies r where r.post_id = p.id and r.status = 'visible'),
    last_activity_at = greatest(p.created_at, coalesce((select max(r.created_at) from public.forum_replies r where r.post_id = p.id and r.status = 'visible'), p.created_at))
  where p.id = p_post_id
$$;

create or replace function public.forum_reply_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Bỏ qua kiểm tra quyền sửa bài khi chỉ cập nhật bộ đếm
  perform set_config('app.forum_counter', 'on', true);
  perform public.forum_refresh_post(coalesce(new.post_id, old.post_id));
  perform set_config('app.forum_counter', '', true);
  return null;
end $$;

create trigger forum_replies_after_change
  after insert or delete or update of status on public.forum_replies
  for each row execute function public.forum_reply_after_change();

-- ---------------------------------------------------------------------------
-- Kiểm duyệt
-- ---------------------------------------------------------------------------
alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order', 'forum_post', 'forum_reply'));

create or replace function public.moderate_forum_post(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được kiểm duyệt bài viết';
  end if;
  if p_status not in ('pending', 'visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.forum_posts where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy bài viết %', p_id;
  end if;
  update public.forum_posts set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('forum_post', p_id::text, old_status, p_status, auth.uid(), p_note);
end $$;

create or replace function public.moderate_forum_reply(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được kiểm duyệt trả lời';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.forum_replies where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy trả lời %', p_id;
  end if;
  update public.forum_replies set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('forum_reply', p_id::text, old_status, p_status, auth.uid(), p_note);
end $$;

create or replace function public.set_forum_post_flags(p_id bigint, p_pinned boolean, p_locked boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được ghim hoặc khoá bài';
  end if;
  update public.forum_posts set pinned = p_pinned, locked = p_locked where id = p_id;
  if not found then
    raise exception 'Không tìm thấy bài viết %', p_id;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Quyền
-- ---------------------------------------------------------------------------
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;

create policy forum_posts_read on public.forum_posts for select
  using (status = 'visible' or author_id = auth.uid() or public.is_staff());
create policy forum_posts_insert on public.forum_posts for insert to authenticated
  with check (author_id = auth.uid());
create policy forum_posts_update on public.forum_posts for update to authenticated
  using (author_id = auth.uid() or public.is_staff()) with check (author_id = auth.uid() or public.is_staff());
create policy forum_posts_delete on public.forum_posts for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

create policy forum_replies_read on public.forum_replies for select
  using (
    (status = 'visible' and exists (select 1 from public.forum_posts p where p.id = post_id and p.status = 'visible'))
    or author_id = auth.uid() or public.is_staff()
  );
create policy forum_replies_insert on public.forum_replies for insert to authenticated
  with check (author_id = auth.uid()
              and exists (select 1 from public.forum_posts p where p.id = post_id and (p.status = 'visible' or public.is_staff())));
create policy forum_replies_update on public.forum_replies for update to authenticated
  using (author_id = auth.uid() or public.is_staff()) with check (author_id = auth.uid() or public.is_staff());
create policy forum_replies_delete on public.forum_replies for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

grant select on public.forum_posts, public.forum_replies to anon, authenticated;
grant insert (category, title, body, source_url, recipe_id, ingredient_id) on public.forum_posts to authenticated;
grant update (title, body, source_url) on public.forum_posts to authenticated;
grant delete on public.forum_posts to authenticated;
grant insert (post_id, body) on public.forum_replies to authenticated;
grant update (body) on public.forum_replies to authenticated;
grant delete on public.forum_replies to authenticated;

revoke execute on function public.moderate_forum_post(bigint, text, text) from public, anon;
revoke execute on function public.moderate_forum_reply(bigint, text, text) from public, anon;
revoke execute on function public.set_forum_post_flags(bigint, boolean, boolean) from public, anon;
revoke execute on function public.forum_refresh_post(bigint) from public, anon, authenticated;
grant execute on function public.moderate_forum_post(bigint, text, text) to authenticated;
grant execute on function public.moderate_forum_reply(bigint, text, text) to authenticated;
grant execute on function public.set_forum_post_flags(bigint, boolean, boolean) to authenticated;
