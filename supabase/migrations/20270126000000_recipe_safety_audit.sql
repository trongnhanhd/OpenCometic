-- Kiểm duyệt công thức hai lớp: máy quét khi gửi duyệt, người duyệt quyết định.
--   * Trạng thái giữ như cũ: draft, pending_review, published (đã duyệt), rejected, archived. Đổi trạng thái chỉ qua set_recipe_status()
--     và moderate_recipes(); bảng recipes không cấp quyền UPDATE qua API nên không ai sửa thẳng được status, kể cả quản trị viên.
--   * recipes.reviewer_notes: ghi chú gần nhất của người duyệt, xoá khi đăng hoặc lưu trữ vì bản đã đăng ai cũng đọc được.
--   * recipes.safety_audit_log: kết quả quét gần nhất. Không ghi tỷ lệ của từng chất, vì công thức Pro khoá phần tỷ lệ.
--     Gửi duyệt thì CSDL quét ngay; python/auto_audit_recipe.py quét lại theo lịch, thêm phần phối hợp chất.
--   * recipe_reviews_history: mỗi lần đổi trạng thái một dòng, kèm kết quả quét và các cảnh báo lúc đó. Chỉ thêm, không sửa, không xoá.

alter table public.recipes
  add column reviewer_notes text check (char_length(reviewer_notes) <= 2000),
  add column safety_audit_log jsonb check (jsonb_typeof(safety_audit_log) = 'object');
comment on column public.recipes.reviewer_notes is 'Lý do trả về hoặc yêu cầu chỉnh sửa của lần duyệt gần nhất. Trống khi đã đăng';
comment on column public.recipes.safety_audit_log is 'Kết quả quét an toàn gần nhất: level (green, yellow, red), compliant_regions, regions, checks, findings. Không chứa tỷ lệ từng chất';

create table public.recipe_reviews_history (
  id               bigint generated always as identity primary key,
  recipe_id        text not null references public.recipes(id) on delete cascade,
  recipe_version   integer not null,
  from_status      text,
  to_status        text not null,
  actor_id         uuid references public.profiles(id) on delete set null,
  actor_role       text not null check (actor_role in ('author', 'moderator', 'admin', 'system')),
  notes            text,
  safety_audit_log jsonb,   -- bản chụp kết quả quét lúc đó; trống với các lần duyệt trước khi có tính năng này
  warnings_checked jsonb not null default '[]',   -- [{id, severity, category, status}]
  legal_check      jsonb,   -- {state, regions, confirmed_by, confirmed_at}
  created_at       timestamptz not null default now()
);
comment on table public.recipe_reviews_history is 'Lịch sử kiểm duyệt công thức. Ghi tự động từ moderation_events, không ai sửa được qua API';
create index recipe_reviews_history_recipe_idx on public.recipe_reviews_history (recipe_id, id desc);
create index recipe_reviews_history_actor_idx on public.recipe_reviews_history (actor_id);
alter table public.recipe_reviews_history enable row level security;
revoke all on public.recipe_reviews_history from anon, authenticated;
grant select on public.recipe_reviews_history to authenticated;
create policy recipe_reviews_history_read on public.recipe_reviews_history for select to authenticated
  using ((select public.is_staff()) or exists (select 1 from public.recipes r where r.id = recipe_id and r.author_id = (select auth.uid())));

-- ---------------------------------------------------------------- Lớp 1: kiểm tra cơ bản

