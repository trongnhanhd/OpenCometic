-- Khuyến mãi gói Pro: mã giảm giá, mã giới thiệu, hoa hồng và rút tiền.
--   * promo_codes: mã giảm giá do quản trị viên tạo (theo % hoặc số tiền), có hạn, giới hạn lượt, đối tượng, gói áp dụng.
--   * referral_codes: mỗi thành viên một mã giới thiệu. Người mới nhập mã được giảm giá đơn Pro đầu tiên,
--     người giới thiệu nhận hoa hồng theo nhóm (thành viên, chuyên gia, ban quản trị).
--   * referral_commissions: hoa hồng ghi khi đơn được xác nhận đã trả tiền, chờ hold_days ngày rồi mới rút được.
--   * referral_payouts: yêu cầu rút tiền; quản trị viên chuyển khoản tay rồi đánh dấu.
--   * Chuyên gia được giảm giá khi tự mua gói Pro. Ban quản trị đã dùng Pro miễn phí nên chỉ có hoa hồng.
-- Mỗi đơn chỉ dùng một ưu đãi, luôn lấy mức có lợi hơn cho người mua. Mức giảm không vượt 50% giá gói.
-- Giá, mức giảm và tỷ lệ hoa hồng chốt vào đơn lúc tạo; đổi thiết lập sau không ảnh hưởng đơn cũ.
-- Phần giới thiệu tắt sẵn cho tới khi quản trị viên bật ở /admin/promotions.

create table public.promo_settings (
  id                    boolean primary key default true check (id),
  referral_enabled      boolean not null default false,
  referee_discount_pct  int not null default 10 check (referee_discount_pct between 0 and 50),
  member_commission_pct int not null default 10 check (member_commission_pct between 0 and 50),
  expert_commission_pct int not null default 20 check (expert_commission_pct between 0 and 50),
  staff_commission_pct  int not null default 10 check (staff_commission_pct between 0 and 50),
  expert_discount_pct   int not null default 20 check (expert_discount_pct between 0 and 50),
  hold_days             int not null default 14 check (hold_days between 0 and 90),
  min_payout_vnd        int not null default 100000 check (min_payout_vnd between 1000 and 10000000),
  updated_at            timestamptz not null default now()
);
insert into public.promo_settings default values;
alter table public.promo_settings enable row level security;
create policy promo_settings_read on public.promo_settings for select using (true);
create policy promo_settings_admin on public.promo_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.promo_settings from public, anon, authenticated;
grant select on public.promo_settings to anon, authenticated;
grant update on public.promo_settings to authenticated;

create table public.promo_codes (
  id               bigint generated always as identity primary key,
  code             text not null unique check (code ~ '^[A-Z0-9]{4,20}$'),
  title_vi         text not null check (char_length(btrim(title_vi)) between 3 and 120),
  percent          int check (percent between 1 and 50),
  amount_vnd       int check (amount_vnd between 1000 and 50000000),
  max_discount_vnd int check (max_discount_vnd between 1000 and 50000000),
  plan_ids         text[] check (cardinality(plan_ids) > 0),
  audience         text not null default 'all' check (audience in ('all', 'new', 'expert')),
  starts_at        timestamptz not null default now(),
  ends_at          timestamptz,
  max_uses         int check (max_uses between 1 and 1000000),
  per_member       int not null default 1 check (per_member between 1 and 100),
  featured         boolean not null default false,
  active           boolean not null default true,
  created_by       uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  check ((percent is null) <> (amount_vnd is null)),
  check (ends_at is null or ends_at > starts_at)
);
create index promo_codes_created_by_fk_idx on public.promo_codes (created_by);
alter table public.promo_codes enable row level security;
create policy promo_codes_admin on public.promo_codes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.promo_codes from public, anon, authenticated;
grant select on public.promo_codes to authenticated;
grant insert (code, title_vi, percent, amount_vnd, max_discount_vnd, plan_ids, audience, starts_at, ends_at, max_uses, per_member, featured),
      update (active, featured) on public.promo_codes to authenticated;

