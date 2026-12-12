-- Thông báo trong trang và hồ sơ công khai.
--   * notifications: mỗi người chỉ đọc / đánh dấu đã đọc / xoá thông báo của mình. Chỉ trigger (security definer)
--     tạo thông báo; người dùng không tự chèn được.
--     Nguồn: mọi sự kiện kiểm duyệt (moderation_events) gửi cho chủ nội dung; bình luận mới gửi tác giả công thức;
--     trả lời mới gửi tác giả bài cộng đồng; đánh giá có nhận xét gửi tác giả công thức; báo cáo được xử lý gửi người báo cáo.
--     Không gửi cho chính người thực hiện hành động.
--   * profiles.bio: giới thiệu ngắn hiện trên trang hồ sơ công khai /u/[id].

-- ---------------------------------------------------------------------------
-- Hồ sơ công khai
-- ---------------------------------------------------------------------------
alter table public.profiles add column bio text check (char_length(btrim(bio)) between 1 and 500);
grant select (bio) on public.profiles to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Thông báo
-- ---------------------------------------------------------------------------
create table public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('moderation', 'comment', 'reply', 'review', 'report')),
  title      text not null check (char_length(title) between 1 and 300),
  body       text check (char_length(body) <= 500),
  link       text check (link ~ '^/'),
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create or replace function public.notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if p_user is null or p_user is not distinct from auth.uid() then
    return;
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    return;
  end if;
  insert into public.notifications (user_id, kind, title, body, link)
  values (p_user, p_kind, left(p_title, 300), left(nullif(btrim(p_body), ''), 500), p_link);
end $fn$;
revoke execute on function public.notify(uuid, text, text, text, text) from public, anon, authenticated;

create or replace function public.status_vi(p text)
returns text language sql immutable set search_path = '' as $fn$
  select case p
    when 'published' then 'đã được xuất bản'
    when 'rejected' then 'bị trả về'
    when 'archived' then 'đã được lưu trữ'
    when 'draft' then 'được chuyển về nháp'
    when 'pending_review' then 'đang chờ duyệt'
    when 'approved' then 'đã được duyệt'
    when 'needs_changes' then 'cần sửa'
    when 'visible' then 'đã được hiện'
    when 'hidden' then 'đã bị ẩn'
    when 'pending' then 'đang chờ duyệt'
    else p
  end
$fn$;

-- Sự kiện kiểm duyệt → chủ nội dung
create or replace function public.notify_moderation_event()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid;
  v_title text;
  v_link text;
  v_name text;
  v_slug text;
  v_ref bigint;
