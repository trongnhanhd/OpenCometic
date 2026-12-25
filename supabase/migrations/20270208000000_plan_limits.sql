-- Khung ba gói (lib/plans.ts): Pro cho người pha đều và bán thử, Business bán không giới hạn.
--   * Bộ kit đang bán cùng lúc: Pro 10, Business không giới hạn.
--   * Hồ sơ PIF: Pro 10, Business 50 (trước đây mọi tài khoản Pro 50).
--   * Phân tích và so sánh nhãn: Miễn phí 3 nhãn mỗi ngày (trước đây 5 nhãn mỗi tháng), Pro 30 lượt mỗi ngày, Business không giới hạn.
--     So sánh hai nhãn tính một lượt. Mở lại nhãn đã phân tích trong tháng không tính lượt.
--   * Hồ sơ da: Miễn phí 3 (trước đây 1), Pro và Business 10.
-- Bộ kit và hồ sơ đã có thì giữ nguyên; giới hạn chỉ xét khi thêm mới hoặc mở bán lại. Ban quản trị như Business.

create or replace function public.kit_limit() returns integer
language sql stable set search_path = '' as $$
  select case when public.is_business() then null when public.is_premium() then 10 else 0 end
$$;
comment on function public.kit_limit() is 'Số bộ kit được bán cùng lúc của người đang đăng nhập; null là không giới hạn';

create or replace function public.pif_limit() returns integer
language sql stable set search_path = '' as $$
  select case when public.is_business() then 50 when public.is_premium() then 10 else 0 end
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

-- ---------------------------------------------------------------------------
-- Hồ sơ da
-- ---------------------------------------------------------------------------
create or replace function public.skin_profile_limit() returns integer
language sql stable set search_path = '' as $$
  select case when public.is_premium() then 10 else 3 end
$$;

create or replace function public.skin_profiles_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
  lim integer := public.skin_profile_limit();
begin
  -- Khoá theo người dùng để hai lần thêm cùng lúc không vượt giới hạn
  perform pg_advisory_xact_lock(hashtext('skin_profiles:' || new.user_id::text));
  select count(*) into n from public.skin_profiles where user_id = new.user_id;
  if n >= lim then
    if not public.is_premium() then
      raise exception 'Gói Miễn phí lưu được % hồ sơ da. Nâng cấp gói Pro để lưu tới 10 hồ sơ.', lim;
    end if;
    raise exception 'Bạn đã lưu tối đa % hồ sơ da.', lim;
  end if;
  new.name := btrim(new.name);
  if n = 0 then
    new.is_default := true;
  elsif new.is_default then
    update public.skin_profiles set is_default = false where user_id = new.user_id and is_default;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Lượt phân tích và so sánh nhãn
-- ---------------------------------------------------------------------------
-- Đếm riêng theo ngày (giờ Việt Nam): xoá một nhãn khỏi lịch sử không lấy lại được lượt.
create table public.label_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day     date not null,
  uses    integer not null default 0 check (uses >= 0),
  primary key (user_id, day)
);
comment on table public.label_usage is 'Số lượt phân tích, so sánh nhãn mỗi ngày; chỉ ghi qua take_label_use()';
alter table public.label_usage enable row level security;
create policy label_usage_own on public.label_usage for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.label_usage from anon, authenticated;
grant select on public.label_usage to authenticated;

create or replace function public.my_label_quota() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'used', coalesce((select uses from public.label_usage
                       where user_id = auth.uid() and day = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 0),
    'limit', case when public.is_business() then null when public.is_premium() then 30 else 3 end)
$$;

-- Ghi một lượt cho người đang đăng nhập, báo lỗi khi hết lượt trong ngày. Chỉ các hàm bên dưới gọi.
create function public.take_label_use() returns void
language plpgsql security definer set search_path = '' as $$
declare
  q jsonb;
begin
  -- Bấm liên tục cũng không vượt được hạn mức
  perform pg_advisory_xact_lock(hashtextextended('label_usage:' || auth.uid(), 0));
  q := public.my_label_quota();
  if (q ->> 'used')::int >= (q ->> 'limit')::int then
    if public.is_premium() then
      raise exception 'Gói Pro phân tích và so sánh tối đa % lượt mỗi ngày. Mai bạn dùng tiếp được, hoặc nâng lên gói Business để không giới hạn', q ->> 'limit';
    end if;
    raise exception 'Gói Miễn phí phân tích tối đa % nhãn mỗi ngày. Mai bạn dùng tiếp được, hoặc nâng cấp gói Pro để phân tích 30 lượt mỗi ngày', q ->> 'limit';
  end if;
  insert into public.label_usage (user_id, day, uses) values (auth.uid(), (now() at time zone 'Asia/Ho_Chi_Minh')::date, 1)
  on conflict (user_id, day) do update set uses = public.label_usage.uses + 1;
end $$;

-- Lưu một nhãn vào lịch sử; nhãn đã có trong tháng thì dùng lại
create function public.save_label(p_text text, p_product_type text, p_claim text, p_count boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_text  text := left(trim(coalesce(p_text, '')), 6000);
  v_month date := public.label_month();
  v_pt    text := case when p_product_type = 'rinse_off' then 'rinse_off' else 'leave_on' end;
  v_claim text := nullif(left(trim(coalesce(p_claim, '')), 500), '');
  v_hash  text := md5(regexp_replace(lower(v_text), '\s+', ' ', 'g') || '|' || v_pt);
  v_id    bigint;
begin
  if v_uid is null then raise exception 'Đăng nhập để phân tích nhãn'; end if;
  if v_text = '' then raise exception 'Chưa có nội dung nhãn'; end if;
  perform pg_advisory_xact_lock(hashtext('label_analyses:' || v_uid::text));
  update public.label_analyses set claim_text = coalesce(v_claim, claim_text), created_at = now()
   where user_id = v_uid and month = v_month and label_hash = v_hash returning id into v_id;
  if found then return jsonb_build_object('id', v_id, 'reused', true); end if;
  if p_count then perform public.take_label_use(); end if;
  insert into public.label_analyses (user_id, month, label_hash, label_text, product_type, claim_text)
  values (v_uid, v_month, v_hash, v_text, v_pt, v_claim) returning id into v_id;
  return jsonb_build_object('id', v_id, 'reused', false);
end $$;

create or replace function public.start_label_analysis(p_text text, p_product_type text default 'leave_on', p_claim text default null) returns jsonb
language sql security definer set search_path = '' as $$
  select public.save_label(p_text, p_product_type, p_claim, true)
$$;

create function public.start_label_compare(p_a text, p_b text, p_product_type text default 'leave_on') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_a jsonb;
  v_b jsonb;
begin
  if auth.uid() is null or not public.is_premium() then raise exception 'So sánh hai nhãn dành cho thành viên gói Pro'; end if;
  v_a := public.save_label(p_a, p_product_type, null, false);
  v_b := public.save_label(p_b, p_product_type, null, false);
  perform public.take_label_use();
  return jsonb_build_object('a', v_a -> 'id', 'b', v_b -> 'id');
end $$;
comment on function public.start_label_compare(text, text, text) is 'So sánh hai nhãn, tính một lượt';

revoke all on function public.take_label_use(), public.save_label(text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.start_label_compare(text, text, text) from public, anon;
grant execute on function public.start_label_compare(text, text, text) to authenticated;