-- Tác giả gọi trước khi bấm gửi để biết còn thiếu gì; set_recipe_status() gọi lại nên không bỏ qua được.
-- Tổng tỷ lệ phải bằng 100% (sai số làm tròn 0,001), có nước thì phải có chất bảo quản phổ rộng đủ liều.
create function public.validate_recipe_submission(p_recipe_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_issues jsonb;
begin
  -- Công thức không tồn tại hoặc người gọi không được xem thì validate_recipe báo lỗi
  select coalesce(jsonb_agg(jsonb_build_object('level', v.level, 'code', v.code, 'message', v.message)), '[]')
    into v_issues from public.validate_recipe(p_recipe_id) v;
  return (
    select jsonb_build_object(
      'recipe_id', r.id,
      'ok', not v_issues @> '[{"level": "error"}]',
      'total_pct', coalesce(trim_scale(s.total), 0),
      'has_water', r.contains_water,
      'preservatives', to_jsonb(s.preservatives),
      'allergens', to_jsonb(public.recipe_allergens(r.id)),
      'errors', coalesce((select jsonb_agg(e - 'level') from jsonb_array_elements(v_issues) e where e ->> 'level' = 'error'), '[]'),
      'notices', coalesce((select jsonb_agg(e - 'level') from jsonb_array_elements(v_issues) e where e ->> 'level' <> 'error'), '[]'))
    from public.recipes r
    cross join lateral (
      select sum(ri.percentage) as total,
             coalesce(array_agg(distinct i.inci_name) filter (where 'preservative' = any(i.functions)), '{}') as preservatives
        from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id where ri.recipe_id = r.id) s
    where r.id = p_recipe_id);
end $fn$;

create function public.recipe_allergens(p_recipe_id text) returns text[]
language sql stable security definer set search_path = '' as $fn$
  select coalesce(array_agg(distinct a order by a), '{}')
    from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id, unnest(i.allergens) a
   where ri.recipe_id = p_recipe_id
$fn$;

-- ---------------------------------------------------------------- Lớp 1: đối chiếu pháp lý

-- Cùng kết luận với python/opencosmetic/audit.py (tests/test_audit.py so từng công thức). Luôn xét VN, ASEAN, EU và khu vực tác giả chọn.
-- compliant_regions: khu vực máy tự kết luận là đạt; còn điểm phải đối chiếu bằng tay thì không tính.
create function public.recipe_safety_audit(p_recipe_id text)
returns jsonb language sql stable security definer set search_path = '' as $fn$
  with r as (
    select x.* from public.recipes x where x.id = p_recipe_id
  ), g as (
    select l.* from public.legal_regions l, r where l.code in ('VN', 'ASEAN', 'EU') or l.code = any(r.target_regions)
  ), it as (
    select i.id, i.name_vi, i.inci_name, i.functions, i.status, i.typical_use_max, sum(ri.percentage) as pct
      from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id where ri.recipe_id = p_recipe_id group by i.id
  ), legal as (
    select w.* from public.legal_rows(array[p_recipe_id]) w join g on g.code = w.region_code
     where w.status in ('exceeds', 'condition', 'not_listed', 'unverified')
  ), f as (
    select case w.status when 'exceeds' then 'red' else 'yellow' end as level,
           case w.status when 'exceeds' then 'over_limit' when 'condition' then 'inhalation' else w.status end as code,
           w.ingredient_id, w.ingredient_name as name, array_agg(w.region_code order by w.region_position) as regions,
           w.max_pct as limit_pct, w.basis, w.ref, w.message_vi as message
      from legal w group by w.status, w.ingredient_id, w.ingredient_name, w.max_pct, w.basis, w.ref, w.message_vi
    union all
    select 'red', 'banned', it.id, it.name_vi, '{}', null, null, null, 'Bị cấm trong mỹ phẩm hoặc không được tự pha.' from it where it.typical_use_max = 0
    union all
    select 'yellow', 'custom_ingredient', it.id, it.name_vi, '{}', null, null, null, 'Nguyên liệu tự nhập, chưa đối chiếu được quy định nào.'
      from it where it.status in ('draft', 'rejected')
    union all
    select 'yellow', 'region_unverified', null, g.name_vi, array[g.code], null, null, null, 'Hệ thống chưa có đủ dữ liệu để tự kết luận cho khu vực này.'
      from g where g.limits_status <> 'verified'
    union all
    select 'red', 'total', null, null, '{}', null, null, null, 'Tổng tỷ lệ chưa bằng 100%.' where (select abs(coalesce(sum(it.pct), 0) - 100) > 0.001 from it)
    union all
    select 'red', 'no_preservative', null, null, '{}', null, null, null, 'Công thức có nước nhưng không có chất bảo quản.'
      from r where r.contains_water and not exists (select 1 from it where 'preservative' = any(it.functions))
  ), per as (
    select g.code, g.position,
           case when exists (select 1 from f where f.level = 'red' and (g.code = any(f.regions) or f.regions = '{}')) then 'fail'
                when exists (select 1 from f where g.code = any(f.regions) or f.code = 'custom_ingredient') then 'review'
                else 'pass' end as state
      from g
  )
  select jsonb_build_object(
    'engine', 'sql', 'scanned_at', now(),
    'fingerprint', (select s.fingerprint from public.recipe_legal_states(array[r.id]) s),
    'level', case when exists (select 1 from f where f.level = 'red') then 'red' when exists (select 1 from f) then 'yellow' else 'green' end,
    'compliant_regions', (select coalesce(jsonb_agg(per.code order by per.position) filter (where per.state = 'pass'), '[]') from per),
    'regions', (select jsonb_agg(jsonb_build_object('code', per.code, 'state', per.state) order by per.position) from per),
    'checks', jsonb_build_object(
      'total_pct', (select coalesce(trim_scale(sum(it.pct)), 0) from it), 'has_water', r.contains_water,
      'preservatives', (select coalesce(jsonb_agg(it.inci_name order by it.inci_name collate "C") filter (where 'preservative' = any(it.functions)), '[]') from it),
      'allergens', to_jsonb(public.recipe_allergens(r.id))),
    'findings', (select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(f)) order by f.level, f.code, f.name collate "C", f.limit_pct), '[]') from f))
  from r
