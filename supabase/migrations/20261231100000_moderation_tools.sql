-- Công cụ kiểm duyệt: đăng lại công thức đã gỡ, xoá hẳn trong kho lưu trữ, xử lý hàng loạt.
--   * moderate_recipes(ids, action, note, approve_system): đăng, gỡ, trả về, lưu trữ hoặc xoá tối đa 100 công thức một lần;
--     mỗi công thức một kết quả riêng, cái lỗi không làm hỏng cái đã xong. Mọi quy tắc xuất bản cũ vẫn áp dụng.
--   * moderate_warnings(ids, status, note): duyệt nhiều cảnh báo một lần.
--   * recipe_delete_impact(ids): dữ liệu của thành viên sẽ mất theo khi xoá, và lý do không xoá được.
--   * Gỡ xuống không còn bị chặn khi công thức chưa đạt kiểm tra hoặc tiêu chuẩn Pro.
--   * Công thức lưu trữ mà chưa từng đăng không còn mở công khai.

-- ---------------------------------------------------------------- ai xem được bản lưu trữ
create or replace function public.can_view_recipe(r public.recipes)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select ((r.status = 'published' or (r.status = 'archived' and r.published_at is not null))
          and (r.visibility in ('public', 'premium') or (r.exclusive_for is not null and r.exclusive_for = auth.uid())))
      or coalesce(r.author_id = auth.uid(), false)
      or public.is_staff()
$fn$;
alter policy recipes_read on public.recipes
  using (((status = 'published' or (status = 'archived' and published_at is not null))
          and (visibility in ('public', 'premium') or (exclusive_for is not null and exclusive_for = auth.uid())))
         or author_id = auth.uid() or public.is_staff());

-- ---------------------------------------------------------------- gỡ xuống
CREATE OR REPLACE FUNCTION public.set_recipe_status(p_id text, p_status text, p_note text DEFAULT NULL::text)
 RETURNS recipes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.recipes;
  old_status text;
  v_errors text;
  v_prev text;
  v_dup record;
  v_quota record;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  old_status := r.status;
  if not public.is_staff() then
    if r.author_id is distinct from auth.uid() or auth.uid() is null
       or p_status not in ('draft', 'pending_review')
       or old_status not in ('draft', 'pending_review') then
      raise exception 'Bạn không có quyền đổi trạng thái công thức này';
    end if;
    -- Bấm gửi hai lần: không tính thêm lượt
    if p_status = old_status then
      return r;
    end if;
  end if;

  -- Gỡ xuống luôn làm được: công thức có lỗi lại càng cần gỡ ngay
  if p_status = 'published' or (p_status = 'pending_review' and old_status <> 'published') then
    perform public.refresh_recipe_derived(p_id);
    select string_agg(v.message, ' ') into v_errors from public.validate_recipe(p_id) v where v.level = 'error';
    if v_errors is not null then
      raise exception 'Công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
    end if;
  end if;

  -- Người dùng gửi duyệt: không nhận bản trùng, và mỗi ngày có số lượt nhất định. Điều hành viên không bị chặn.
  if p_status = 'pending_review' and not public.is_staff() then
    -- Khoá theo người dùng để hai lần gửi cùng lúc không vượt giới hạn
    perform pg_advisory_xact_lock(hashtextextended('review:' || auth.uid()::text, 0));
    select * into v_dup from public.recipe_duplicates(p_id) d where d.blocks order by d.same_name desc, d.match_pct desc limit 1;
    if found then
      raise exception '%', case when v_dup.same_name
        then format('Đã có công thức tên “%s”. Đổi tên cho khác rồi gửi duyệt.', v_dup.title_vi)
        else format('Thành phần trùng với công thức “%s” đã có. Sửa thành phần hoặc tỷ lệ rồi gửi duyệt.', v_dup.title_vi) end
        using errcode = 'check_violation';
    end if;
    select * into v_quota from public.my_review_quota();
    if v_quota.used >= v_quota.max_per_day then
      raise exception 'Hôm nay bạn đã gửi duyệt %/% lần. Mai gửi tiếp nhé.', v_quota.used, v_quota.max_per_day using errcode = 'check_violation';
    end if;
  end if;

  -- Quy tắc 7: công thức có nước luôn cần một cảnh báo bảo quản mức nguy hiểm, tạo khi gửi duyệt
  if p_status = 'pending_review' and r.contains_water and not exists (
       select 1 from public.safety_warnings w
       where w.scope = 'recipe' and w.target_id = p_id and w.severity = 'danger' and w.category = 'preservation'
         and w.status <> 'rejected') then
    perform set_config('opencosmetic.system_insert', 'on', true);
    insert into public.safety_warnings (scope, target_id, severity, category, text_vi, created_by, created_by_name)
    values ('recipe', p_id, 'danger', 'preservation',
            'Sản phẩm có nước là môi trường cho vi khuẩn và nấm mốc phát triển. Bắt buộc dùng đúng chất bảo quản phổ rộng ở liều ghi trong công thức, kiểm tra pH sau khi pha, sát khuẩn dụng cụ và bao bì. Bỏ đi nếu thấy đổi màu, đổi mùi, tách lớp hoặc có đốm mốc.',
            null, 'Hệ thống OpenCosmetic');
    perform set_config('opencosmetic.system_insert', 'off', true);
  end if;

  update public.recipes
     set status = p_status,
         reviewed_by = case when p_status in ('published', 'rejected') then auth.uid() else reviewed_by end,
         reviewed_at = case when p_status in ('published', 'rejected') then now() else reviewed_at end
   where id = p_id
  returning * into r;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', p_id, old_status, p_status, auth.uid(), p_note);

  -- Xuất bản phiên bản mới: bản trước chuyển sang lưu trữ và trỏ tới bản mới
  if p_status = 'published' and r.is_new_version and r.forked_from is not null then
    update public.recipes set status = 'archived', superseded_by = r.id
     where id = r.forked_from and status = 'published'
    returning id into v_prev;
    if v_prev is not null then
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('recipe', v_prev, 'published', 'archived', auth.uid(), format('Thay bằng phiên bản %s (%s)', r.version, r.id));
    end if;
  end if;
  return r;