create table public.referral_codes (
  member_id  uuid primary key references public.profiles (id) on delete cascade,
  code       text not null unique check (code ~ '^[A-Z0-9]{4,20}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
create policy referral_codes_own on public.referral_codes for select to authenticated using (member_id = (select auth.uid()));
revoke all on public.referral_codes from public, anon, authenticated;
grant select on public.referral_codes to authenticated;

-- Hai loại mã dùng chung một ô nhập nên không được trùng nhau
create or replace function public.promo_codes_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  perform pg_advisory_xact_lock(hashtext('promo:' || new.code));
  if tg_table_name = 'promo_codes' then
    if exists (select 1 from public.referral_codes where code = new.code) then
      raise exception 'Mã % đang là mã giới thiệu của một thành viên', new.code;
    end if;
  elsif exists (select 1 from public.promo_codes where code = new.code) then
    raise exception 'Mã % đã có người dùng', new.code;
  end if;
  return new;
end $fn$;
revoke execute on function public.promo_codes_guard() from public, anon, authenticated;
create trigger promo_codes_guard before insert or update of code on public.promo_codes
  for each row execute function public.promo_codes_guard();
create trigger referral_codes_guard before insert or update of code on public.referral_codes
  for each row execute function public.promo_codes_guard();

-- ---------------------------------------------------------------------------
-- Đơn Pro: ghi giá gốc, mức giảm và người giới thiệu. price_vnd vẫn là số tiền phải trả.
-- ---------------------------------------------------------------------------
alter table public.premium_orders
  add column discount_vnd   int not null default 0 check (discount_vnd >= 0),
  add column discount_label text,
  add column code           text,
  add column promo_code_id  bigint references public.promo_codes (id) on delete set null,
  add column referrer_id    uuid references public.profiles (id) on delete set null,
  add column commission_pct int not null default 0 check (commission_pct between 0 and 50);
create index premium_orders_promo_code_id_fk_idx on public.premium_orders (promo_code_id);
create index premium_orders_referrer_id_fk_idx on public.premium_orders (referrer_id);

-- Tính ưu đãi cho một người và một gói. Mã sai hoặc không đủ điều kiện thì báo lỗi.
create or replace function public.premium_discount(p_member uuid, p_plan public.premium_plans, p_code text)
returns table (discount int, label text, promo_id bigint, referrer uuid, commission int)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_code text := nullif(upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), '');
  s public.promo_settings;
  c public.promo_codes;
  ref public.profiles;
  v_expert boolean := coalesce((select expert_title is not null from public.profiles where id = p_member), false);
  v_new boolean := not exists (select 1 from public.premium_orders where member_id = p_member and status = 'paid');
  v_self int := 0;
begin
  select * into s from public.promo_settings;
  discount := 0;
  commission := 0;
  if v_code is not null then
    select * into c from public.promo_codes where code = v_code;
    if found then
      if not c.active or c.ends_at <= now() then
        raise exception 'Mã % đã hết hạn', v_code;
      elsif c.starts_at > now() then
        raise exception 'Mã % chưa tới ngày áp dụng', v_code;
      elsif c.plan_ids is not null and not p_plan.id = any (c.plan_ids) then
        raise exception 'Mã % không áp dụng cho gói này', v_code;
      elsif c.audience = 'new' and not v_new then
        raise exception 'Mã % chỉ dành cho lần mua Pro đầu tiên', v_code;
      elsif c.audience = 'expert' and not v_expert then
        raise exception 'Mã % chỉ dành cho chuyên gia', v_code;
      -- Đơn chờ trả tiền giữ lượt trong 3 ngày
      elsif c.max_uses <= (select count(*) from public.premium_orders o where o.promo_code_id = c.id
                             and (o.status = 'paid' or o.status = 'pending' and o.created_at > now() - interval '3 days')) then
        raise exception 'Mã % đã hết lượt dùng', v_code;
      elsif c.per_member <= (select count(*) from public.premium_orders o where o.promo_code_id = c.id
                               and o.member_id = p_member and o.status = 'paid') then
        raise exception 'Bạn đã dùng hết lượt của mã %', v_code;
      elsif c.per_member <= (select count(*) from public.premium_orders o where o.promo_code_id = c.id
                               and o.member_id = p_member and o.status in ('paid', 'pending') and o.plan_id <> p_plan.id) then
        raise exception 'Mã % đang nằm ở một đơn chờ của bạn. Hãy huỷ đơn đó trước', v_code;
      end if;
      discount := least(coalesce(c.amount_vnd, floor(p_plan.price_vnd::numeric * c.percent / 100)::int), coalesce(c.max_discount_vnd, 2147483647));
      label := 'Mã ' || v_code;
      promo_id := c.id;
    else
      select p.* into ref from public.referral_codes r join public.profiles p on p.id = r.member_id where r.code = v_code;
      if not found or not s.referral_enabled then
        raise exception 'Không có mã %', v_code;
      elsif ref.id = p_member then
        raise exception 'Bạn không dùng được mã giới thiệu của chính mình';
      elsif not v_new then
        raise exception 'Mã giới thiệu chỉ dành cho lần mua Pro đầu tiên';
      end if;
      discount := floor(p_plan.price_vnd::numeric * s.referee_discount_pct / 100)::int;
      label := 'Mã giới thiệu ' || v_code;
      referrer := ref.id;
      commission := greatest(s.member_commission_pct,
        case when ref.expert_title is not null then s.expert_commission_pct end,
        case when ref.role in ('moderator', 'admin') then s.staff_commission_pct end);
    end if;
  end if;
  if v_expert and s.referral_enabled then
    v_self := floor(p_plan.price_vnd::numeric * s.expert_discount_pct / 100)::int;
    if v_self > discount then
      -- Ưu đãi chuyên gia lợi hơn: không tính vào lượt dùng của mã giảm giá, người giới thiệu vẫn được ghi nhận
      discount := v_self;
      label := 'Ưu đãi chuyên gia';
      promo_id := null;
    end if;
  end if;
  discount := least(discount, p_plan.price_vnd / 2);
  return next;
end $fn$;
revoke execute on function public.premium_discount(uuid, public.premium_plans, text) from public, anon, authenticated;

-- Giá sau ưu đãi của mọi gói đang bán cho người đang đăng nhập. Mã không dùng được thì error có lý do, giá là giá không mã.
create or replace function public.quote_premium(p_code text default null)
returns table (plan_id text, price_vnd int, discount_vnd int, label text, error text)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  pl public.premium_plans;
  d record;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  for pl in select * from public.premium_plans where active order by position loop
    error := null;
    begin
      select * into d from public.premium_discount(auth.uid(), pl, p_code);
    exception when raise_exception then
      error := sqlerrm;
      select * into d from public.premium_discount(auth.uid(), pl, null);
    end;
    plan_id := pl.id;
    discount_vnd := d.discount;
    price_vnd := pl.price_vnd - d.discount;
    label := d.label;
    return next;
  end loop;
end $fn$;
revoke execute on function public.quote_premium(text) from public, anon;
grant execute on function public.quote_premium(text) to authenticated;

drop function public.create_premium_order(text);
create function public.create_premium_order(p_plan_id text, p_code text default null)
returns public.premium_orders
language plpgsql security definer set search_path = '' as $fn$
declare
  pl public.premium_plans;
  o public.premium_orders;
  d record;
  v_code text := nullif(upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), '');
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để đăng ký premium';
  end if;
  select * into pl from public.premium_plans where id = p_plan_id and active;
  if not found then
    raise exception 'Gói không tồn tại hoặc đã ngừng bán';
  end if;
  -- Đơn chờ của đúng gói và mã này, còn đúng giá thì dùng lại; đơn đã giữ giá nên không xét lại hạn mã
  select * into o from public.premium_orders
   where member_id = auth.uid() and plan_id = pl.id and status = 'pending'
     and price_vnd + discount_vnd = pl.price_vnd and code is not distinct from v_code
     and (v_code is not null or discount_vnd = (select x.discount from public.premium_discount(auth.uid(), pl, null) x))
   order by created_at desc limit 1;
  if found then
    return o;
  end if;
  -- Khoá theo mã rồi mới đếm lượt, để hai người không cùng lấy lượt cuối
  if v_code is not null then
    perform 1 from public.promo_codes where code = v_code for update;
  end if;
  select * into d from public.premium_discount(auth.uid(), pl, v_code);
  insert into public.premium_orders (member_id, plan_id, months, price_vnd, discount_vnd, discount_label, code, promo_code_id, referrer_id, commission_pct)
  values (auth.uid(), pl.id, pl.months, pl.price_vnd - d.discount, d.discount, d.label, v_code, d.promo_id, d.referrer, d.commission)
  returning * into o;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', o.id::text, null, 'pending', auth.uid(), pl.id);
  return o;
