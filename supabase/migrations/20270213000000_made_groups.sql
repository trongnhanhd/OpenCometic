-- Đặt làm chung: nhiều người cùng đặt một công thức ở một nơi làm. Đợt gom 24 giờ từ người đầu tiên rồi khoá.
--   * Lúc khoá, giá của cả mẻ (50 g đầu cộng từng bậc 50 g) chia theo khối lượng mỗi người đặt, không bao giờ cao hơn giá đặt riêng.
--   * Khoá xong mỗi người có một đơn VietQR như đơn đặt làm thường, trả trong 24 giờ; quá hạn thì đơn tự huỷ, giá của người khác giữ nguyên.
--   * Tên, địa chỉ của người tham gia chỉ người đó và quản trị viên đọc được, và xoá khỏi đợt sau khi khoá.

-- 1. Cài đặt, đợt và người tham gia
alter table public.made_settings
  add column groups          boolean not null default true,
  add column group_hours     integer not null default 24 check (group_hours between 1 and 168),
  add column group_pay_hours integer not null default 24 check (group_pay_hours between 1 and 168);

create table public.made_groups (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  text not null references public.recipes (id) on delete cascade,
  maker_id   uuid references public.made_makers (id) on delete set null,
  /* nơi làm lúc mở đợt, còn lại khi nơi làm xoá tài khoản; toàn số 0 là OpenCosmetic */
  maker_key  uuid not null default '00000000-0000-0000-0000-000000000000',
  /* giá giữ như lúc mở đợt */
  base_vnd   bigint not null check (base_vnd > 0),
  step_vnd   bigint not null check (step_vnd >= 0),
  price_pct  integer not null default 100,
  status     text not null default 'open' check (status in ('open', 'locked', 'cancelled')),
  closes_at  timestamptz not null,
  /* chốt lúc khoá */
  people     integer,
  total_gram integer,
  pay_by     timestamptz,
  created_at timestamptz not null default now(),
  constraint made_groups_locked_has_total check (status <> 'locked' or people > 0 and total_gram > 0 and pay_by is not null)
);
create unique index made_groups_one_open on public.made_groups (recipe_id, maker_key) where status = 'open';
create index made_groups_closes_idx on public.made_groups (closes_at) where status = 'open';
create index made_groups_maker_id_fk_idx on public.made_groups (maker_id);
alter table public.made_groups enable row level security;
revoke all on public.made_groups from anon, authenticated;
-- Không có dữ liệu cá nhân: số người và khối lượng cả đợt
grant select on public.made_groups to authenticated;
create policy made_groups_read on public.made_groups for select to authenticated using (true);

