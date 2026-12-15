-- Cho thành viên gõ tên nguyên liệu tự do (trình soạn công thức, tủ nguyên liệu).
--
-- Tên khớp thư viện (tên tiếng Việt, INCI hoặc tên tiếng Anh, không phân biệt hoa thường) thì dùng nguyên liệu có sẵn.
-- Tên không khớp tạo một nguyên liệu ở trạng thái 'draft', đánh dấu người tạo (created_by). Nguyên liệu nháp:
--   * không hiện trong danh sách công khai (các trang đều lọc status = 'approved');
--   * chỉ người tạo thấy trong trình soạn của mình;
--   * công thức dùng nó vẫn lưu nháp và gửi duyệt được, nhưng không xuất bản được cho tới khi
--     điều hành viên duyệt (xác nhận INCI) hoặc gộp vào một nguyên liệu có sẵn.

alter table public.ingredients add column if not exists created_by uuid references public.profiles (id) on delete set null;
create index if not exists ingredients_created_by_idx on public.ingredients (created_by) where created_by is not null;
comment on column public.ingredients.created_by is 'Thành viên đã gõ tên này (nguyên liệu tự nhập). Null với nguyên liệu do ban biên tập thêm.';

-- ---------------------------------------------------------------------------
-- Đổi danh sách tên thành mã nguyên liệu, tạo nguyên liệu nháp cho tên chưa có
-- ---------------------------------------------------------------------------
create or replace function public.resolve_ingredient_names(p_names text[])
returns table (name text, ingredient_id text, created boolean)
language plpgsql security definer set search_path = '' as $$
declare
  n text;
  k text;
  v_id text;
  v_status text;
  v_drafts integer;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để thêm nguyên liệu';
  end if;
  if cardinality(coalesce(p_names, '{}')) > 60 then
    raise exception 'Mỗi lần thêm tối đa 60 tên nguyên liệu';
  end if;
  foreach n in array coalesce(p_names, '{}') loop
    n := regexp_replace(btrim(coalesce(n, '')), '\s+', ' ', 'g');
    continue when n = '';
    if char_length(n) < 2 or char_length(n) > 120 then
      raise exception 'Tên nguyên liệu “%” phải dài từ 2 đến 120 ký tự', left(n, 40);
    end if;
    k := lower(n);
    v_id := null;
    created := false;
    select i.id into v_id
      from public.ingredients i
     where (i.status in ('approved', 'pending_review') or (i.status = 'draft' and i.created_by = auth.uid()))
       and (lower(i.name_vi) = k or lower(i.inci_name) = k or lower(coalesce(i.name_en, '')) = k
            or lower(i.name_vi || ' (' || i.inci_name || ')') = k)
     order by (i.status = 'approved') desc, (i.created_by is null) desc, i.id
     limit 1;
    if v_id is null then
      v_id := 'ing_u_' || substr(md5(auth.uid()::text || ':' || k), 1, 12);
      select i.status into v_status from public.ingredients i where i.id = v_id;
      if v_status = 'rejected' then
        raise exception 'Nguyên liệu “%” đã bị điều hành viên từ chối. Hãy chọn một nguyên liệu trong thư viện.', n;
      end if;
      if v_status is null then
        select count(*) into v_drafts from public.ingredients i where i.created_by = auth.uid() and i.status = 'draft';
        if v_drafts >= 200 then
          raise exception 'Bạn đã có 200 nguyên liệu tự nhập đang chờ duyệt. Hãy dùng nguyên liệu trong thư viện hoặc chờ điều hành viên duyệt bớt.';
        end if;
        insert into public.ingredients (id, name_vi, inci_name, status, created_by, notes)
        values (v_id, n, n, 'draft', auth.uid(),
                'Thành viên tự nhập tên, chưa được kiểm duyệt. Tên INCI chưa được xác nhận, chưa có dữ liệu công dụng và liều dùng.');
        created := true;
      end if;
    end if;
    name := n;
    ingredient_id := v_id;
    return next;
  end loop;