end $function$;

create or replace function public.recipes_premium_gate()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  missing text;
begin
  if new.visibility = 'premium' and new.status in ('pending_review', 'published')
     and (tg_op = 'INSERT' or (old.status is distinct from new.status and not (old.status = 'published' and new.status = 'pending_review'))) then
    select string_agg(c.code || ' ' || c.requirement_vi, '; ') into missing
      from public.premium_check(new.id) c where not c.ok;
    if missing is not null then
      raise exception 'Công thức Pro chưa đạt tiêu chuẩn: %', missing using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $fn$;

-- ---------------------------------------------------------------- đăng lại
-- Bản đã được thay bằng phiên bản mới đang đăng thì không đăng lại, kẻo có hai bản cùng lúc
create or replace function public.guard_recipe_superseded()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if new.status = 'published' and old.status is distinct from 'published' and new.superseded_by is not null then
    if exists (select 1 from public.recipes n where n.id = new.superseded_by and n.status = 'published') then
      raise exception 'Đã có phiên bản mới đang đăng. Gỡ phiên bản mới trước nếu muốn đăng lại bản này.' using errcode = 'check_violation';
    end if;
    new.superseded_by := null;
  end if;
  return new;
end $fn$;
drop trigger if exists recipes_guard_superseded on public.recipes;
create trigger recipes_guard_superseded before update on public.recipes
  for each row execute function public.guard_recipe_superseded();

-- Đăng lại thì không báo “vừa xuất bản” cho người theo dõi lần nữa
create or replace function public.notify_followers_on_publish()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v_name text;
begin
  if new.entity_type <> 'recipe' or new.to_status <> 'published' or new.from_status is not distinct from 'published' then
    return new;
  end if;
  if exists (select 1 from public.moderation_events e
             where e.entity_type = 'recipe' and e.entity_id = new.entity_id and e.to_status = 'published' and e.id < new.id) then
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

-- ---------------------------------------------------------------- xoá hẳn
-- Cảnh báo của công thức đã xoá không còn chặn gì nên xoá được
create or replace function public.guard_warning_delete()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and old.severity = 'danger' and old.status in ('pending_review', 'needs_changes')
     and not (old.scope = 'recipe' and not exists (select 1 from public.recipes r where r.id = old.target_id)) then
    raise exception 'Không xoá cảnh báo nguy hiểm đang chờ duyệt. Hãy từ chối (rejected) để giữ lịch sử kiểm duyệt.';
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('warning', old.id, old.status, 'deleted', auth.uid(), left(old.text_vi, 200));
  return old;
end $fn$;

create or replace function public.recipe_delete_impact(p_ids text[])
returns table (recipe_id text, makes integer, ratings integer, comments integer, photos integer, blocked text)
language sql stable security definer set search_path = '' as $fn$
  select r.id,
         (select count(*)::integer from public.recipe_makes m where m.recipe_id = r.id),
         (select count(*)::integer from public.ratings x where x.recipe_id = r.id),
         (select count(*)::integer from public.comments c where c.recipe_id = r.id),
         (select count(*)::integer from public.recipe_photos p where p.recipe_id = r.id),
         case
           when r.status <> 'archived' then 'Chuyển vào kho lưu trữ trước rồi mới xoá.'
           when r.visibility = 'exclusive' or exists (select 1 from public.custom_requests q where q.recipe_id = r.id)
             then 'Công thức gắn với đơn đặt riêng của khách nên không xoá được.'
           when exists (select 1 from public.kit_requests k join public.recipe_kits t on t.id = k.kit_id where t.recipe_id = r.id)
             then 'Công thức có đơn mua gói nguyên liệu nên không xoá được.'
         end
  from public.recipes r
  where public.is_admin() and r.id = any (p_ids)
