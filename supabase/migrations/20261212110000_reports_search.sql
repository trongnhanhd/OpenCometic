-- Tìm kiếm không dấu và báo cáo vi phạm.
--   * vn_fold(text): bỏ dấu tiếng Việt (và dấu Latin thường gặp), chữ thường – IMMUTABLE để dùng cho cột sinh.
--     Cột search_plain trên recipes, ingredients, forum_posts: tìm "duong am" ra "dưỡng ẩm".
--   * content_reports: thành viên báo cáo công thức, đánh giá công thức, bình luận, bài / trả lời cộng đồng,
--     đánh giá nguyên liệu. Đánh giá công thức có khoá ghép nên entity_id = '<recipe_id>:<user_id>'.
--     Chỉ báo cáo được nội dung mình đang xem được; mỗi người một báo cáo đang mở cho mỗi nội dung;
--     tối đa 20 báo cáo mỗi giờ. Điều hành viên xử lý qua resolve_report (có thể ẩn nội dung luôn).

-- ---------------------------------------------------------------------------
-- Tìm kiếm không dấu
-- ---------------------------------------------------------------------------
create or replace function public.vn_fold(p text)
returns text language sql immutable parallel safe set search_path = '' as $fn$
  select lower(translate(p, 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿĀāĂăĄąĆćĈĉĊċČčĎďĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĨĩĪīĬĭĮįİĴĵĶķĹĺĻļĽľŃńŅņŇňŌōŎŏŐőŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŨũŪūŬŭŮůŰűŲųŴŵŶŷŸŹźŻżŽžƠơƯưẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹđĐ', 'AAAAAACEEEEIIIINOOOOOUUUUYaaaaaaceeeeiiiinooooouuuuyyAaAaAaCcCcCcCcDdEeEeEeEeEeGgGgGgGgHhIiIiIiIiIJjKkLlLlLlNnNnNnOoOoOoRrRrRrSsSsSsSsTtTtUuUuUuUuUuUuWwYyYZzZzZzOoUuAaAaAaAaAaAaAaAaAaAaAaAaEeEeEeEeEeEeEeEeIiIiOoOoOoOoOoOoOoOoOoOoOoOoUuUuUuUuUuUuUuYyYyYyYydD'))
$fn$;

alter table public.recipes add column search_plain text
  generated always as (public.vn_fold(search_text)) stored;
alter table public.ingredients add column search_plain text
  generated always as (public.vn_fold(coalesce(name_vi, '') || ' ' || coalesce(name_en, '') || ' ' || coalesce(inci_name, ''))) stored;
alter table public.forum_posts add column search_plain text
  generated always as (public.vn_fold(title || ' ' || body)) stored;

-- ---------------------------------------------------------------------------
-- Báo cáo vi phạm
-- ---------------------------------------------------------------------------
create table public.content_reports (
  id           bigint generated always as identity primary key,
  entity_type  text not null check (entity_type in ('recipe', 'rating', 'comment', 'forum_post', 'forum_reply', 'ingredient_review')),
  entity_id    text not null check (char_length(entity_id) between 1 and 100),
  reason       text not null check (reason in ('spam', 'unsafe', 'offensive', 'misinformation', 'copyright', 'other')),
  note         text check (char_length(btrim(note)) between 1 and 1000),
  reporter_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status       text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by  uuid references public.profiles (id) on delete set null,
  resolved_at  timestamptz,
  resolution   text check (char_length(resolution) <= 1000),
  created_at   timestamptz not null default now()
);
create index content_reports_queue_idx on public.content_reports (status, created_at);
create index content_reports_entity_idx on public.content_reports (entity_type, entity_id);
create unique index content_reports_one_open on public.content_reports (entity_type, entity_id, reporter_id) where status = 'open';

-- Nội dung có tồn tại và người gọi có đang xem được không (chạy theo RLS của người gọi)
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
    else false
  end;
end $fn$;

-- Trigger chạy với quyền người gửi (không security definer) để kiểm tra theo đúng RLS của họ
create or replace function public.content_report_before_insert()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is null then
    return new;  -- chỉ dùng khi nạp dữ liệu bằng quyền quản trị
  end if;
  new.reporter_id := auth.uid();
  new.status := 'open';
  new.resolved_by := null;
  new.resolved_at := null;
  new.resolution := null;
  new.created_at := now();
  if not public.report_target_visible(new.entity_type, new.entity_id) then
    raise exception 'Không tìm thấy nội dung cần báo cáo';
  end if;
  if (select count(*) from public.content_reports r where r.reporter_id = auth.uid() and r.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Bạn báo cáo quá nhanh: tối đa 20 báo cáo mỗi giờ, hãy thử lại sau';
  end if;
  return new;
end $fn$;

create trigger content_reports_before_insert
  before insert on public.content_reports
  for each row execute function public.content_report_before_insert();

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report'));

-- Xử lý báo cáo: 'resolved' (đã xử lý) hoặc 'dismissed' (không vi phạm). p_hide: ẩn luôn nội dung
-- (bình luận, đánh giá công thức, bài / trả lời cộng đồng, đánh giá nguyên liệu). Công thức xử lý ở trang kiểm duyệt công thức.
-- Đóng mọi báo cáo đang mở của cùng nội dung.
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

alter table public.content_reports enable row level security;
create policy content_reports_read on public.content_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_staff());
create policy content_reports_insert on public.content_reports for insert to authenticated
  with check (reporter_id = auth.uid());

revoke all on public.content_reports from anon, authenticated;
grant select on public.content_reports to authenticated;
grant insert (entity_type, entity_id, reason, note) on public.content_reports to authenticated;

revoke execute on function public.resolve_report(bigint, text, boolean, text) from public, anon;
grant execute on function public.resolve_report(bigint, text, boolean, text) to authenticated;
revoke execute on function public.report_target_visible(text, text) from public, anon;
grant execute on function public.report_target_visible(text, text) to authenticated;
