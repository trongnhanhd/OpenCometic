-- OpenCosmetic – công thức mở và công thức premium.
--
--  * Công thức mở (visibility = 'public'): cộng đồng đóng góp, CC BY-SA 4.0, ai cũng xem đủ.
--  * Công thức premium (visibility = 'premium'): do ban biên tập soạn, dành cho thành viên có gói premium còn hạn.
--    Người chưa đăng ký chỉ xem phần giới thiệu (tên, mô tả, công dụng, đối tượng, chống chỉ định, nhãn INCI, cảnh báo);
--    tỷ lệ, các pha, quy trình và dụng cụ chỉ thành viên premium (và ban quản trị) đọc được.
--  * Công thức premium phải đạt bộ tiêu chuẩn premium_check() trước khi xuất bản:
--      Công thức: hạn dùng, bảo quản, nhiệt độ mỗi pha, vai trò từng thành phần
--      Quy trình: ít nhất 5 bước chi tiết, có danh sách dụng cụ
--      Công dụng và cách dùng; đối tượng sử dụng, loại da phù hợp, chống chỉ định
--  * Gói premium: chuyển khoản (VietQR) + admin xác nhận, cộng thêm thời hạn vào profiles.premium_until.

-- ---------------------------------------------------------------------------
-- Thông tin chi tiết của công thức (dùng cho mọi công thức, bắt buộc với premium)
-- ---------------------------------------------------------------------------
alter table public.recipes
  add column benefits_vi          text check (char_length(benefits_vi) <= 3000),
  add column usage_vi             text check (char_length(usage_vi) <= 2000),
  add column target_users_vi      text check (char_length(target_users_vi) <= 2000),
  add column contraindications_vi text check (char_length(contraindications_vi) <= 2000);
comment on column public.recipes.benefits_vi is 'Công dụng';
comment on column public.recipes.usage_vi is 'Cách dùng (liều lượng, tần suất, thời điểm)';
comment on column public.recipes.target_users_vi is 'Đối tượng sử dụng';
comment on column public.recipes.contraindications_vi is 'Không dùng cho / thận trọng';

alter table public.recipes drop constraint recipes_visibility_check;
alter table public.recipes add constraint recipes_visibility_check check (visibility in ('public', 'premium', 'exclusive'));
alter table public.recipes drop constraint recipes_license_check;
alter table public.recipes add constraint recipes_license_check check (license in ('CC-BY-SA-4.0', 'PREMIUM-MEMBERS', 'PERSONAL-USE-ONLY'));
alter table public.recipes drop constraint recipes_visibility_license;
alter table public.recipes add constraint recipes_visibility_license check (
  (visibility = 'public' and license = 'CC-BY-SA-4.0' and exclusive_for is null)
  or (visibility = 'premium' and license = 'PREMIUM-MEMBERS' and exclusive_for is null)
  or (visibility = 'exclusive' and license = 'PERSONAL-USE-ONLY'));

-- ---------------------------------------------------------------------------
-- Thành viên premium
-- ---------------------------------------------------------------------------
alter table public.profiles add column premium_until timestamptz;

create or replace function public.is_premium()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_staff()
      or coalesce((select premium_until > now() from public.profiles where id = auth.uid()), false)
$$;
grant execute on function public.is_premium() to anon, authenticated;

create or replace function public.profiles_guard_premium()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.premium_until is distinct from old.premium_until
     and coalesce(current_setting('opencosmetic.premium_grant', true), '') <> 'on'
     and coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    raise exception 'Thời hạn premium chỉ thay đổi qua thanh toán được xác nhận';
  end if;
  return new;
end $$;
create trigger profiles_guard_premium before update on public.profiles
  for each row execute function public.profiles_guard_premium();

-- Hồ sơ công khai nhưng thời hạn premium là riêng tư: chỉ đọc qua my_premium_until() hoặc premium_members()
revoke select on public.profiles from anon, authenticated;
grant select (id, display_name, role, created_at) on public.profiles to anon, authenticated;

create or replace function public.my_premium_until()
returns timestamptz language sql stable security definer set search_path = '' as $$
  select premium_until from public.profiles where id = auth.uid()
