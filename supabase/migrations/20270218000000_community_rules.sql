-- Thành viên đọc bài Quy tắc cộng đồng rồi bình luận "Đồng ý" một lần, sau đó mới đăng bài, bình luận, đánh giá.
--   * profiles.rules_agreed_at: thời điểm đồng ý, trống là chưa. Trang đọc cột này cùng lúc với hồ sơ người xem nên không tốn thêm truy vấn;
--     phần chặn xem công thức mở nằm ở trang web (lib/rules.ts), CSDL chỉ chặn việc ghi.
--   * Cột chỉ đổi qua trả lời ở bài quy tắc: thêm trả lời "Đồng ý" thì ghi, tự xoá hay tự sửa hết các trả lời đó thì rút lại.
--     Điều hành viên dọn bớt trả lời không làm thành viên mất quyền.
-- Điều hành viên và quản trị viên không phải đồng ý.

alter table public.profiles add column rules_agreed_at timestamptz;
comment on column public.profiles.rules_agreed_at is 'Lúc thành viên bình luận "Đồng ý" ở bài Quy tắc cộng đồng; chỉ ghi qua trigger của forum_replies';
grant select (rules_agreed_at) on public.profiles to authenticated;

create function public.guard_profile_rules() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.rules_agreed_at is distinct from old.rules_agreed_at
     and coalesce(current_setting('opencosmetic.rules', true), '') <> 'on'
     and coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    raise exception 'Bình luận "Đồng ý" ở bài Quy tắc cộng đồng để ghi nhận';
  end if;
  return new;
end $$;
create trigger profiles_guard_rules before update on public.profiles for each row execute function public.guard_profile_rules();

-- Bài "Quy tắc cộng đồng OpenCosmetic", opencometic.com/community/1. Phải khớp RULES_POST_ID ở lib/rules.ts.
create function public.rules_post_id() returns bigint language sql immutable set search_path = '' as 'select 1::bigint';

-- "Đồng ý", "em đồng ý ạ", "dong y", "I agree" (trang tiếng Anh); "chưa đồng ý" thì không tính. Phải khớp saysAgree ở lib/rules.ts.
create function public.says_agree(p_body text) returns boolean language sql immutable set search_path = '' as $$
  select x ~ '(đồng ý|dong y($|[^a-z])|(^|[^a-z])i agree)' and x !~ '(không|khong|ko|chưa|chua|chẳng|chang)\s+(đồng ý|dong y)'
  from (select lower(translate(normalize(coalesce(p_body, ''), nfc), 'ĐỒÝ', 'đồý')) x) t
$$;

create function public.rules_agreed() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role in ('moderator', 'admin') or rules_agreed_at is not null from public.profiles where id = auth.uid()), false)
$$;

create function public.require_rules() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.rules_agreed() then
    raise exception 'Bạn đọc Quy tắc cộng đồng và bình luận "Đồng ý" trước đã' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger comments_rules before insert on public.comments for each row execute function public.require_rules();
create trigger ratings_rules before insert on public.ratings for each row execute function public.require_rules();
create trigger forum_posts_rules before insert on public.forum_posts for each row execute function public.require_rules();
create trigger ingredient_reviews_rules before insert on public.ingredient_reviews for each row execute function public.require_rules();
create trigger supplier_reviews_rules before insert on public.supplier_reviews for each row execute function public.require_rules();
-- Trả lời đầu tiên của thành viên phải là lời đồng ý ở bài quy tắc
create trigger forum_replies_rules before insert on public.forum_replies for each row
  when (new.post_id <> public.rules_post_id() or not public.says_agree(new.body)) execute function public.require_rules();

create function public.sync_rules_agreement() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('opencosmetic.rules', 'on', true);
  if tg_op = 'INSERT' then
    update public.profiles set rules_agreed_at = now() where id = new.author_id and rules_agreed_at is null;
  elsif auth.uid() = old.author_id and not exists (
    select 1 from public.forum_replies r where r.post_id = old.post_id and r.author_id = old.author_id and public.says_agree(r.body)
  ) then
    update public.profiles set rules_agreed_at = null where id = old.author_id;
  end if;
  perform set_config('opencosmetic.rules', '', true);
  return null;
end $$;
create trigger forum_replies_agree after insert on public.forum_replies for each row
  when (new.post_id = public.rules_post_id() and public.says_agree(new.body)) execute function public.sync_rules_agreement();
create trigger forum_replies_unagree after delete or update of body on public.forum_replies for each row
  when (old.post_id = public.rules_post_id() and public.says_agree(old.body)) execute function public.sync_rules_agreement();

-- Lời đồng ý không báo cho tác giả bài quy tắc: mỗi thành viên mới là một thông báo thì át hết việc khác
create or replace function public.notify_new_reply() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p record;
begin
  if new.post_id = public.rules_post_id() and public.says_agree(new.body) then
    return new;
  end if;
  select author_id, title into p from public.forum_posts where id = new.post_id;
  perform public.notify(p.author_id, 'reply',
    format('%s trả lời bài “%s”', coalesce((select display_name from public.profiles where id = new.author_id), 'Thành viên'), p.title),
    left(new.body, 200), '/community/' || new.post_id || '#tra-loi');
  return new;
end $$;

revoke execute on function public.guard_profile_rules(), public.require_rules(), public.sync_rules_agreement(), public.rules_agreed(), public.notify_new_reply() from public, anon, authenticated;
