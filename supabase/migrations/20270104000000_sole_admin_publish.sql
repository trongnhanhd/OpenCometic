-- Khi trang chỉ có một quản trị viên, người đó được tự đăng công thức của mình. Có từ hai quản trị viên thì phải nhờ người khác như cũ.
--   * is_sole_admin(): người đang đăng nhập có phải quản trị viên duy nhất không; đếm lại mỗi lần gọi
--   * guard_recipe: bỏ chặn tự xuất bản cho quản trị viên duy nhất; các kiểm tra còn lại giữ nguyên
--   * guard_warning: quản trị viên duy nhất chấp nhận được cảnh báo của công thức mình, không từ chối được.
--     Cảnh báo tự viết cho nguyên liệu hay cho công thức người khác vẫn phải do người khác duyệt.
-- Điều hành viên không tính là quản trị viên và vẫn không tự duyệt được.

create or replace function public.is_sole_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() and (select count(*) from public.profiles where role = 'admin') = 1
$$;
revoke execute on function public.is_sole_admin() from public, anon;
grant execute on function public.is_sole_admin() to authenticated;

CREATE OR REPLACE FUNCTION public.guard_recipe()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  blockers text[];
  v_errors text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if tg_op = 'INSERT' and auth.uid() is not null and new.status <> 'draft' then
    raise exception 'Công thức mới phải bắt đầu ở trạng thái nháp';
  end if;

  if auth.uid() is not null and not public.is_staff()
     and new.status not in ('draft', 'pending_review')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được đổi công thức sang trạng thái %', new.status;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if auth.uid() is not null and new.author_id = auth.uid() and not public.is_sole_admin() then
      raise exception 'Không được tự xuất bản công thức của chính mình: cần một điều hành viên khác duyệt'
        using errcode = 'check_violation';
    end if;

    blockers := public.recipe_publish_blockers(new.id);
    if cardinality(blockers) > 0 then
      raise exception 'Không thể xuất bản: còn cảnh báo nguy hiểm chưa được duyệt (%)', array_to_string(blockers, ', ')
        using errcode = 'check_violation';
    end if;

    if tg_op = 'UPDATE' then
      select string_agg(v.message, ' ') into v_errors from public.validate_recipe(new.id) v where v.level = 'error';
      if v_errors is not null then
        raise exception 'Không thể xuất bản: công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
      end if;
      if new.contains_water and not exists (
           select 1 from public.safety_warnings w
           where w.scope = 'recipe' and w.target_id = new.id and w.severity = 'danger'
             and w.category = 'preservation' and w.status = 'approved') then
        raise exception 'Không thể xuất bản: công thức có nước cần một cảnh báo bảo quản mức nguy hiểm đã được duyệt'
          using errcode = 'check_violation';
      end if;
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.guard_warning()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_system boolean := coalesce(current_setting('opencosmetic.system_insert', true), '') = 'on';
  v_own boolean;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not v_system and not public.is_staff() then
      if new.scope <> 'recipe' then
        raise exception 'Thành viên chỉ đề xuất cảnh báo cho một công thức cụ thể; cảnh báo cho nguyên liệu do điều hành viên tạo';
      end if;
      if (select count(*) from public.safety_warnings
          where created_by = auth.uid() and created_at > now() - interval '24 hours') >= 5 then
        raise exception 'Bạn đã gửi 5 đề xuất cảnh báo trong 24 giờ qua. Hãy chờ điều hành viên xem xét trước khi gửi thêm.';
      end if;
    end if;
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
    if auth.uid() is not null and not v_system then
      new.created_by := auth.uid();
    end if;
    return new;
  end if;

  if new.created_by is distinct from old.created_by and auth.uid() is not null then
    raise exception 'Không được đổi người tạo cảnh báo';
  end if;

  if (new.text_vi, new.severity, new.scope, new.target_id, new.category)
     is distinct from (old.text_vi, old.severity, old.scope, old.target_id, old.category)
     and new.status is not distinct from old.status then
    new.status := 'pending_review';
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;

  if new.status is distinct from old.status and new.status <> 'pending_review' then
    if auth.uid() is not null and not public.is_staff() then
      raise exception 'Chỉ điều hành viên hoặc quản trị viên được duyệt cảnh báo';
    end if;
    -- Quản trị viên duy nhất tự đăng công thức của mình: được chấp nhận cảnh báo của công thức đó (cảnh báo vẫn hiện cho người xem),
    -- nhưng không được từ chối hay trả về để gạt cảnh báo đi
    v_own := auth.uid() is not null and new.scope = 'recipe' and exists (
      select 1 from public.recipes r where r.id = new.target_id and r.author_id = auth.uid());
    if v_own and new.status = 'approved' and public.is_sole_admin() then
      new.reviewed_by := auth.uid();
      new.reviewed_at := now();
      return new;
    end if;
    if auth.uid() is not null and old.created_by = auth.uid() then
      raise exception 'Người tạo không được tự duyệt cảnh báo của mình';
    end if;
    if v_own then
      raise exception 'Tác giả công thức không được tự duyệt cảnh báo của công thức mình';
    end if;
    new.reviewed_by := coalesce(auth.uid(), new.reviewed_by);
    new.reviewed_at := now();
  end if;
  return new;
end $function$;