$$;
revoke execute on function public.my_premium_until() from public, anon;
grant execute on function public.my_premium_until() to authenticated;

create or replace function public.premium_members()
returns table (id uuid, display_name text, premium_until timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị';
  end if;
  return query select p.id, p.display_name, p.premium_until from public.profiles p
    where p.premium_until is not null order by p.premium_until desc;
end $$;
revoke execute on function public.premium_members() from public, anon;
grant execute on function public.premium_members() to authenticated;

create table public.premium_plans (
  id         text primary key check (id ~ '^[a-z0-9_]+$'),
  name_vi    text not null,
  months     integer not null check (months between 1 and 36),
  price_vnd  integer not null check (price_vnd between 1000 and 100000000),
  active     boolean not null default true,
  position   integer not null default 0
);
alter table public.premium_plans enable row level security;
create policy premium_plans_read on public.premium_plans for select using (active or public.is_admin());
create policy premium_plans_admin on public.premium_plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
insert into public.premium_plans (id, name_vi, months, price_vnd, position) values
  ('month_1',  'Gói 1 tháng',  1,  49000, 1),
  ('month_12', 'Gói 12 tháng', 12, 490000, 2)
on conflict (id) do nothing;

create table public.premium_orders (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  plan_id      text not null references public.premium_plans (id),
  months       integer not null,
  price_vnd    integer not null,
  payment_code text not null unique default ('PR' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  status       text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  paid_at      timestamptz,
  confirmed_by uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index premium_orders_member_idx on public.premium_orders (member_id, created_at desc);
alter table public.premium_orders enable row level security;
create policy premium_orders_read on public.premium_orders for select to authenticated
  using (member_id = auth.uid() or public.is_staff());
revoke all on public.premium_orders from anon, authenticated;
grant select on public.premium_orders to authenticated;

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order'));

-- Thành viên tạo đơn: giá và số tháng lấy từ bảng gói, không tin dữ liệu gửi lên
create or replace function public.create_premium_order(p_plan_id text)
returns public.premium_orders
language plpgsql security definer set search_path = '' as $$
declare
  pl public.premium_plans;
  o public.premium_orders;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để đăng ký premium';
  end if;
  select * into pl from public.premium_plans where id = p_plan_id and active;
  if not found then
    raise exception 'Gói không tồn tại hoặc đã ngừng bán';
  end if;
  -- Đã có đơn chờ thanh toán cho cùng gói thì dùng lại
  select * into o from public.premium_orders
   where member_id = auth.uid() and plan_id = pl.id and status = 'pending' and price_vnd = pl.price_vnd
   order by created_at desc limit 1;
  if found then
    return o;
  end if;
  insert into public.premium_orders (member_id, plan_id, months, price_vnd)
  values (auth.uid(), pl.id, pl.months, pl.price_vnd) returning * into o;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', o.id::text, null, 'pending', auth.uid(), pl.id);
  return o;
end $$;

-- Ban quản trị xác nhận đã nhận tiền (cộng thời hạn) hoặc huỷ; thành viên huỷ đơn chờ của mình
create or replace function public.update_premium_order(p_id uuid, p_action text)
returns public.premium_orders
language plpgsql security definer set search_path = '' as $$
declare
  o public.premium_orders;
  v_until timestamptz;
begin
  select * into o from public.premium_orders where id = p_id for update;
  if not found or not (o.member_id = auth.uid() or public.is_staff()) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status <> 'pending' then
    raise exception 'Đơn đã xử lý';
  end if;
  if p_action = 'confirm_paid' then
    if not public.is_staff() then
      raise exception 'Chỉ ban quản trị xác nhận thanh toán';
    end if;
    select greatest(coalesce(premium_until, now()), now()) + make_interval(months => o.months) into v_until
      from public.profiles where id = o.member_id;
    perform set_config('opencosmetic.premium_grant', 'on', true);
    update public.profiles set premium_until = v_until where id = o.member_id;
    perform set_config('opencosmetic.premium_grant', 'off', true);
    update public.premium_orders set status = 'paid', paid_at = now(), confirmed_by = auth.uid()
     where id = p_id returning * into o;
  elsif p_action = 'cancel' then
    update public.premium_orders set status = 'cancelled' where id = p_id returning * into o;
  else
    raise exception 'Thao tác không hợp lệ: %', p_action;
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', p_id::text, 'pending', o.status, auth.uid(),
          case when p_action = 'confirm_paid' then 'premium tới ' || to_char(v_until, 'YYYY-MM-DD') end);
  return o;
end $$;

revoke execute on function public.create_premium_order(text), public.update_premium_order(uuid, text) from public, anon;
grant execute on function public.create_premium_order(text), public.update_premium_order(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Quyền đọc nội dung công thức premium
-- ---------------------------------------------------------------------------
create or replace function public.can_view_recipe(r public.recipes)
returns boolean language sql stable security definer set search_path = '' as $$
  select (r.status in ('published', 'archived')
          and (r.visibility in ('public', 'premium') or (r.exclusive_for is not null and r.exclusive_for = auth.uid())))
      or coalesce(r.author_id = auth.uid(), false)
      or public.is_staff()
$$;

-- Hàng công thức premium (phần giới thiệu) ai cũng thấy khi đã xuất bản
drop policy recipes_read on public.recipes;
create policy recipes_read on public.recipes for select
  using ((status in ('published', 'archived')
          and (visibility in ('public', 'premium') or (exclusive_for is not null and exclusive_for = auth.uid())))
         or author_id = auth.uid()
         or public.is_staff());

-- Nội dung chi tiết (pha, tỷ lệ, quy trình, dụng cụ) của công thức premium chỉ thành viên premium đọc được
do $$
declare t text;
begin
  foreach t in array array['recipe_phases', 'recipe_items', 'recipe_steps', 'recipe_equipment'] loop
    execute format('drop policy %I on public.%I', t || '_read', t);
    execute format($p$create policy %I on public.%I for select using (exists (
      select 1 from public.recipes r where r.id = recipe_id
        and (r.visibility <> 'premium' or public.is_premium() or r.author_id = auth.uid())))$p$, t || '_read', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Tiêu chuẩn công thức premium
-- ---------------------------------------------------------------------------
create or replace function public.premium_check(p_recipe_id text)
returns table (code text, group_vi text, requirement_vi text, ok boolean)
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.recipes;
  n_steps integer;
  n_short integer;
  n_equip integer;
  n_phase_no_temp integer;
  n_item_no_note integer;
begin
  select * into r from public.recipes x where x.id = p_recipe_id;
  if not found or not (public.can_view_recipe(r) or coalesce(current_setting('request.jwt.claims', true), '') = '') then
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;
  select count(*), count(*) filter (where char_length(trim(text_vi)) < 25) into n_steps, n_short
    from public.recipe_steps where recipe_id = p_recipe_id;
  select count(*) into n_equip from public.recipe_equipment where recipe_id = p_recipe_id;
  select count(*) filter (where temp_min is null or temp_max is null) into n_phase_no_temp
    from public.recipe_phases where recipe_id = p_recipe_id;
  select count(*) filter (where coalesce(char_length(trim(note)), 0) < 5) into n_item_no_note
    from public.recipe_items where recipe_id = p_recipe_id;

  return query values
    ('F1', 'Công thức', 'Có hạn dùng ước tính (tháng)', r.estimated_shelf_life_months is not null),
    ('F2', 'Công thức', 'Hướng dẫn bảo quản cụ thể (ít nhất 20 ký tự)', coalesce(char_length(trim(r.storage_vi)), 0) >= 20),
    ('F3', 'Công thức', 'Mỗi pha ghi rõ nhiệt độ thực hiện (từ – đến °C)', n_phase_no_temp = 0),
    ('F4', 'Công thức', 'Mỗi thành phần ghi vai trò trong công thức (cột ghi chú)', n_item_no_note = 0),
    ('F5', 'Công thức', 'Có mô tả công thức (ít nhất 50 ký tự)', coalesce(char_length(trim(r.description_vi)), 0) >= 50),
    ('P1', 'Quy trình', 'Ít nhất 5 bước thực hiện', n_steps >= 5),
    ('P2', 'Quy trình', 'Mỗi bước mô tả chi tiết (ít nhất 25 ký tự)', n_steps > 0 and n_short = 0),
    ('P3', 'Quy trình', 'Có danh sách dụng cụ', n_equip > 0),
    ('U1', 'Công dụng', 'Mô tả công dụng (ít nhất 80 ký tự)', coalesce(char_length(trim(r.benefits_vi)), 0) >= 80),
    ('U2', 'Công dụng', 'Cách dùng: liều lượng, tần suất, thời điểm (ít nhất 30 ký tự)', coalesce(char_length(trim(r.usage_vi)), 0) >= 30),
    ('T1', 'Đối tượng sử dụng', 'Mô tả đối tượng phù hợp (ít nhất 40 ký tự)', coalesce(char_length(trim(r.target_users_vi)), 0) >= 40),
    ('T2', 'Đối tượng sử dụng', 'Chọn loại da / tóc phù hợp', cardinality(r.skin_types) > 0),
    ('T3', 'Đối tượng sử dụng', 'Ghi rõ ai không nên dùng / cần thận trọng (ít nhất 30 ký tự)', coalesce(char_length(trim(r.contraindications_vi)), 0) >= 30);
end $$;
revoke execute on function public.premium_check(text) from public, anon;
grant execute on function public.premium_check(text) to authenticated;

-- Chặn gửi duyệt / xuất bản công thức premium chưa đạt tiêu chuẩn
create or replace function public.recipes_premium_gate()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  missing text;
begin
  if new.visibility = 'premium' and new.status in ('pending_review', 'published')
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    select string_agg(c.code || ' ' || c.requirement_vi, '; ') into missing
      from public.premium_check(new.id) c where not c.ok;
    if missing is not null then
      raise exception 'Công thức premium chưa đạt tiêu chuẩn: %', missing using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
create trigger recipes_premium_gate before update on public.recipes
  for each row execute function public.recipes_premium_gate();

-- Lưu phần chi tiết (công dụng, cách dùng, đối tượng, chống chỉ định)
create or replace function public.save_recipe_details(p_id text, p_benefits text, p_usage text, p_target text, p_contra text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
    raise exception 'Bạn không sửa được công thức này';
  end if;
  update public.recipes
     set benefits_vi = nullif(trim(p_benefits), ''), usage_vi = nullif(trim(p_usage), ''),
         target_users_vi = nullif(trim(p_target), ''), contraindications_vi = nullif(trim(p_contra), '')
   where id = p_id;
end $$;
revoke execute on function public.save_recipe_details(text, text, text, text, text) from public, anon;
grant execute on function public.save_recipe_details(text, text, text, text, text) to authenticated;

-- Ban quản trị chuyển bản chưa xuất bản giữa công thức mở và premium
create or replace function public.set_recipe_visibility(p_id text, p_visibility text)
returns public.recipes
language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị đổi loại công thức';
  end if;
  if p_visibility not in ('public', 'premium') then
    raise exception 'Loại không hợp lệ';
  end if;
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  if r.visibility = 'exclusive' then
    raise exception 'Công thức độc quyền không đổi loại';
  end if;
  if r.status in ('published', 'archived') then
    raise exception 'Chỉ đổi loại khi công thức chưa xuất bản (công thức mở đã chia sẻ theo CC BY-SA không thu hồi được)';
  end if;
  perform set_config('opencosmetic.exclusive_attach', 'on', true);
  update public.recipes
     set visibility = p_visibility,
         license = case when p_visibility = 'premium' then 'PREMIUM-MEMBERS' else 'CC-BY-SA-4.0' end
   where id = p_id returning * into r;
  perform set_config('opencosmetic.exclusive_attach', 'off', true);
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', p_id, r.status, r.status, auth.uid(), 'Đổi loại thành ' || p_visibility);
  return r;
end $$;
revoke execute on function public.set_recipe_visibility(text, text) from public, anon;
grant execute on function public.set_recipe_visibility(text, text) to authenticated;

-- Bản sao: công thức premium chỉ ban quản trị sao được và bản sao vẫn là premium; mọi bản sao giữ phần chi tiết
create or replace function public.recipes_exclusive_inherit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.recipes;
begin
  if new.forked_from is not null then
    select * into s from public.recipes where id = new.forked_from;
    if found then
      if s.visibility in ('exclusive', 'premium') then
        if not public.is_staff() and auth.uid() is not null then
          raise exception 'Công thức % không sao chép hay phái sinh được',
            case when s.visibility = 'premium' then 'premium' else 'độc quyền' end;
        end if;
        new.visibility := s.visibility;
        new.license := s.license;
        new.exclusive_for := s.exclusive_for;
        new.request_id := s.request_id;
      end if;
      new.benefits_vi := coalesce(new.benefits_vi, s.benefits_vi);
      new.usage_vi := coalesce(new.usage_vi, s.usage_vi);
      new.target_users_vi := coalesce(new.target_users_vi, s.target_users_vi);
      new.contraindications_vi := coalesce(new.contraindications_vi, s.contraindications_vi);
    end if;
  end if;
  return new;
end $$;

revoke execute on function public.profiles_guard_premium(), public.recipes_premium_gate() from public, anon, authenticated;

-- Kiểm tra công thức (thông báo có ghi tỷ lệ %): theo quyền xem; công thức premium chỉ thành viên premium
CREATE OR REPLACE FUNCTION public.validate_recipe(p_recipe_id text)
 RETURNS TABLE(level text, code text, message text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.recipes;
  v_total numeric;
  v_items integer;
  v_cover text[];
  lim record;
  it record;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found or not ((public.can_view_recipe(r)
                         and (r.visibility <> 'premium' or public.is_premium() or coalesce(r.author_id = auth.uid(), false)))
                        or coalesce(current_setting('request.jwt.claims', true), '') = '') then  -- SQL Editor / psql
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;

  select count(*), coalesce(sum(percentage), 0) into v_items, v_total
  from public.recipe_items where recipe_id = p_recipe_id;

  if v_items = 0 then
    return query select 'error', 'no_items', 'Công thức chưa có nguyên liệu nào.';
  elsif abs(v_total - 100) > 0.001 then
    return query select 'error', 'total', format('Tổng phần trăm là %s%%, phải bằng 100%%. Dùng nước “vừa đủ” để bù phần còn lại.', round(v_total, 3));
  end if;

  if not exists (select 1 from public.recipe_steps where recipe_id = p_recipe_id) then
    return query select 'error', 'no_steps', 'Công thức chưa có bước thực hiện nào.';
  end if;

  if exists (select 1 from public.recipe_phases ph where ph.recipe_id = p_recipe_id
             and not exists (select 1 from public.recipe_items ri where ri.recipe_id = ph.recipe_id and ri.phase_code = ph.code)) then
    return query select 'error', 'empty_phase', 'Có pha chưa có nguyên liệu. Xoá pha đó hoặc thêm nguyên liệu.';
  end if;

  if not r.contains_water and exists (
       select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = p_recipe_id and i.phase_hint = 'water' and i.functions && array['solvent', 'botanical_extract']) then
    return query select 'error', 'water_flag', 'Công thức có nguyên liệu gốc nước (nước, nước ép, hydrosol…) nên phải đánh dấu “Chứa nước”.';
  end if;

  if r.contains_water then
    if not exists (select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
                   where ri.recipe_id = p_recipe_id and 'preservative' = any (i.functions)) then
      return query select 'error', 'no_preservative', 'Công thức có nước bắt buộc phải có chất bảo quản phổ rộng.';
    else
      -- Chỉ tính chất bảo quản đạt liều tối thiểu; tổng các dòng của cùng một chất
      select coalesce(array_agg(distinct c), '{}') into v_cover
      from (select ri.ingredient_id, sum(ri.percentage) as pct
            from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
      join public.ingredients i on i.id = s.ingredient_id
      join public.preservative_coverage pc on pc.ingredient_id = s.ingredient_id,
      unnest(pc.covers) c
      where s.pct >= coalesce(i.typical_use_min, 0);
      if not (v_cover @> array['bacteria', 'fungi']) then
        return query select 'error', 'preservative_spectrum',
          'Hệ bảo quản chưa phủ cả vi khuẩn lẫn nấm (ví dụ kali sorbat chỉ chống nấm). Thêm phenoxyethanol hoặc natri benzoat ở liều thường dùng.';
      end if;
    end if;
    if r.ph_min is null or r.ph_max is null then
      return query select 'error', 'no_ph', 'Công thức có nước phải ghi pH mục tiêu.';
    end if;
  end if;

  if r.ph_min is not null and r.ph_max is not null and r.ph_min > r.ph_max then
    return query select 'error', 'ph_range', 'pH tối thiểu đang lớn hơn pH tối đa.';
  end if;

  if coalesce(r.ph_max, 99) > 5.5 and exists (
       select 1 from public.recipe_items ri
       join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.basis = 'as_acid'
       where ri.recipe_id = p_recipe_id) then
    return query select 'error', 'acid_preservative_ph', 'Natri benzoat / kali sorbat chỉ hiệu quả khi pH ≤ 5,5. Hạ pH mục tiêu tối đa xuống 5,5 hoặc đổi chất bảo quản.';
  end if;

  -- Giới hạn pháp lý: cộng dồn mọi dòng của cùng một nguyên liệu
  for lim in
    select l.jurisdiction, l.ref, l.max_pct, l.basis, l.acid_factor, s.pct as percentage, s.n, i.name_vi
    from (select ri.ingredient_id, sum(ri.percentage) as pct, count(*) as n
          from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
    join public.regulatory_limits l on l.ingredient_id = s.ingredient_id and l.product_type in ('all', r.product_type)
    join public.ingredients i on i.id = s.ingredient_id
    where s.pct * l.acid_factor > l.max_pct
  loop
    return query select 'error', 'regulatory_limit',
      format('%s %s%%%s vượt giới hạn %s %s: tối đa %s%%%s.', lim.name_vi, round(lim.percentage, 3),
             case when lim.n > 1 then format(' (tổng %s dòng)', lim.n) else '' end,
             lim.jurisdiction, coalesce(lim.ref, ''),
             lim.max_pct, case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
  end loop;

  for it in
    select i.name_vi, ph.code, ri.percentage, ri.is_qs, ri.is_optional, i.phase_hint, i.functions,
           i.typical_use_min, i.typical_use_max, coalesce(ph.temp_min, 0) as hot
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  loop
    if it.hot >= 60 and it.phase_hint = 'cool_down' then
      return query select 'error', 'cool_down_in_heat', format('%s là nguyên liệu pha nguội, không được cho vào pha %s đun từ %s °C.', it.name_vi, it.code, it.hot);
    end if;
    if it.is_optional and not exists (select 1 from public.recipe_items x where x.recipe_id = p_recipe_id and x.ingredient_id = 'ing_aqua' and x.is_qs) then
      return query select 'error', 'optional_without_qs', format('%s là tùy chọn nhưng công thức không có nước “vừa đủ” để bù khi bỏ ra.', it.name_vi);
    end if;
    if 'preservative' = any (it.functions) and it.typical_use_min is not null and it.percentage < it.typical_use_min then
      return query select 'error', 'preservative_dose',
        format('%s %s%% thấp hơn liều tối thiểu %s%%: chất bảo quản dưới liều không bảo vệ được sản phẩm.', it.name_vi, it.percentage, it.typical_use_min);
    elsif not it.is_qs and it.typical_use_min is not null and it.typical_use_max is not null
       and (it.percentage < it.typical_use_min or it.percentage > it.typical_use_max) then
      return query select 'notice', 'typical_use', format('%s %s%% nằm ngoài khoảng thường dùng %s–%s%%.', it.name_vi, it.percentage, it.typical_use_min, it.typical_use_max);
    end if;
  end loop;
end $function$;