end $fn$;
revoke execute on function public.create_premium_order(text, text) from public, anon;
grant execute on function public.create_premium_order(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Hoa hồng và rút tiền
-- ---------------------------------------------------------------------------
create table public.referral_payouts (
  id           bigint generated always as identity primary key,
  member_id    uuid references public.profiles (id) on delete set null,
  amount_vnd   int not null check (amount_vnd > 0),
  bank_name    text check (char_length(bank_name) between 2 and 80),
  account_no   text check (account_no ~ '^[0-9A-Za-z]{5,30}$'),
  account_name text check (char_length(account_name) between 2 and 80),
  status       text not null default 'requested' check (status in ('requested', 'paid', 'rejected')),
  note         text check (char_length(note) <= 300),
  created_at   timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid references public.profiles (id) on delete set null
);
create index referral_payouts_member_idx on public.referral_payouts (member_id, created_at desc);
create index referral_payouts_processed_by_fk_idx on public.referral_payouts (processed_by);
create unique index referral_payouts_one_open on public.referral_payouts (member_id) where status = 'requested';
alter table public.referral_payouts enable row level security;
create policy referral_payouts_read on public.referral_payouts for select to authenticated
  using (member_id = (select auth.uid()) or public.is_admin());
revoke all on public.referral_payouts from public, anon, authenticated;
grant select on public.referral_payouts to authenticated;

create table public.referral_commissions (
  id           bigint generated always as identity primary key,
  referrer_id  uuid references public.profiles (id) on delete set null,
  referee_id   uuid references public.profiles (id) on delete set null,
  order_id     uuid unique references public.premium_orders (id) on delete set null,
  order_code   text not null,
  base_vnd     int not null,
  pct          int not null,
  amount_vnd   int not null check (amount_vnd > 0),
  status       text not null default 'pending' check (status in ('pending', 'paid', 'void')),
  available_at timestamptz not null,
  payout_id    bigint references public.referral_payouts (id) on delete set null,
  void_reason  text check (char_length(void_reason) <= 300),
  created_at   timestamptz not null default now()
);
create index referral_commissions_referrer_idx on public.referral_commissions (referrer_id, created_at desc);
create unique index referral_commissions_referee_idx on public.referral_commissions (referee_id);
create index referral_commissions_payout_idx on public.referral_commissions (payout_id);
alter table public.referral_commissions enable row level security;
create policy referral_commissions_own on public.referral_commissions for select to authenticated
  using (referrer_id = (select auth.uid()));
revoke all on public.referral_commissions from public, anon, authenticated;
-- Người giới thiệu không thấy ai đã mua hay mã đơn của họ
grant select (id, referrer_id, base_vnd, pct, amount_vnd, status, available_at, payout_id, void_reason, created_at)
  on public.referral_commissions to authenticated;

create or replace function public.premium_orders_commission()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_amount int := floor(new.price_vnd::numeric * new.commission_pct / 100)::int;
  v_days int;
  v_id bigint;
begin
  if new.referrer_id = new.confirmed_by and not public.is_sole_admin() then
    raise exception 'Đơn này dùng mã giới thiệu của bạn nên cần người khác trong ban quản trị xác nhận';
  end if;
  if v_amount <= 0 or exists (select 1 from public.premium_orders where member_id = new.member_id and status = 'paid' and id <> new.id) then
    return null;
  end if;
  select hold_days into v_days from public.promo_settings;
  insert into public.referral_commissions (referrer_id, referee_id, order_id, order_code, base_vnd, pct, amount_vnd, available_at)
  values (new.referrer_id, new.member_id, new.id, new.payment_code, new.price_vnd, new.commission_pct, v_amount, now() + make_interval(days => v_days))
  on conflict do nothing returning id into v_id;
  if v_id is not null then
    perform public.notify(new.referrer_id, 'payment', 'Bạn có hoa hồng giới thiệu mới',
      format('%s đ, rút được từ %s.', v_amount, to_char((now() + make_interval(days => v_days)) at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')), '/my/gioi-thieu');
  end if;
  return null;
end $fn$;
revoke execute on function public.premium_orders_commission() from public, anon, authenticated;
create trigger premium_orders_commission after update of status on public.premium_orders
  for each row when (new.status = 'paid' and old.status <> 'paid' and new.referrer_id is not null)
  execute function public.premium_orders_commission();

-- Xoá tài khoản: giữ số tiền để đối chiếu sổ sách, xoá thông tin ngân hàng, huỷ yêu cầu còn chờ
create or replace function public.referral_payouts_scrub()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.bank_name := null;
  new.account_no := null;
  new.account_name := null;
  if new.status = 'requested' then
    new.status := 'rejected';
    new.note := 'Tài khoản đã xoá';
    new.processed_at := now();
  end if;
  return new;
end $fn$;
revoke execute on function public.referral_payouts_scrub() from public, anon, authenticated;
create trigger referral_payouts_scrub before update of member_id on public.referral_payouts
  for each row when (old.member_id is not null and new.member_id is null) execute function public.referral_payouts_scrub();

-- Mã giới thiệu (tạo lần đầu khi mở trang) và các khoản hoa hồng của tôi
create or replace function public.my_referral()
returns table (code text, commission_pct int, people int, holding_vnd bigint, available_vnd bigint, requested_vnd bigint, paid_vnd bigint)
language plpgsql security definer set search_path = '' as $fn$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  while not exists (select 1 from public.referral_codes where member_id = v_uid) loop
    begin
      insert into public.referral_codes (member_id, code)
      values (v_uid, 'GT' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))) on conflict do nothing;
    exception when raise_exception then
      null; -- trùng mã giảm giá: thử mã khác
    end;
  end loop;
  return query
    select r.code,
      (select greatest(s.member_commission_pct,
          case when p.expert_title is not null then s.expert_commission_pct end,
          case when p.role in ('moderator', 'admin') then s.staff_commission_pct end)
         from public.promo_settings s, public.profiles p where p.id = v_uid),
      c.people, c.holding, c.available, c.requested, c.paid
    from public.referral_codes r,
      (select count(*) filter (where status <> 'void')::int as people,
              coalesce(sum(amount_vnd) filter (where status = 'pending' and payout_id is null and available_at > now()), 0)::bigint as holding,
              coalesce(sum(amount_vnd) filter (where status = 'pending' and payout_id is null and available_at <= now()), 0)::bigint as available,
              coalesce(sum(amount_vnd) filter (where status = 'pending' and payout_id is not null), 0)::bigint as requested,
              coalesce(sum(amount_vnd) filter (where status = 'paid'), 0)::bigint as paid
         from public.referral_commissions where referrer_id = v_uid) c
    where r.member_id = v_uid;
end $fn$;
revoke execute on function public.my_referral() from public, anon;
grant execute on function public.my_referral() to authenticated;

-- Chuyên gia và ban quản trị tự đặt mã dễ nhớ
create or replace function public.set_my_referral_code(p_code text)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
begin
  if not (public.is_expert() or public.is_staff()) then
    raise exception 'Chỉ chuyên gia và ban quản trị tự đặt được mã';
  end if;
  if v_code !~ '^[A-Z0-9]{4,20}$' then
    raise exception 'Mã gồm 4 đến 20 chữ không dấu hoặc số';
  end if;
  insert into public.referral_codes (member_id, code) values (auth.uid(), v_code)
  on conflict (member_id) do update set code = excluded.code;
  return v_code;
exception when unique_violation then
  raise exception 'Mã % đã có người dùng', v_code;
end $fn$;
revoke execute on function public.set_my_referral_code(text) from public, anon;
grant execute on function public.set_my_referral_code(text) to authenticated;

create or replace function public.request_payout(p_bank text, p_account_no text, p_account_name text)
returns bigint language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_ids bigint[];
  v_sum bigint;
  v_min int;
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  perform 1 from public.profiles where id = v_uid for update;
  if exists (select 1 from public.referral_payouts where member_id = v_uid and status = 'requested') then
    raise exception 'Bạn đang có một yêu cầu rút tiền chờ xử lý';
  end if;
  select array_agg(x.id), sum(x.amount_vnd) into v_ids, v_sum from (
    select id, amount_vnd from public.referral_commissions
     where referrer_id = v_uid and status = 'pending' and payout_id is null and available_at <= now() for update) x;
  select min_payout_vnd into v_min from public.promo_settings;
  if coalesce(v_sum, 0) < v_min then
    raise exception 'Cần có ít nhất % đ rút được', v_min;
  end if;
  insert into public.referral_payouts (member_id, amount_vnd, bank_name, account_no, account_name)
  values (v_uid, v_sum, btrim(p_bank), regexp_replace(p_account_no, '[\s.-]', '', 'g'), upper(btrim(p_account_name))) returning id into v_id;
  update public.referral_commissions set payout_id = v_id where id = any (v_ids);
  perform public.notify(a.id, 'payment', 'Yêu cầu rút hoa hồng mới', v_sum || ' đ', '/admin/promotions#rut-tien')
    from public.profiles a where a.role = 'admin';
  return v_id;
exception when check_violation or not_null_violation then
  raise exception 'Thông tin tài khoản nhận tiền chưa đúng';
end $fn$;
revoke execute on function public.request_payout(text, text, text) from public, anon;
grant execute on function public.request_payout(text, text, text) to authenticated;

create or replace function public.process_payout(p_id bigint, p_action text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  w public.referral_payouts;
  v_note text := left(nullif(btrim(p_note), ''), 300);
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xử lý yêu cầu rút tiền';
  end if;
  select * into w from public.referral_payouts where id = p_id for update;
  if not found or w.status <> 'requested' then
    raise exception 'Yêu cầu không còn chờ xử lý';
  end if;
  if w.member_id = auth.uid() and not public.is_sole_admin() then
    raise exception 'Yêu cầu của chính bạn cần quản trị viên khác xử lý';
  end if;
  if p_action = 'rejected' then
    if v_note is null then
      raise exception 'Cần ghi lý do từ chối';
    end if;
    update public.referral_commissions set payout_id = null where payout_id = p_id;
  elsif p_action = 'paid' then
    update public.referral_commissions set status = 'paid' where payout_id = p_id;
  else
    raise exception 'Thao tác không hợp lệ';
  end if;
  update public.referral_payouts set status = p_action, note = v_note, processed_at = now(), processed_by = auth.uid() where id = p_id;
  perform public.notify(w.member_id, 'payment',
    case p_action when 'paid' then 'Đã chuyển hoa hồng ' || w.amount_vnd || ' đ' else 'Yêu cầu rút hoa hồng bị từ chối' end,
    v_note, '/my/gioi-thieu');
end $fn$;
revoke execute on function public.process_payout(bigint, text, text) from public, anon;
grant execute on function public.process_payout(bigint, text, text) to authenticated;

-- Huỷ hoa hồng khi đơn được hoàn tiền hoặc gian lận
create or replace function public.void_commission(p_id bigint, p_reason text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid;
  v_reason text := left(nullif(btrim(p_reason), ''), 300);
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên huỷ hoa hồng';
  end if;
  if v_reason is null then
    raise exception 'Cần ghi lý do huỷ';
  end if;
  update public.referral_commissions set status = 'void', void_reason = v_reason
   where id = p_id and status = 'pending' and payout_id is null returning referrer_id into v_user;
  if not found then
    raise exception 'Hoa hồng này đã trả, đã huỷ hoặc đang nằm trong yêu cầu rút tiền';
  end if;
  perform public.notify(v_user, 'payment', 'Một khoản hoa hồng đã bị huỷ', v_reason, '/my/gioi-thieu');
end $fn$;
revoke execute on function public.void_commission(bigint, text) from public, anon;
grant execute on function public.void_commission(bigint, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Quảng bá và số liệu
-- ---------------------------------------------------------------------------
-- Mã đang được quảng bá, ai cũng thấy
create or replace function public.active_promotions()
returns table (code text, title_vi text, percent int, amount_vnd int, max_discount_vnd int, audience text, ends_at timestamptz)
language sql stable security definer set search_path = '' as $fn$
  select c.code, c.title_vi, c.percent, c.amount_vnd, c.max_discount_vnd, c.audience, c.ends_at
  from public.promo_codes c
  where c.active and c.featured and c.audience <> 'expert' and c.starts_at <= now() and (c.ends_at is null or c.ends_at > now())
    and (c.max_uses is null or c.max_uses > (select count(*) from public.premium_orders o where o.promo_code_id = c.id
           and (o.status = 'paid' or o.status = 'pending' and o.created_at > now() - interval '3 days')))
  order by c.ends_at nulls last, c.id desc limit 3
$fn$;
revoke execute on function public.active_promotions() from public;
grant execute on function public.active_promotions() to anon, authenticated;

create or replace function public.promo_code_stats()
returns table (id bigint, paid int, pending int, revenue_vnd bigint, discount_vnd bigint)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên';
  end if;
  return query select o.promo_code_id, count(*) filter (where o.status = 'paid')::int, count(*) filter (where o.status = 'pending')::int,
      coalesce(sum(o.price_vnd) filter (where o.status = 'paid'), 0)::bigint, coalesce(sum(o.discount_vnd) filter (where o.status = 'paid'), 0)::bigint
    from public.premium_orders o where o.promo_code_id is not null group by o.promo_code_id;
end $fn$;
revoke execute on function public.promo_code_stats() from public, anon;
grant execute on function public.promo_code_stats() to authenticated;

create or replace function public.admin_commissions()
returns table (id bigint, referrer text, referee text, order_code text, base_vnd int, pct int, amount_vnd int, status text,
               available_at timestamptz, in_payout boolean, void_reason text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên';
  end if;
  return query select c.id, a.display_name, b.display_name, c.order_code, c.base_vnd, c.pct, c.amount_vnd, c.status,
      c.available_at, c.payout_id is not null, c.void_reason, c.created_at
    from public.referral_commissions c
    left join public.profiles a on a.id = c.referrer_id left join public.profiles b on b.id = c.referee_id
    order by c.created_at desc limit 100;
end $fn$;
revoke execute on function public.admin_commissions() from public, anon;
grant execute on function public.admin_commissions() to authenticated;
