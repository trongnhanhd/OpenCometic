-- Ảnh công thức và mẻ làm thử.
--   * Kho 'recipe-photos' trên Supabase Storage, riêng tư: tối đa 3 MB, JPEG / PNG / WebP. Thành viên chỉ tải lên thư mục
--     mang id của mình (<user_id>/<tên tệp>). Ai cũng xem được ảnh đã duyệt (qua đường dẫn ký tạm thời);
--     ảnh chờ duyệt / bị ẩn chỉ người đăng và điều hành viên xem được.
--   * recipe_photos: mỗi ảnh gắn một công thức đã xuất bản, tuỳ chọn gắn mẻ làm thử của chính mình. Ảnh mới chờ duyệt
--     (pending); điều hành viên duyệt (visible) hoặc ẩn (hidden) qua moderate_photo, người đăng nhận thông báo.
--     Tối đa 10 ảnh mỗi ngày cho mỗi thành viên.
--   Phần Storage chỉ chạy khi có schema storage (dự án Supabase thật); CSDL kiểm thử bỏ qua.

create table public.recipe_photos (
  id          bigint generated always as identity primary key,
  recipe_id   text not null references public.recipes (id) on delete cascade,
  make_id     bigint references public.recipe_makes (id) on delete set null,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  path        text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  caption     text check (char_length(btrim(caption)) between 1 and 300),
  status      text not null default 'pending' check (status in ('pending', 'visible', 'hidden')),
  created_at  timestamptz not null default now()
);
create index recipe_photos_recipe_idx on public.recipe_photos (recipe_id, status, created_at desc);
create index recipe_photos_queue_idx on public.recipe_photos (status, created_at) where status = 'pending';

create or replace function public.recipe_photo_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.user_id := auth.uid();
  new.status := 'pending';
  new.created_at := now();
  if new.path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$' then
    raise exception 'Đường dẫn ảnh không hợp lệ';
  end if;
  if split_part(new.path, '/', 1) <> auth.uid()::text then
    raise exception 'Đường dẫn ảnh phải nằm trong thư mục của bạn';
  end if;
  if new.make_id is not null
     and not exists (select 1 from public.recipe_makes m where m.id = new.make_id and m.user_id = auth.uid() and m.recipe_id = new.recipe_id) then
    raise exception 'Chỉ gắn ảnh với mẻ làm thử của chính bạn';
  end if;
  if not public.is_staff()
     and (select count(*) from public.recipe_photos p where p.user_id = auth.uid() and p.created_at > now() - interval '1 day') >= 10 then
    raise exception 'Tối đa 10 ảnh mỗi ngày, hãy thử lại sau';
  end if;
  return new;
end $fn$;
create trigger recipe_photos_before_insert before insert on public.recipe_photos
  for each row execute function public.recipe_photo_before_insert();

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report', 'ingredient_proposal', 'photo'));

create or replace function public.moderate_photo(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt ảnh';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.recipe_photos where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy ảnh %', p_id;
  end if;
  update public.recipe_photos set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('photo', p_id::text, old_status, p_status, auth.uid(), p_note);
end $fn$;
revoke execute on function public.moderate_photo(bigint, text, text) from public, anon;
grant execute on function public.moderate_photo(bigint, text, text) to authenticated;

alter table public.recipe_photos enable row level security;
create policy recipe_photos_read on public.recipe_photos for select
  using ((status = 'visible' and exists (select 1 from public.recipes r where r.id = recipe_id))
         or user_id = auth.uid() or public.is_staff());
create policy recipe_photos_insert on public.recipe_photos for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.status = 'published'));
create policy recipe_photos_delete on public.recipe_photos for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());
revoke all on public.recipe_photos from anon, authenticated;
grant select on public.recipe_photos to anon, authenticated;
grant insert (recipe_id, make_id, path, caption) on public.recipe_photos to authenticated;
grant delete on public.recipe_photos to authenticated;

-- Báo cáo vi phạm cho ảnh
alter table public.content_reports drop constraint content_reports_entity_type_check;
alter table public.content_reports add constraint content_reports_entity_type_check
  check (entity_type in ('recipe', 'rating', 'comment', 'forum_post', 'forum_reply', 'ingredient_review', 'photo'));