$fn$;

-- Ghi kết quả quét. p_force = false: chỉ quét khi chưa có hoặc công thức đã đổi, để giữ bản quét kỹ hơn của Python.
create function public.refresh_recipe_audit(p_recipe_id text, p_force boolean default true)
returns void language sql security definer set search_path = '' as $fn$
  update public.recipes r set safety_audit_log = public.recipe_safety_audit(r.id)
   where r.id = p_recipe_id
     and (p_force or r.safety_audit_log is null
          or r.safety_audit_log ->> 'fingerprint' is distinct from (select s.fingerprint from public.recipe_legal_states(array[r.id]) s))
$fn$;

-- ---------------------------------------------------------------- Cổng cho python/auto_audit_recipe.py (chỉ khoá secret hoặc kết nối Postgres)

-- p_scope: new = công thức chờ duyệt mà Python chưa quét; all = mọi công thức chờ duyệt và đang đăng
create function public.recipes_for_audit(p_scope text default 'new', p_ids text[] default null)
returns jsonb language sql stable security definer set search_path = '' as $fn$
  with x as materialized (
    select r.* from public.recipes r
     where case when p_ids is not null then r.id = any(p_ids)
                when p_scope = 'all' then r.status in ('pending_review', 'published')
                else r.status = 'pending_review' and r.safety_audit_log ->> 'engine' is distinct from 'python' end
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id, 'title', x.title_vi, 'status', x.status, 'product_type', x.product_type, 'category', x.category,
           'has_water', x.contains_water, 'ph', coalesce(x.ph_min, x.ph_max), 'target_regions', x.target_regions, 'fingerprint', s.fingerprint,
           'allergens', public.recipe_allergens(x.id),
           'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name_vi', i.name_vi, 'inci_name', i.inci_name, 'functions', i.functions,
                              'status', i.status, 'use_max', i.typical_use_max, 'pct', q.pct) order by i.id), '[]')
                       from (select ri.ingredient_id, sum(ri.percentage) as pct from public.recipe_items ri where ri.recipe_id = x.id group by 1) q
                       join public.ingredients i on i.id = q.ingredient_id)) order by x.id), '[]')
    from x join public.recipe_legal_states(array(select x2.id from x x2)) s on s.recipe_id = x.id
$fn$;

