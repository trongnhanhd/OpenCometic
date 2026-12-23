-- Kiểm duyệt công thức: phát hiện bản trùng và giới hạn số lần gửi duyệt mỗi ngày.
--   * recipe_duplicates(id): công thức khác cùng tên (không phân biệt hoa thường, dấu, ký tự) hoặc giống thành phần từ 80%.
--     Người soạn chỉ thấy bản đã xuất bản và bản của chính mình; điều hành viên thấy cả bản đang chờ duyệt.
--   * recipe_duplicates_all(): như trên cho mọi công thức chờ duyệt và đã xuất bản, cho trang kiểm duyệt.
--   * my_review_quota(): tài khoản thường 1 lần, Pro 3 lần mỗi ngày (giờ Việt Nam); điều hành viên không giới hạn.
--   * set_recipe_status: chặn gửi duyệt khi trùng tên hoặc giống thành phần từ 98%, hoặc hết lượt trong ngày.

-- Tên để so sánh: bỏ dấu, chữ thường, chỉ giữ chữ và số
create or replace function public.recipe_name_key(p text)
returns text language sql immutable parallel safe set search_path = '' as $fn$
  select btrim(regexp_replace(public.vn_fold(normalize(coalesce(p, ''), NFC)), '[^a-z0-9]+', ' ', 'g'))
$fn$;

create or replace function public.recipe_duplicates(p_recipe_id text)
returns table (id text, slug text, title_vi text, status text, author_name text, same_name boolean, match_pct integer, blocks boolean)
language sql stable security definer set search_path = '' as $fn$
  with me as (
    select r.* from public.recipes r
    where r.id = p_recipe_id and (public.is_staff() or r.author_id = auth.uid())
  ), others as (
    select r.*, public.is_staff() or r.visibility = 'public' or r.author_id = auth.uid() or public.is_premium() as open_formula
    from public.recipes r, me
    where r.id <> me.id
      and (r.status = 'published' or r.status = 'pending_review')
      and (public.is_staff() or r.author_id = auth.uid() or (r.status = 'published' and r.visibility in ('public', 'premium')))
      -- Phiên bản mới thay cho bản cũ thì không phải trùng, xem từ phía nào cũng vậy
      and not (me.is_new_version and me.forked_from = r.id)
      and not (r.is_new_version and r.forked_from = me.id)
  ), amounts as (
    -- Nước chiếm phần lớn nhiều công thức nên không tính, kẻo gel nào cũng giống nhau
    select i.recipe_id, i.ingredient_id, sum(i.percentage) as pct
    from public.recipe_items i
    where i.ingredient_id <> 'ing_aqua' and (i.recipe_id = p_recipe_id or i.recipe_id in (select o.id from others o where o.open_formula))
    group by 1, 2
  ), totals as (
    select recipe_id, sum(pct) as total from amounts group by 1
  ), shared as (
    select b.recipe_id, sum(least(a.pct, b.pct)) as same
    from amounts a join amounts b on b.ingredient_id = a.ingredient_id and b.recipe_id <> p_recipe_id
    where a.recipe_id = p_recipe_id
    group by 1
  ), scored as (
    select o.id, o.slug, o.title_vi, o.status, o.author_name, o.author_id,
           public.recipe_name_key(o.title_vi) = public.recipe_name_key(me.title_vi) as same_name, me.is_new_version,
           coalesce(floor(100 * s.same / nullif(tm.total + t.total - s.same, 0)), 0)::integer as match_pct
    from others o cross join me
    left join shared s on s.recipe_id = o.id
    left join totals t on t.recipe_id = o.id
    left join totals tm on tm.recipe_id = me.id
  )
  select s.id, s.slug, s.title_vi, s.status, s.author_name, s.same_name, s.match_pct,
         -- Phiên bản mới giữ tên và phần lớn thành phần của mình là bình thường: chỉ báo cho người duyệt, không chặn
         (not s.is_new_version and (s.same_name or s.match_pct >= 98)) as blocks
  from scored s
  where s.same_name or s.match_pct >= 80
  order by s.same_name desc, s.match_pct desc, s.title_vi
  limit 20
$fn$;

create or replace function public.recipe_duplicates_all()
returns table (recipe_id text, id text, slug text, title_vi text, status text, author_name text, same_name boolean, match_pct integer, blocks boolean)
language sql stable security definer set search_path = '' as $fn$
  select r.id, d.* from public.recipes r cross join lateral public.recipe_duplicates(r.id) d
  where public.is_staff() and r.status in ('pending_review', 'published')
$fn$;

create or replace function public.my_review_quota()
returns table (used integer, max_per_day integer)
language sql stable security definer set search_path = '' as $fn$
  select (select count(*)::integer from public.moderation_events e
          where e.entity_type = 'recipe' and e.to_status = 'pending_review' and e.actor_id = auth.uid()
            and e.created_at >= (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')),
         case when public.is_staff() then null when public.is_premium() then 3 else 1 end
$fn$;
create index if not exists moderation_events_submit_idx on public.moderation_events (actor_id, created_at) where to_status = 'pending_review';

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

  if p_status in ('pending_review', 'published') then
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

revoke execute on function public.recipe_duplicates(text), public.recipe_duplicates_all(), public.my_review_quota() from public, anon;
grant execute on function public.recipe_duplicates(text), public.recipe_duplicates_all(), public.my_review_quota() to authenticated;