end $$;
revoke execute on function public.resolve_ingredient_names(text[]) from public, anon;
grant execute on function public.resolve_ingredient_names(text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Điều hành viên: duyệt, gộp hoặc từ chối nguyên liệu tự nhập
-- ---------------------------------------------------------------------------
create or replace function public.review_custom_ingredient(
  p_id text, p_action text, p_inci text default null, p_name_vi text default null,
  p_merge_into text default null, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  g public.ingredients;
  v_inci text := nullif(regexp_replace(btrim(coalesce(p_inci, '')), '\s+', ' ', 'g'), '');
  v_name text := nullif(regexp_replace(btrim(coalesce(p_name_vi, '')), '\s+', ' ', 'g'), '');
  v_dup text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt nguyên liệu tự nhập';
  end if;
  select * into g from public.ingredients where id = p_id for update;
  if not found or g.created_by is null or g.status <> 'draft' then
    raise exception 'Không tìm thấy nguyên liệu tự nhập đang chờ duyệt %', p_id;
  end if;

  if p_action = 'approve' then
    if v_inci is null or char_length(v_inci) < 2 then
      raise exception 'Cần ghi tên INCI đã kiểm tra';
    end if;
    select i.id into v_dup from public.ingredients i
     where i.id <> g.id and i.status = 'approved' and lower(i.inci_name) = lower(v_inci) limit 1;
    if v_dup is not null then
      raise exception 'INCI “%” đã có trong thư viện (%). Hãy gộp vào nguyên liệu đó.', v_inci, v_dup;
    end if;
    update public.ingredients
       set inci_name = v_inci, name_vi = coalesce(v_name, name_vi), status = 'approved',
           notes = nullif(btrim(coalesce(p_note, '')), '')
     where id = g.id;
  elsif p_action = 'merge' then
    if not exists (select 1 from public.ingredients where id = p_merge_into and status = 'approved') then
      raise exception 'Nguyên liệu gộp vào phải có trong thư viện (đã duyệt)';
    end if;
    update public.recipe_items set ingredient_id = p_merge_into where ingredient_id = g.id;
    delete from public.my_pantry p
     where p.ingredient_id = g.id
       and exists (select 1 from public.my_pantry q where q.user_id = p.user_id and q.ingredient_id = p_merge_into);
    update public.my_pantry set ingredient_id = p_merge_into where ingredient_id = g.id;
    delete from public.ingredients where id = g.id;
  elsif p_action = 'reject' then
    if coalesce(btrim(p_note), '') = '' then
      raise exception 'Cần ghi lý do từ chối để người nhập biết';
    end if;
    update public.ingredients set status = 'rejected', notes = btrim(p_note) where id = g.id;
  else
    raise exception 'Thao tác không hợp lệ';
  end if;

  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('ingredient', g.id, 'draft', case p_action when 'approve' then 'approved' when 'merge' then 'merged' else 'rejected' end,
          auth.uid(), nullif(concat_ws(' ', case when p_action = 'merge' then 'Gộp vào ' || p_merge_into end, nullif(btrim(coalesce(p_note, '')), '')), ''));
  return case when p_action = 'merge' then p_merge_into else g.id end;
end $$;
revoke execute on function public.review_custom_ingredient(text, text, text, text, text, text) from public, anon;
grant execute on function public.review_custom_ingredient(text, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Kiểm tra công thức: nhắc nguyên liệu tự nhập (mức notice, vẫn gửi duyệt được)
-- ---------------------------------------------------------------------------
create or replace function public.recipe_custom_ingredients(p_recipe_id text)
returns text language sql stable security definer set search_path = '' as $$
  select string_agg(distinct i.name_vi, ', ')
    from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
   where ri.recipe_id = p_recipe_id and i.status in ('draft', 'rejected')
$$;
revoke execute on function public.recipe_custom_ingredients(text) from public;
grant execute on function public.recipe_custom_ingredients(text) to anon, authenticated;

create or replace function public.validate_recipe(p_recipe_id text)
returns table (level text, code text, message text)
language plpgsql stable security definer set search_path = '' as $$
declare v text;
begin
  return query select v.level, v.code, v.message from public.validate_recipe_core(p_recipe_id) v;
  return query select 'error'::text, h.code, h.message from public.recipe_hazard_errors(p_recipe_id) h;
  v := public.recipe_custom_ingredients(p_recipe_id);
  if v is not null then
    return query select 'notice'::text, 'custom_ingredient'::text,
      format('Nguyên liệu tự nhập chưa có trong thư viện: %s. Điều hành viên sẽ xác nhận tên INCI (hoặc gộp vào nguyên liệu có sẵn) trước khi xuất bản; các kiểm tra liều dùng và pháp lý chưa tính được những nguyên liệu này.', v);
  end if;
end $$;
revoke execute on function public.validate_recipe(text) from public;
grant execute on function public.validate_recipe(text) to anon, authenticated;

-- Không xuất bản công thức còn nguyên liệu tự nhập chưa duyệt
create or replace function public.guard_recipe_custom_ingredients()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    v := public.recipe_custom_ingredients(new.id);
    if v is not null then
      raise exception 'Không thể xuất bản: còn nguyên liệu tự nhập chưa duyệt (%). Duyệt hoặc gộp các nguyên liệu này trước.', v
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists recipes_guard_custom_ingredients on public.recipes;
create trigger recipes_guard_custom_ingredients before insert or update of status on public.recipes
  for each row execute function public.guard_recipe_custom_ingredients();