$fn$;

create or replace function public.moderate_recipes(p_ids text[], p_action text, p_note text default null, p_approve_system boolean default false)
returns table (recipe_id text, title text, ok boolean, message text, photo_paths text[])
language plpgsql security definer set search_path = '' as $fn$
declare
  v_id text;
  r public.recipes;
  w record;
  v_note text := left(nullif(btrim(p_note), ''), 500);
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên dùng được công cụ này';
  end if;
  if p_action is null or p_action not in ('published', 'pending_review', 'rejected', 'archived', 'delete') then
    raise exception 'Thao tác không hợp lệ: %', p_action;
  end if;
  if p_action = 'delete' and not public.is_admin() then
    raise exception 'Chỉ quản trị viên được xoá công thức';
  end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 100 then
    raise exception 'Chọn từ 1 đến 100 công thức mỗi lần';
  end if;

  for v_id in select distinct x from unnest(p_ids) x order by x loop
    recipe_id := v_id; title := v_id; ok := true; message := null; photo_paths := '{}';
    -- Khối con: một công thức lỗi thì chỉ hoàn lại công thức đó
    begin
      select * into r from public.recipes where id = v_id for update;
      if not found then
        raise exception 'Không tìm thấy công thức';
      end if;
      title := r.title_vi;
      if p_action = 'delete' then
        select d.blocked into message from public.recipe_delete_impact(array[v_id]) d;
        if message is not null then
          raise exception '%', message;
        end if;
        select coalesce(array_agg(p.path), '{}') into photo_paths from public.recipe_photos p where p.recipe_id = v_id;
        delete from public.recipes where id = v_id;
        delete from public.safety_warnings where scope = 'recipe' and target_id = v_id;
        insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
        values ('recipe', v_id, r.status, 'deleted', auth.uid(), concat_ws('. ', format('“%s”', r.title_vi), v_note));
        perform public.notify(r.author_id, 'moderation', format('Công thức “%s” đã bị xoá', r.title_vi), v_note, '/my');
      elsif r.status = p_action then
        raise exception 'Công thức đã ở trạng thái này';
      else
        if p_action = 'published' and p_approve_system then
          -- Chỉ cảnh báo bảo quản do hệ thống tự viết khi gửi duyệt; cảnh báo người khác viết vẫn phải duyệt riêng
          for w in select s.id from public.safety_warnings s
                   where s.scope = 'recipe' and s.target_id = v_id and s.severity = 'danger' and s.category = 'preservation'
                     and s.created_by is null and s.created_by_name = 'Hệ thống OpenCosmetic' and s.status = 'pending_review' loop
            perform public.review_warning(w.id, 'approved', 'Duyệt cùng công thức');
          end loop;
        end if;
        perform public.set_recipe_status(v_id, p_action, v_note);
      end if;
    exception when others then
      ok := false; message := sqlerrm; photo_paths := '{}';
    end;
    return next;
  end loop;
end $fn$;

create or replace function public.moderate_warnings(p_ids text[], p_status text, p_note text default null)
returns table (warning_id text, ok boolean, message text)
language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được duyệt cảnh báo';
  end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 100 then
    raise exception 'Chọn từ 1 đến 100 cảnh báo mỗi lần';
  end if;
  for warning_id in select distinct x from unnest(p_ids) x order by x loop
    ok := true; message := null;
    begin
      perform public.review_warning(warning_id, p_status, left(nullif(btrim(p_note), ''), 500));
    exception when others then
      ok := false; message := sqlerrm;
    end;
    return next;
  end loop;
end $fn$;

-- Bảng kiểm duyệt chỉ cần tìm trùng cho bản đang chờ, không phải cho cả thư viện đã đăng
create or replace function public.recipe_duplicates_all()
returns table (recipe_id text, id text, slug text, title_vi text, status text, author_name text, same_name boolean, match_pct integer, blocks boolean)
language sql stable security definer set search_path = '' as $fn$
  select r.id, d.* from public.recipes r cross join lateral public.recipe_duplicates(r.id) d
  where public.is_staff() and r.status = 'pending_review'
$fn$;

revoke execute on function public.guard_recipe_superseded() from public, anon, authenticated;
revoke execute on function public.recipe_delete_impact(text[]), public.moderate_recipes(text[], text, text, boolean), public.moderate_warnings(text[], text, text) from public, anon;
grant execute on function public.recipe_delete_impact(text[]), public.moderate_recipes(text[], text, text, boolean), public.moderate_warnings(text[], text, text) to authenticated;