begin
  if new.from_status is not distinct from new.to_status then
    return new;
  end if;
  case new.entity_type
    when 'recipe' then
      select author_id, title_vi, slug into v_user, v_name, v_slug from public.recipes where id = new.entity_id;
      v_title := format('Công thức “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug;
    when 'warning' then
      select created_by into v_user from public.safety_warnings where id = new.entity_id;
      v_title := format('Cảnh báo bạn đề xuất %s', public.status_vi(new.to_status));
      v_link := '/my#canh-bao';
    when 'comment' then
      select c.user_id, r.slug into v_user, v_slug from public.comments c join public.recipes r on r.id = c.recipe_id
       where c.id = new.entity_id::bigint;
      v_title := format('Bình luận của bạn %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#cong-dong';
    when 'forum_post' then
      select author_id, title into v_user, v_name from public.forum_posts where id = new.entity_id::bigint;
      v_title := format('Bài “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := '/community/' || new.entity_id;
    when 'forum_reply' then
      select author_id, post_id into v_user, v_ref from public.forum_replies where id = new.entity_id::bigint;
      v_title := format('Trả lời của bạn %s', public.status_vi(new.to_status));
      v_link := '/community/' || v_ref || '#tra-loi';
    when 'ingredient_review' then
      select user_id, ingredient_id into v_user, v_name from public.ingredient_reviews where id = new.entity_id::bigint;
      v_title := format('Đánh giá nguyên liệu của bạn %s', public.status_vi(new.to_status));
      v_link := '/ingredients/' || v_name;
    when 'rating' then
      v_user := split_part(new.entity_id, ':', 2)::uuid;
      select slug into v_slug from public.recipes where id = split_part(new.entity_id, ':', 1);
      v_title := format('Đánh giá công thức của bạn %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#danh-gia';
    else
      return new;
  end case;
  if v_link is null then
    return new;
  end if;
  perform public.notify(v_user, 'moderation', v_title, new.note, v_link);
  return new;
end $fn$;

create trigger moderation_events_notify
  after insert on public.moderation_events
  for each row execute function public.notify_moderation_event();

-- Bình luận mới → tác giả công thức
create or replace function public.notify_new_comment()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r record;
begin
  select author_id, title_vi, slug into r from public.recipes where id = new.recipe_id;
  perform public.notify(r.author_id, 'comment',
    format('%s bình luận về “%s”', coalesce((select display_name from public.profiles where id = new.user_id), 'Thành viên'), r.title_vi),
    left(new.body, 200), '/recipes/' || r.slug || '#cong-dong');
  return new;
end $fn$;
create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_new_comment();

-- Trả lời mới → tác giả bài
create or replace function public.notify_new_reply()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  p record;
begin
  select author_id, title into p from public.forum_posts where id = new.post_id;
  perform public.notify(p.author_id, 'reply',
    format('%s trả lời bài “%s”', coalesce((select display_name from public.profiles where id = new.author_id), 'Thành viên'), p.title),
    left(new.body, 200), '/community/' || new.post_id || '#tra-loi');
  return new;
end $fn$;
create trigger forum_replies_notify after insert on public.forum_replies
  for each row execute function public.notify_new_reply();

-- Đánh giá có nhận xét (mới hoặc vừa thêm nhận xét) → tác giả công thức
create or replace function public.notify_new_rating()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r record;
begin
  if new.body is null or (tg_op = 'UPDATE' and old.body is not null) then
    return new;
  end if;
  select author_id, title_vi, slug into r from public.recipes where id = new.recipe_id;
  perform public.notify(r.author_id, 'review',
    format('%s đánh giá %s★ cho “%s”', coalesce((select display_name from public.profiles where id = new.user_id), 'Thành viên'), new.stars, r.title_vi),
    left(new.body, 200), '/recipes/' || r.slug || '#danh-gia');
  return new;
end $fn$;
create trigger ratings_notify after insert or update of body on public.ratings
  for each row execute function public.notify_new_rating();

-- Báo cáo được xử lý → người báo cáo
create or replace function public.notify_report_closed()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if old.status = 'open' and new.status <> 'open' then
    perform public.notify(new.reporter_id, 'report',
      case new.status when 'resolved' then 'Báo cáo của bạn đã được xử lý' else 'Báo cáo của bạn đã được xem xét: không vi phạm' end,
      new.resolution, null);
  end if;
  return new;
end $fn$;
create trigger content_reports_notify after update of status on public.content_reports
  for each row execute function public.notify_report_closed();

revoke execute on function public.notify_moderation_event(), public.notify_new_comment(), public.notify_new_reply(),
  public.notify_new_rating(), public.notify_report_closed() from public, anon, authenticated;

-- Đánh dấu đã đọc: tất cả, hoặc theo danh sách id
create or replace function public.mark_notifications_read(p_ids bigint[] default null)
returns int language plpgsql security definer set search_path = '' as $fn$
declare
  n int;
begin
  if auth.uid() is null then
    raise exception 'Cần đăng nhập';
  end if;
  update public.notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids));
  get diagnostics n = row_count;
  return n;
end $fn$;
revoke execute on function public.mark_notifications_read(bigint[]) from public, anon;
grant execute on function public.mark_notifications_read(bigint[]) to authenticated;

alter table public.notifications enable row level security;
create policy notifications_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