-- Trả về false khi công thức đã đổi từ lúc đọc: kết quả cũ không được ghi đè. Bản đang đăng chuyển sang đỏ thì báo ban điều hành.
create function public.save_recipe_audit(p_recipe_id text, p_fingerprint text, p_log jsonb)
returns boolean language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  if jsonb_typeof(p_log) is distinct from 'object' or coalesce(p_log ->> 'level', '') not in ('green', 'yellow', 'red')
     or jsonb_typeof(p_log -> 'findings') is distinct from 'array' or jsonb_typeof(p_log -> 'compliant_regions') is distinct from 'array'
     or pg_column_size(p_log) > 65536 then
    raise exception 'Kết quả quét không đúng dạng';
  end if;
  select * into r from public.recipes where id = p_recipe_id for update;
  if not found or p_fingerprint is distinct from (select s.fingerprint from public.recipe_legal_states(array[p_recipe_id]) s) then
    return false;
  end if;
  update public.recipes set safety_audit_log = p_log || jsonb_build_object('engine', 'python', 'scanned_at', now(), 'fingerprint', p_fingerprint)
   where id = p_recipe_id;
  if r.status = 'published' and p_log ->> 'level' = 'red' and coalesce(r.safety_audit_log ->> 'level', '') <> 'red' then
    perform public.notify(p.id, 'moderation', format('Quét an toàn: “%s” đang đăng có cảnh báo đỏ', r.title_vi),
                          p_log #>> '{findings,0,message}', '/admin/recipes?nhom=dang-dang&loc=quet-do')
       from public.profiles p where p.role in ('admin', 'moderator');
  end if;
  return true;
end $fn$;

-- ---------------------------------------------------------------- Lớp 2: lịch sử người duyệt

-- Mọi lần đổi trạng thái đều đã ghi vào moderation_events (gửi, duyệt, trả về, gỡ, thay phiên bản), nên bám vào đó thì không sót đường nào
create function public.record_recipe_review() returns trigger
language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v_role text;
begin
  select * into r from public.recipes where id = new.entity_id;
  if not found then return null; end if;   -- đã xoá hẳn: moderation_events vẫn giữ
  select case when new.actor_id is null then 'system' when p.role in ('admin', 'moderator') then p.role else 'author' end
    into v_role from (select 1) one left join public.profiles p on p.id = new.actor_id;
  insert into public.recipe_reviews_history (recipe_id, recipe_version, from_status, to_status, actor_id, actor_role, notes, safety_audit_log, warnings_checked, legal_check, created_at)
  select r.id, r.version, new.from_status, new.to_status, new.actor_id, v_role, new.note, r.safety_audit_log,
         coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'severity', w.severity, 'category', w.category, 'status', w.status) order by w.id)
                     from public.safety_warnings w where w.scope = 'recipe' and w.target_id = r.id), '[]'),
         (select jsonb_build_object('state', c.state, 'regions', c.regions, 'confirmed_by', c.confirmed_by, 'confirmed_at', c.confirmed_at)
            from public.recipe_legal_checks c where c.recipe_id = r.id), new.created_at;

  if new.to_status in ('published', 'archived') then
    update public.recipes set reviewer_notes = null where id = r.id and reviewer_notes is not null;
  elsif v_role in ('admin', 'moderator') and new.to_status in ('rejected', 'pending_review') then
    update public.recipes set reviewer_notes = left(new.note, 2000) where id = r.id and reviewer_notes is distinct from left(new.note, 2000);
  end if;
  return null;
end $fn$;
create trigger moderation_events_recipe_history after insert on public.moderation_events
  for each row when (new.entity_type = 'recipe' and new.to_status <> 'deleted') execute function public.record_recipe_review();

CREATE OR REPLACE FUNCTION public.guard_recipe()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  blockers text[];
  v_errors text;
  v_legal text;
begin
  -- Quét lại quy định không phải là sửa công thức
  if tg_op = 'UPDATE' and new.safety_audit_log is not distinct from old.safety_audit_log then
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
      v_legal := public.recipe_legal_blocker(new.id);
      if v_legal is not null then
        raise exception 'Không thể xuất bản: %', v_legal using errcode = 'check_violation';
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
  v_check jsonb;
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
    v_check := public.validate_recipe_submission(p_id);
    if not (v_check ->> 'ok')::boolean then
      select string_agg(e ->> 'message', ' ') into v_errors from jsonb_array_elements(v_check -> 'errors') e;
      raise exception 'Công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
    end if;
    perform public.record_legal_check(p_id);
    perform public.refresh_recipe_audit(p_id, p_status = 'pending_review');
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

revoke execute on function public.validate_recipe_submission(text), public.recipe_allergens(text), public.recipe_safety_audit(text),
  public.refresh_recipe_audit(text, boolean), public.recipes_for_audit(text, text[]), public.save_recipe_audit(text, text, jsonb),
  public.record_recipe_review() from public, anon, authenticated;
grant execute on function public.validate_recipe_submission(text) to authenticated;
-- recipes_for_audit, save_recipe_audit: khoá secret (service_role) vẫn gọi được nhờ quyền mặc định của Supabase

-- ---------------------------------------------------------------- Dữ liệu đã có

insert into public.recipe_reviews_history (recipe_id, recipe_version, from_status, to_status, actor_id, actor_role, notes, created_at)
select r.id, r.version, e.from_status, e.to_status, e.actor_id,
       case when e.actor_id is null then 'system' when p.role in ('admin', 'moderator') then p.role else 'author' end, e.note, e.created_at
  from public.moderation_events e join public.recipes r on r.id = e.entity_id left join public.profiles p on p.id = e.actor_id
 where e.entity_type = 'recipe' and e.to_status <> 'deleted' order by e.id;
update public.recipes r set reviewer_notes = left(h.notes, 2000)
  from (select distinct on (recipe_id) recipe_id, notes from public.recipe_reviews_history where to_status = 'rejected' order by recipe_id, id desc) h
 where h.recipe_id = r.id and r.status = 'rejected' and h.notes is not null;
select public.refresh_recipe_audit(r.id) from public.recipes r where r.status in ('pending_review', 'published', 'rejected');