create table public.made_group_joins (
  group_id   uuid not null references public.made_groups (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  gram       integer not null check (gram between 50 and 5000 and gram % 50 = 0),
  quantity   integer not null check (quantity between 1 and 5),
  recipient  text not null check (char_length(recipient) between 2 and 80),
  phone      text not null check (phone ~ '^0([35789][0-9]{8}|2[0-9]{9})$'),
  province   text not null references public.vn_provinces (code),
  address    text not null check (char_length(address) between 5 and 300),
  note       text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index made_group_joins_user_id_fk_idx on public.made_group_joins (user_id);
create index made_group_joins_province_fk_idx on public.made_group_joins (province);
alter table public.made_group_joins enable row level security;
revoke all on public.made_group_joins from anon, authenticated;
grant select on public.made_group_joins to authenticated;
create policy made_group_joins_read on public.made_group_joins for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

alter table public.kit_orders
  add column group_id uuid references public.made_groups (id) on delete set null,
  add constraint kit_orders_group_is_made check (group_id is null or kind = 'made');
create index kit_orders_group_id_fk_idx on public.kit_orders (group_id) where group_id is not null;

-- 2. Chia giá
/* Phần tiền hàng của một người: giá cả mẻ chia theo khối lượng, làm tròn tới nghìn đồng. Một mình thì như đặt riêng. */
create function public.made_group_share(p_base bigint, p_step bigint, p_pct integer, p_people integer, p_total integer, p_gram integer, p_quantity integer) returns bigint
language sql immutable set search_path = '' as $fn$
  select greatest(1000, case when p_people < 2 then solo
           else least(solo, round((p_base + (p_total / 50 - 1) * p_step) * p_pct / 100.0 * (p_gram * p_quantity) / p_total, -3)::bigint) end)
    from (select public.made_unit_price(p_base, p_step, p_gram, p_pct) * p_quantity as solo) x
$fn$;
revoke execute on function public.made_group_share(bigint, bigint, integer, integer, integer, integer, integer) from public, anon, authenticated;

/* Các đợt đang gom, kèm phần của người xem. Không trả về ai đang tham gia. */
create function public.made_group_cards(p_recipe_id text default null, p_maker uuid default null, p_mine boolean default false) returns jsonb
language sql stable security definer set search_path = '' as $fn$
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'closes_at', g.closes_at, 'base_vnd', g.base_vnd, 'step_vnd', g.step_vnd, 'price_pct', g.price_pct,
           'people', x.people, 'total_gram', x.total_gram, 'recipe', jsonb_build_object('slug', r.slug, 'title', r.title_vi, 'difficulty', r.difficulty),
           'maker', case when m.id is not null then jsonb_build_object('id', m.id, 'user_id', m.user_id, 'kind', m.kind, 'name', m.name) end,
           'mine', (select jsonb_build_object('gram', j.gram, 'quantity', j.quantity) from public.made_group_joins j where j.group_id = g.id and j.user_id = (select auth.uid()))) order by g.closes_at), '[]')
    from public.made_groups g
    join public.recipes r on r.id = g.recipe_id and r.status = 'published'
    left join public.made_makers m on m.id = g.maker_id
    cross join lateral (select count(*)::int as people, sum(j.gram * j.quantity)::int as total_gram from public.made_group_joins j where j.group_id = g.id) x
   where g.status = 'open' and g.closes_at > now() and x.people > 0
     and (p_recipe_id is null or g.recipe_id = p_recipe_id) and (p_maker is null or g.maker_id = p_maker)
     and (not p_mine or exists (select 1 from public.made_group_joins j where j.group_id = g.id and j.user_id = (select auth.uid())))
     and exists (select 1 from public.made_settings where open or public.is_admin())
$fn$;
revoke execute on function public.made_group_cards(text, uuid, boolean) from public;
grant execute on function public.made_group_cards(text, uuid, boolean) to anon, authenticated;

create or replace function public.made_quote(p_recipe_id text, p_formula jsonb default null, p_type text default null, p_title text default null, p_level text default null)
returns jsonb language sql stable security definer set search_path = '' as $fn$
  select jsonb_build_object('title', m.title, 'difficulty', m.difficulty, 'base_vnd', m.base_vnd, 'step_vnd', m.step_vnd, 'allergens', coalesce(m.allergens, '{}'),
           'blocker', coalesce(m.blocker, case when not s.self and c.makers = '[]' then 'Hiện chưa có nơi nào nhận làm' end),
           'open', s.open, 'allow_cod', s.allow_cod, 'lead_days', s.lead_days, 'max_gram', s.max_gram, 'producer', s.producer, 'self', s.self, 'makers', c.makers,
           'ship_fee_vnd', k.ship_fee_vnd, 'free_ship_from_vnd', k.free_ship_from_vnd, 'vietqr_ship_discount_vnd', k.vietqr_ship_discount_vnd,
           -- Chỉ công thức đã đăng cho mọi người mới gom được nhiều người
           'group_hours', case when g.ok then s.group_hours end, 'group_pay_hours', s.group_pay_hours, 'groups', case when g.ok then public.made_group_cards(m.recipe_id) else '[]' end)
    from public.made_source(p_recipe_id, p_formula, p_type, p_title, p_level) m, public.made_settings s, public.kit_settings k, (select public.made_maker_cards() as makers) c,
         lateral (select s.groups and p_formula is null and exists (select 1 from public.recipes r where r.id = m.recipe_id and r.status = 'published' and r.exclusive_for is null) as ok) g
$fn$;