-- Báo cáo ảnh: kiểm tra ảnh tồn tại theo quyền người báo cáo, ẩn ảnh khi xác nhận vi phạm
create or replace function public.report_target_visible(p_type text, p_id text)
returns boolean language plpgsql stable set search_path = '' as $fn$
begin
  if p_type = 'recipe' then
    return exists (select 1 from public.recipes where id = p_id);
  end if;
  if p_type = 'rating' then
    if p_id !~ '^[^:]{1,60}:[0-9a-fA-F-]{36}$' then
      return false;
    end if;
    return exists (select 1 from public.ratings
                   where recipe_id = split_part(p_id, ':', 1) and user_id = split_part(p_id, ':', 2)::uuid);
  end if;
  if p_id !~ '^[0-9]{1,18}$' then
    return false;
  end if;
  return case p_type
    when 'comment'           then exists (select 1 from public.comments where id = p_id::bigint)
    when 'forum_post'        then exists (select 1 from public.forum_posts where id = p_id::bigint)
    when 'forum_reply'       then exists (select 1 from public.forum_replies where id = p_id::bigint)
    when 'ingredient_review' then exists (select 1 from public.ingredient_reviews where id = p_id::bigint)
    when 'photo'             then exists (select 1 from public.recipe_photos where id = p_id::bigint)
    else false
  end;
end $fn$;

create or replace function public.resolve_report(p_id bigint, p_status text, p_hide boolean default false, p_note text default null)
returns int language plpgsql security definer set search_path = '' as $fn$
declare
  rep public.content_reports;
  n int;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được xử lý báo cáo';
  end if;
  if p_status not in ('resolved', 'dismissed') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select * into rep from public.content_reports where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy báo cáo %', p_id;
  end if;
  if p_hide then
    if p_status <> 'resolved' then
      raise exception 'Chỉ ẩn nội dung khi xác nhận vi phạm';
    end if;
    case rep.entity_type
      when 'comment'           then perform public.moderate_comment(rep.entity_id::bigint, 'hidden', p_note);
      when 'forum_post'        then perform public.moderate_forum_post(rep.entity_id::bigint, 'hidden', p_note);
      when 'forum_reply'       then perform public.moderate_forum_reply(rep.entity_id::bigint, 'hidden', p_note);
      when 'ingredient_review' then perform public.moderate_ingredient_review(rep.entity_id::bigint, 'hidden', p_note);
      when 'photo'             then perform public.moderate_photo(rep.entity_id::bigint, 'hidden', p_note);
      when 'rating'            then perform public.moderate_rating(split_part(rep.entity_id, ':', 1), split_part(rep.entity_id, ':', 2)::uuid, 'hidden', p_note);
      else raise exception 'Công thức bị báo cáo được xử lý ở trang kiểm duyệt công thức';
    end case;
  end if;
  update public.content_reports
     set status = p_status, resolved_by = auth.uid(), resolved_at = now(), resolution = nullif(btrim(p_note), '')
   where entity_type = rep.entity_type and entity_id = rep.entity_id and status = 'open';
  get diagnostics n = row_count;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('report', p_id::text, rep.status, p_status, auth.uid(),
          concat_ws(' · ', rep.entity_type || ' ' || rep.entity_id, case when p_hide then 'đã ẩn nội dung' end, nullif(btrim(p_note), '')));
  return n;
end $fn$;


-- ---------------------------------------------------------------------------
-- Supabase Storage (bỏ qua khi không có schema storage)
-- ---------------------------------------------------------------------------
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Không có schema storage: bỏ qua phần kho ảnh';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('recipe-photos', 'recipe-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

  execute $p$drop policy if exists recipe_photos_upload on storage.objects$p$;
  execute $p$drop policy if exists recipe_photos_view on storage.objects$p$;
  execute $p$drop policy if exists recipe_photos_remove on storage.objects$p$;
  -- Tải lên: chỉ vào thư mục mang id của mình
  execute $p$create policy recipe_photos_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'recipe-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
  -- Xem (tạo đường dẫn ký): theo quyền đọc dòng recipe_photos tương ứng, hoặc tệp của chính mình
  execute $p$create policy recipe_photos_view on storage.objects for select
    using (bucket_id = 'recipe-photos'
           and ((storage.foldername(name))[1] = auth.uid()::text
                or exists (select 1 from public.recipe_photos p where p.path = name)))$p$;
  -- Xoá: tệp của mình hoặc điều hành viên
  execute $p$create policy recipe_photos_remove on storage.objects for delete to authenticated
    using (bucket_id = 'recipe-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()))$p$;
end
$do$;

-- Thông báo kết quả duyệt ảnh cho người đăng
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
    when 'ingredient_proposal' then
      select user_id, name_vi, ingredient_id into v_user, v_name, v_slug from public.ingredient_proposals where id = new.entity_id::bigint;
      v_title := format('Đề xuất nguyên liệu “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := case when v_slug is not null then '/ingredients/' || v_slug else '/ingredients/propose' end;
    when 'photo' then
      select p.user_id, r.slug into v_user, v_slug from public.recipe_photos p join public.recipes r on r.id = p.recipe_id
       where p.id = new.entity_id::bigint;
      v_title := format('Ảnh bạn đăng %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#anh';
    else
      return new;
  end case;
  if v_link is null then
    return new;
  end if;
  perform public.notify(v_user, 'moderation', v_title, new.note, v_link);
  return new;
end $fn$;

