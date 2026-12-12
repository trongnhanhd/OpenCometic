-- Lô 12: theo dõi tác giả và bộ sưu tập công thức.
--   * author_follows: thành viên theo dõi tác giả; nhận thông báo khi tác giả có công thức mới được xuất bản
--     (công khai hoặc premium; không gửi cho công thức độc quyền). Danh sách người theo dõi chỉ chính người theo dõi đọc;
--     ai cũng xem được số người theo dõi qua follower_count().
--   * collections / collection_items: bộ sưu tập công thức, riêng tư hoặc công khai. Tối đa 50 bộ mỗi người, 200 công thức
--     mỗi bộ. Công thức trong bộ công khai vẫn theo quyền xem của chính công thức.

-- ---------------------------------------------------------------------------
-- Theo dõi tác giả
-- ---------------------------------------------------------------------------
create table public.author_follows (
  follower_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author_id    uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, author_id),
  check (follower_id <> author_id)
);
create index author_follows_author_idx on public.author_follows (author_id);

create or replace function public.author_follow_before_insert()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.follower_id := auth.uid();
  end if;
  new.created_at := now();
  if new.follower_id = new.author_id then
    raise exception 'Không tự theo dõi chính mình';
  end if;
  return new;
end $fn$;
create trigger author_follows_before_insert before insert on public.author_follows
  for each row execute function public.author_follow_before_insert();

alter table public.author_follows enable row level security;
create policy author_follows_own on public.author_follows for all to authenticated
  using (follower_id = auth.uid()) with check (follower_id = auth.uid());
revoke all on public.author_follows from anon, authenticated;
grant select, delete on public.author_follows to authenticated;
grant insert (author_id) on public.author_follows to authenticated;

create or replace function public.follower_count(p_author uuid)
returns int language sql stable security definer set search_path = '' as $fn$
  select count(*)::int from public.author_follows where author_id = p_author
$fn$;
revoke execute on function public.follower_count(uuid) from public;
grant execute on function public.follower_count(uuid) to anon, authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow'));

-- Công thức được xuất bản → báo cho người theo dõi tác giả (tối đa 2000 người mỗi lần)
create or replace function public.notify_followers_on_publish()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v_name text;
begin
  if new.entity_type <> 'recipe' or new.to_status <> 'published' or new.from_status is not distinct from 'published' then
    return new;
  end if;
  select * into r from public.recipes where id = new.entity_id;
  if not found or r.author_id is null or r.visibility = 'exclusive' then
    return new;
  end if;
  select display_name into v_name from public.profiles where id = r.author_id;
  insert into public.notifications (user_id, kind, title, link)
  select f.follower_id, 'follow', left(format('%s vừa xuất bản “%s”', v_name, r.title_vi), 300), '/recipes/' || r.slug
  from public.author_follows f
  where f.author_id = r.author_id
  limit 2000;
  return new;
end $fn$;
create trigger moderation_events_notify_followers after insert on public.moderation_events
  for each row execute function public.notify_followers_on_publish();
revoke execute on function public.notify_followers_on_publish() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Bộ sưu tập
-- ---------------------------------------------------------------------------
create table public.collections (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 2 and 100),
  description  text check (char_length(btrim(description)) between 1 and 500),
  is_public    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index collections_user_idx on public.collections (user_id, updated_at desc);

create or replace function public.collection_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.user_id := auth.uid();
    end if;
    new.created_at := now();
    if (select count(*) from public.collections c where c.user_id = new.user_id) >= 50 then
      raise exception 'Tối đa 50 bộ sưu tập mỗi người';
    end if;
  elsif new.user_id is distinct from old.user_id then
    raise exception 'Không đổi được chủ bộ sưu tập';
  end if;
  new.title := btrim(new.title);
  new.description := nullif(btrim(new.description), '');
  new.updated_at := now();
  return new;
end $fn$;
create trigger collections_before_write before insert or update on public.collections
  for each row execute function public.collection_before_write();

create table public.collection_items (
  collection_id  bigint not null references public.collections (id) on delete cascade,
  recipe_id      text not null references public.recipes (id) on delete cascade,
  note           text check (char_length(btrim(note)) between 1 and 300),
  added_at       timestamptz not null default now(),
  primary key (collection_id, recipe_id)
);
create index collection_items_recipe_idx on public.collection_items (recipe_id);

-- security definer: cập nhật updated_at của bộ sưu tập (cột không cấp quyền ghi cho người dùng)
create or replace function public.collection_item_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.added_at := now();
  new.note := nullif(btrim(new.note), '');
  if (select count(*) from public.collection_items i where i.collection_id = new.collection_id) >= 200 then
    raise exception 'Tối đa 200 công thức mỗi bộ sưu tập';
  end if;
  update public.collections set updated_at = now() where id = new.collection_id;
  return new;
end $fn$;
create trigger collection_items_before_insert before insert on public.collection_items
  for each row execute function public.collection_item_before_insert();

alter table public.collections enable row level security;
create policy collections_read on public.collections for select using (is_public or user_id = auth.uid());
create policy collections_insert on public.collections for insert to authenticated with check (user_id = auth.uid());
create policy collections_update on public.collections for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy collections_delete on public.collections for delete to authenticated using (user_id = auth.uid() or public.is_staff());
revoke all on public.collections from anon, authenticated;
grant select on public.collections to anon, authenticated;
grant insert (title, description, is_public), update (title, description, is_public) on public.collections to authenticated;
grant delete on public.collections to authenticated;

alter table public.collection_items enable row level security;
-- Đọc khi đọc được bộ sưu tập (RLS của collections áp dụng trong truy vấn con)
create policy collection_items_read on public.collection_items for select
  using (exists (select 1 from public.collections c where c.id = collection_id));
-- Chỉ thêm công thức mình đang xem được vào bộ của mình
create policy collection_items_insert on public.collection_items for insert to authenticated
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
              and exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy collection_items_delete on public.collection_items for delete to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()));
revoke all on public.collection_items from anon, authenticated;
grant select on public.collection_items to anon, authenticated;
grant insert (collection_id, recipe_id, note) on public.collection_items to authenticated;
grant delete on public.collection_items to authenticated;
revoke execute on function public.collection_item_before_insert() from public, anon, authenticated;