-- 3. Khoá đơn
create function public.lock_made_group(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  g public.made_groups;
  s public.made_settings;
  w public.made_makers;
  o public.kit_orders;
  j public.made_group_joins;
  m record;
  v_why text;
  v_people integer;
  v_total integer;
  v_goods bigint;
  a uuid;
begin
  select * into g from public.made_groups where id = p_id and status = 'open' for update;
  if g.id is null then
    return;
  end if;
  select count(*), sum(gram * quantity) into v_people, v_total from public.made_group_joins where group_id = g.id;
  if v_people = 0 then
    delete from public.made_groups where id = g.id;
    return;
  end if;
  begin
    select * into m from public.made_source(g.recipe_id, null, null, null, null);
    v_why := m.blocker;
  exception when others then
    v_why := 'Công thức không còn được đăng';
  end;
  if v_why is not null then
    for j in select * from public.made_group_joins where group_id = g.id loop
      perform public.notify(j.user_id, 'payment', 'Đợt đặt chung đã huỷ, bạn không phải trả tiền', v_why || '.', '/dat-lam-chung');
    end loop;
    delete from public.made_group_joins where group_id = g.id;
    update public.made_groups set status = 'cancelled' where id = g.id;
    return;
  end if;

  select * into s from public.made_settings;
  -- Nơi làm vừa bị dừng hoặc xoá tài khoản: đơn về OpenCosmetic, giá không đổi
  select * into w from public.made_makers where id = g.maker_id and status = 'approved';
  update public.made_groups set status = 'locked', people = v_people, total_gram = v_total, pay_by = now() + make_interval(hours => s.group_pay_hours) where id = g.id returning * into g;
  for j in select * from public.made_group_joins where group_id = g.id order by created_at loop
    v_goods := public.made_group_share(g.base_vnd, g.step_vnd, g.price_pct, v_people, v_total, j.gram, j.quantity);
    insert into public.kit_orders (kind, user_id, recipe_id, recipe_title, difficulty, batch_size_gram, quantity, recipient, phone, province, address, note,
                                   goods_total_vnd, ship_fee_vnd, payment_method, payment_code, hold_until, group_id)
    values ('made', j.user_id, g.recipe_id, m.title, m.difficulty, j.gram, j.quantity, j.recipient, j.phone, j.province, j.address, j.note,
            v_goods, public.kit_ship_fee(v_goods, 'VIETQR'), 'VIETQR', public.new_payment_code('LAM'), g.pay_by, g.id)
    returning * into o;
    insert into public.made_order_lines (order_id, position, ingredient_id, name_vi, inci_name, percentage)
    select o.id, row_number() over (order by x.pct desc, x.id), x.id, i.name_vi, i.inci_name, x.pct
      from (select t.ingredient_id as id, sum(t.percentage) as pct from public.kit_formula(g.recipe_id, null) t group by 1) x
      join public.ingredients i on i.id = x.id;
    if w.id is not null then
      perform public.made_assign(o, w);
    end if;
    perform public.notify(j.user_id, 'payment', format('Đợt đặt chung đã khoá, bạn trả %s', public.vnd_text(o.total_vnd)),
      format('%s. %s, tổng %s g. Trả trước %s, quá hạn thì đơn tự huỷ.', o.recipe_title, case when v_people = 1 then 'Không có ai đặt cùng nên giá như đặt riêng' else v_people || ' người đặt cùng' end, v_total,
             to_char(g.pay_by at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI "ngày" DD/MM')), '/cua-toi/don-hang/' || o.id);
  end loop;
  -- Địa chỉ đã nằm trong đơn
  delete from public.made_group_joins where group_id = g.id;

  perform public.notify(w.user_id, 'payment', format('Đợt đặt chung %s đã khoá: %s người, %s g', m.title, v_people, v_total), 'Đơn hiện ở trang Nhận đặt làm khi khách trả tiền.', '/my/nhan-dat-lam');
  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đợt đặt chung %s đã khoá: %s người, %s g', m.title, v_people, v_total), 'Nơi làm: ' || coalesce(w.name, 'OpenCosmetic'), '/admin/don-hang?loai=dat-lam&tt=PENDING_PAYMENT');
  end loop;
end $fn$;

/* Khoá các đợt tới giờ và huỷ đơn đặt chung quá hạn trả tiền. Chạy lại bao nhiêu lần cũng được. */
create function public.run_made_groups() returns integer
language plpgsql security definer set search_path = '' as $fn$
declare
  v_id uuid;
  v_n integer := 0;
  v_claims text := coalesce(current_setting('request.jwt.claims', true), '');
begin
  -- Làm thay cho hệ thống: người bấm cũng phải nhận được thông báo của mình
  perform set_config('request.jwt.claims', '', true);
  for v_id in select id from public.made_groups where status = 'open' and closes_at <= now() order by closes_at for update skip locked loop
    perform public.lock_made_group(v_id);
    v_n := v_n + 1;
  end loop;
  -- Chừa một giờ cho giao dịch về chậm; đơn đã trả một phần hoặc đang chờ duyệt biên lai thì để quản trị viên xem
  for v_id in
    select o.id from public.kit_orders o
     where o.group_id is not null and o.status = 'PENDING_PAYMENT' and o.hold_until < now() - interval '1 hour'
       and not exists (select 1 from public.payment_receipts r where r.kit_order_id = o.id and r.status = 'pending')
       and not exists (select 1 from public.bank_transactions b where b.kit_order_id = o.id)
     for update skip locked
  loop
    update public.kit_orders set status = 'CANCELLED', cancelled_at = now(), hold_until = null, updated_at = now() where id = v_id;
    perform public.notify(o.user_id, 'payment', format('Đơn đặt chung %s đã huỷ vì quá hạn trả tiền', o.payment_code), o.recipe_title || '. Bạn đừng chuyển tiền cho mã này nữa.', '/cua-toi/don-hang/' || o.id)
      from public.kit_orders o where o.id = v_id;
    v_n := v_n + 1;
  end loop;
  perform set_config('request.jwt.claims', v_claims, true);
  return v_n;
end $fn$;
revoke execute on function public.lock_made_group(uuid), public.run_made_groups() from public, anon, authenticated;
-- Trang gọi khi đồng hồ về 0 để người đang xem thấy kết quả ngay
grant execute on function public.run_made_groups() to authenticated;

-- 4. Tham gia và rời đợt
/* Vào đợt đang gom của công thức ở nơi làm này; chưa có thì mở đợt mới. Gọi lại để đổi khối lượng hoặc địa chỉ. */
create function public.join_made_group(p_recipe_id text, p_gram integer, p_quantity integer, p_recipient text, p_phone text, p_province text, p_address text,
  p_note text default null, p_maker uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_key uuid := coalesce(p_maker, '00000000-0000-0000-0000-000000000000');
  v_phone text := regexp_replace(regexp_replace(coalesce(p_phone, ''), '[\s.()-]', '', 'g'), '^\+?84', '0');
  s public.made_settings;
  w public.made_makers;
  m record;
  g public.made_groups;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để đặt làm';
  end if;
  select * into s from public.made_settings;
  if not s.groups or not s.open and not public.is_admin() then
    raise exception 'OpenCosmetic chưa nhận đơn đặt chung';
  end if;
  if p_gram is null or p_gram % 50 <> 0 or p_gram not between 50 and s.max_gram then
    raise exception 'Mỗi sản phẩm từ 50 g đến % g, theo bậc 50 g', s.max_gram;
  end if;
  if p_quantity is null or p_quantity not between 1 and 5 then
    raise exception 'Đặt chung mỗi người từ 1 đến 5 sản phẩm';
  end if;
  if char_length(btrim(coalesce(p_recipient, ''))) not between 2 and 80 then
    raise exception 'Tên người nhận dài từ 2 đến 80 ký tự';
  end if;
  if v_phone !~ '^0([35789][0-9]{8}|2[0-9]{9})$' then
    raise exception 'Số điện thoại Việt Nam chưa đúng';
  end if;
  if char_length(btrim(coalesce(p_address, ''))) not between 5 and 300 or not exists (select 1 from public.vn_provinces where code = p_province) then
    raise exception 'Cần chọn tỉnh, thành và ghi địa chỉ giao hàng ở Việt Nam';
  end if;
  if not exists (select 1 from public.recipes where id = p_recipe_id and status = 'published' and exclusive_for is null) then
    raise exception 'Chỉ công thức đã đăng mới đặt chung được';
  end if;
  -- Khối lượng của người bỏ ngang làm giá của người khác thấp đi, nên bỏ hai lần thì tạm chỉ đặt riêng
  if (select count(*) from public.kit_orders o join public.made_groups x on x.id = o.group_id
       where o.user_id = v_uid and o.status = 'CANCELLED' and o.paid_at is null and x.people > 1 and o.created_at > now() - interval '30 days') >= 2 then
    raise exception 'Bạn đã bỏ hai đơn đặt chung trong 30 ngày qua. Bạn vẫn đặt riêng được';
  end if;

  -- Hai người cùng mở một đợt, hoặc vào đúng lúc khoá: xếp hàng
  perform pg_advisory_xact_lock(hashtextextended('made_group:' || p_recipe_id || v_key, 0));
  select * into g from public.made_groups where recipe_id = p_recipe_id and maker_key = v_key and status = 'open' for update;
  if g.closes_at <= now() then
    perform public.run_made_groups();
    g := null;
  end if;
  if g.id is null then
    if p_maker is not null then
      select * into w from public.made_makers where id = p_maker and status = 'approved' and accepting;
      if w.id is null then
        raise exception 'Nơi làm này vừa ngừng nhận đơn. Hãy chọn nơi khác';
      end if;
    elsif not s.self then
      raise exception 'Hãy chọn cửa hàng hoặc chuyên gia làm sản phẩm';
    end if;
    select * into m from public.made_source(p_recipe_id, null, null, null, null);
    if m.blocker is not null then
      raise exception '%', m.blocker;
    end if;
    insert into public.made_groups (recipe_id, maker_id, maker_key, base_vnd, step_vnd, price_pct, closes_at)
    values (p_recipe_id, p_maker, v_key, m.base_vnd, m.step_vnd, coalesce(w.price_pct, 100), now() + make_interval(hours => s.group_hours))
    returning * into g;
  end if;
  if exists (select 1 from public.made_makers where id = p_maker and user_id = v_uid) then
    raise exception 'Đây là hồ sơ nhận đặt làm của bạn. Hãy chọn nơi khác';
  end if;
  insert into public.made_group_joins (group_id, user_id, gram, quantity, recipient, phone, province, address, note)
  values (g.id, v_uid, p_gram, p_quantity, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''))
  on conflict (group_id, user_id) do update set gram = excluded.gram, quantity = excluded.quantity, recipient = excluded.recipient, phone = excluded.phone,
    province = excluded.province, address = excluded.address, note = excluded.note;
  return g.id;
end $fn$;

/* Rời đợt khi chưa khoá. Người cuối cùng rời thì đợt mất, lần sau đếm lại từ đầu. */
create function public.leave_made_group(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  g public.made_groups;
begin
  select * into g from public.made_groups where id = p_id for update;
  if g.id is null or g.status <> 'open' or g.closes_at <= now() then
    raise exception 'Đợt này đã khoá nên không rời được';
  end if;
  delete from public.made_group_joins where group_id = g.id and user_id = auth.uid();
  if not found then
    raise exception 'Bạn không ở trong đợt này';
  end if;
  delete from public.made_groups where id = g.id and not exists (select 1 from public.made_group_joins where group_id = g.id);
end $fn$;
revoke execute on function public.join_made_group(text, integer, integer, text, text, text, text, text, uuid), public.leave_made_group(uuid) from public, anon;
grant execute on function public.join_made_group(text, integer, integer, text, text, text, text, text, uuid), public.leave_made_group(uuid) to authenticated;

-- 5. Tự khoá mỗi 5 phút. Máy chạy thử không có pg_cron thì bỏ qua; khi đó đợt vẫn khoá lúc có người mở trang.
do $do$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('made-groups', '*/5 * * * *', 'select public.run_made_groups()');
  end if;
end $do$;

notify pgrst, 'reload schema';
