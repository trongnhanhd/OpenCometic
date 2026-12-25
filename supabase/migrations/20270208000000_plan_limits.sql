-- Khung ba gói (lib/plans.ts): Pro bán thử, Business bán không giới hạn.
--   * Bộ kit đang bán cùng lúc: Pro 3, Business không giới hạn.
--   * Hồ sơ PIF: Pro 3, Business 50 (trước đây mọi tài khoản Pro 50).
-- Bộ kit và hồ sơ đã có thì giữ nguyên; giới hạn chỉ xét khi thêm mới hoặc mở bán lại. Ban quản trị như Business.

create or replace function public.kit_limit() returns integer
language sql stable set search_path = '' as $$
  select case when public.is_business() then null when public.is_premium() then 3 else 0 end
$$;
comment on function public.kit_limit() is 'Số bộ kit được bán cùng lúc của người đang đăng nhập; null là không giới hạn';

create or replace function public.pif_limit() returns integer
language sql stable set search_path = '' as $$
  select case when public.is_business() then 50 when public.is_premium() then 3 else 0 end
$$;
comment on function public.pif_limit() is 'Số hồ sơ PIF được lập của người đang đăng nhập';

revoke all on function public.kit_limit(), public.pif_limit() from public, anon;
grant execute on function public.kit_limit(), public.pif_limit() to authenticated;

CREATE OR REPLACE FUNCTION public.recipe_kits_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  rc public.recipes;
  v_limit int;
begin
  new.title := btrim(new.title);
  new.description := nullif(btrim(new.description), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.seller_id := auth.uid();
    new.status := 'open';
    new.hidden_reason := null;
    if not public.is_premium() then
      raise exception 'Chỉ thành viên gói Pro mới đăng bán được bộ kit';
    end if;
    select * into rc from public.recipes where id = new.recipe_id;
    if rc.id is null or rc.status <> 'published' or rc.visibility not in ('public', 'premium') then
      raise exception 'Chỉ đăng bộ kit cho công thức mở hoặc công thức Pro đã xuất bản';
    end if;
    if not public.is_staff() and (select count(*) from public.recipe_kits
        where seller_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Bạn đã đăng 10 bộ kit trong 24 giờ, hãy thử lại sau';
    end if;
    if (select count(*) from public.recipe_kits
        where seller_id = auth.uid() and recipe_id = new.recipe_id and status <> 'hidden') >= 5 then
      raise exception 'Mỗi người đăng tối đa 5 bộ kit cho một công thức';
    end if;
  else
    new.recipe_id := old.recipe_id;
    new.seller_id := old.seller_id;
    new.created_at := old.created_at;
    if not public.is_staff() then
      -- Người bán không tự gỡ trạng thái ẩn
      if old.status = 'hidden' or new.status = 'hidden' then
        new.status := old.status;
      end if;
      new.hidden_reason := old.hidden_reason;
      -- Hết gói Pro: chỉ tạm dừng / báo hết hàng, không mở bán lại
      if new.status = 'open' and not public.is_premium() then
        raise exception 'Gói Pro của bạn đã hết hạn. Gia hạn để tiếp tục bán bộ kit';
      end if;
    elsif new.status = 'hidden' and old.status <> 'hidden' then
      if coalesce(btrim(new.hidden_reason), '') = '' then
        raise exception 'Cần ghi lý do khi ẩn bộ kit';
      end if;
      perform public.notify(old.seller_id, 'moderation', 'Bộ kit của bạn đã bị ẩn', new.hidden_reason, '/kits/' || old.id);
    elsif new.status <> 'hidden' then
      new.hidden_reason := null;
    end if;
  end if;
  -- Giới hạn số bộ kit bán cùng lúc: xét lúc đăng mới và lúc mở bán lại, bộ đang bán sẵn thì giữ nguyên
  if new.status = 'open' and new.seller_id = auth.uid() and (tg_op = 'INSERT' or old.status <> 'open') then
    v_limit := public.kit_limit();
    if v_limit is not null then
      -- Hai lần bấm cùng lúc không vượt được giới hạn
      perform pg_advisory_xact_lock(hashtextextended('kit_limit:' || new.seller_id, 0));
      if (select count(*) from public.recipe_kits where seller_id = new.seller_id and status = 'open' and id <> coalesce(new.id, 0)) >= v_limit then
        raise exception 'Gói Pro bán tối đa % bộ kit cùng lúc. Tạm dừng một bộ kit khác hoặc nâng lên gói Business để bán không giới hạn', v_limit;
      end if;
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.create_pif_dossier(p_recipe_id text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.recipes;
  v_err text;
  v_id uuid;
  v_limit int := public.pif_limit();
begin
  if auth.uid() is null then raise exception 'Cần đăng nhập'; end if;
  if not public.is_premium() then raise exception 'Lập hồ sơ PIF dành cho thành viên gói Pro'; end if;
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not public.can_view_recipe(r) then raise exception 'Không tìm thấy công thức'; end if;
  v_err := public.pif_scope_error(r);
  if v_err is not null then raise exception '%', v_err; end if;
  perform pg_advisory_xact_lock(hashtextextended('pif_limit:' || auth.uid(), 0));
  if (select count(*) from public.pif_dossiers where owner_id = auth.uid()) >= v_limit then
    if public.is_business() then raise exception 'Tối đa % hồ sơ; hãy xoá hồ sơ cũ', v_limit; end if;
    raise exception 'Gói Pro lập tối đa % hồ sơ PIF. Xoá hồ sơ cũ hoặc nâng lên gói Business', v_limit;
  end if;
  insert into public.pif_dossiers (owner_id, recipe_id, recipe_version, snapshot, product_name, shelf_life_months, claim_text, template_ref)
  values (auth.uid(), r.id, r.version, public.pif_snapshot(r.id), r.title_vi,
          case when r.estimated_shelf_life_months between 1 and 60 then r.estimated_shelf_life_months end,
          left(r.label_claim_vi, 500),
          'Phiếu công bố: Phụ lục 01-MP Thông tư 06/2011/TT-BYT, sửa bởi Thông tư 34/2025/TT-BYT · rà soát 15/12/2026')
  returning id into v_id;
  insert into public.pif_materials (dossier_id, ingredient_id)
  select distinct v_id, ri.ingredient_id from public.recipe_items ri where ri.recipe_id = r.id and ri.ingredient_id ~ '^ing_[a-z0-9_]+$';
  return v_id;
end $function$;
