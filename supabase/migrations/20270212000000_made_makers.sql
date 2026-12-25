-- Đặt làm: khách chọn nơi làm là OpenCosmetic, hoặc một cửa hàng, chuyên gia đã được quản trị viên xác nhận.
--   * made_makers: hồ sơ nơi làm. Cửa hàng, chuyên gia trên trang tự đăng ký rồi chờ xác nhận; quản trị viên cũng thêm được nơi chưa có tài khoản.
--   * Khách luôn trả tiền cho OpenCosmetic. Phần của nơi làm ghi ở made_payouts, quản trị viên chuyển rồi đánh dấu.
--   * Nơi làm chỉ thấy đơn đã trả tiền của mình: công thức cần cân và nơi giao hàng. Không làm được thì trả đơn về cho OpenCosmetic.

-- 1. Nơi làm
alter table public.made_settings
  /* false: OpenCosmetic không tự làm, khách phải chọn cửa hàng hoặc chuyên gia */
  add column self boolean not null default true;

create table public.made_makers (
  id         uuid primary key default gen_random_uuid(),
  /* trống: nơi làm chưa có tài khoản, quản trị viên nhận đơn và gửi hàng giúp */
  user_id    uuid unique references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('shop', 'expert')),
  name       text not null check (char_length(btrim(name)) between 2 and 80),
  intro      text check (char_length(intro) between 2 and 200),
  /* nơi làm và số giấy chứng nhận, hiện cho khách */
  producer   text not null check (char_length(btrim(producer)) between 5 and 300),
  /* điện thoại, Zalo: chỉ quản trị viên và nơi làm đọc được */
  contact    text check (char_length(contact) between 5 and 120),
  /* trống: theo số ngày làm chung */
  lead_days  integer check (lead_days between 1 and 60),
  /* giá so với bảng giá chung, và phần tiền hàng trả cho nơi làm: quản trị viên đặt lúc xác nhận */
  price_pct  integer not null default 100 check (price_pct between 50 and 500),
  share_pct  integer check (share_pct between 0 and 100),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'paused')),
  /* lý do chưa xác nhận hoặc tạm dừng */
  reply      text check (char_length(reply) between 2 and 300),
  /* nơi làm tự tắt khi bận */
  accepting  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint made_makers_approved_has_share check (status <> 'approved' or share_pct is not null)
);
alter table public.made_makers enable row level security;
revoke all on public.made_makers from anon, authenticated;
grant select, insert, update on public.made_makers to authenticated;
create policy made_makers_read on public.made_makers for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy made_makers_insert on public.made_makers for insert to authenticated with check ((select public.is_admin()));
create policy made_makers_update on public.made_makers for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create function public.my_maker_id() returns uuid
language sql stable security definer set search_path = '' as $fn$ select id from public.made_makers where user_id = (select auth.uid()) $fn$;
revoke execute on function public.my_maker_id() from public, anon;
grant execute on function public.my_maker_id() to authenticated;

/* Thành viên này đăng ký được với tư cách nào: cửa hàng (gói Business hoặc cửa hàng đã liên kết), chuyên gia đã có danh hiệu, hoặc chưa được */
create function public.my_maker_kind() returns text
language sql stable security definer set search_path = '' as $fn$
  select case when p.business_until > now() or exists (select 1 from public.suppliers where owner_id = p.id and status = 'visible') then 'shop'
              when p.expert_title is not null then 'expert' end
    from public.profiles p where p.id = (select auth.uid())
$fn$;
revoke execute on function public.my_maker_kind() from public, anon;
grant execute on function public.my_maker_kind() to authenticated;

/* Đăng ký, hoặc sửa hồ sơ. Đổi nơi làm hay giấy chứng nhận thì phải chờ xác nhận lại. */
create function public.apply_made_maker(p_producer text, p_contact text, p_intro text default null, p_lead_days integer default null) returns text
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_kind text := public.my_maker_kind();
  v_was text;
  m public.made_makers;
  a uuid;
begin
  select status into v_was from public.made_makers where user_id = v_uid;
  if v_was is null and v_kind is null then
    raise exception 'Chỉ cửa hàng gói Business hoặc chuyên gia đã có danh hiệu đăng ký được';
  end if;
  if char_length(btrim(coalesce(p_producer, ''))) not between 5 and 300 then
    raise exception 'Hãy ghi nơi làm và số giấy chứng nhận, từ 5 đến 300 ký tự';
  end if;
  if char_length(btrim(coalesce(p_contact, ''))) not between 5 and 120 then
    raise exception 'Hãy ghi số điện thoại hoặc Zalo để ban quản trị liên hệ';
  end if;
  if char_length(btrim(p_intro)) = 1 or char_length(p_intro) > 200 then
    raise exception 'Giới thiệu từ 2 đến 200 ký tự';
  end if;
  if p_lead_days not between 1 and 60 then
    raise exception 'Số ngày làm từ 1 đến 60';
  end if;
  insert into public.made_makers (user_id, kind, name, intro, producer, contact, lead_days)
  select v_uid, v_kind, left(case v_kind when 'shop' then public.shop_name(v_uid) else p.display_name end, 80), nullif(btrim(p_intro), ''), btrim(p_producer), btrim(p_contact), p_lead_days
    from public.profiles p where p.id = v_uid and v_was is null
  union all
  select user_id, kind, name, nullif(btrim(p_intro), ''), btrim(p_producer), btrim(p_contact), p_lead_days from public.made_makers where user_id = v_uid
  on conflict (user_id) do update set
    intro = excluded.intro, contact = excluded.contact, lead_days = excluded.lead_days, producer = excluded.producer, updated_at = now(),
    status = case when made_makers.status = 'paused' or made_makers.status = 'approved' and made_makers.producer = excluded.producer then made_makers.status else 'pending' end,
    reply = case when made_makers.status = 'paused' then made_makers.reply end
  returning * into m;
  if m.status = 'pending' and v_was is distinct from 'pending' then
    for a in select id from public.profiles where role = 'admin' loop
      perform public.notify(a, 'payment', format('%s đăng ký nhận đặt làm', m.name), m.producer, '/admin/dat-lam?muc=noi-lam#noi-' || m.id);
    end loop;
  end if;
  return m.status;
end $fn$;

create function public.set_made_accepting(p_on boolean) returns boolean
language sql security definer set search_path = '' as $fn$
  update public.made_makers set accepting = p_on, updated_at = now() where user_id = (select auth.uid()) returning accepting
$fn$;
revoke execute on function public.apply_made_maker(text, text, text, integer), public.set_made_accepting(boolean) from public, anon;
grant execute on function public.apply_made_maker(text, text, text, integer), public.set_made_accepting(boolean) to authenticated;

create function public.made_makers_news() returns trigger
language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.notify(new.user_id, 'payment', case new.status
      when 'approved' then 'Bạn đã được xác nhận nhận đặt làm'
      when 'declined' then 'Đăng ký nhận đặt làm chưa được xác nhận'
      else 'Ban quản trị tạm dừng nhận đặt làm của bạn' end, coalesce(new.reply, case when new.status = 'approved' then 'Khách đã chọn được bạn ở trang Đặt làm.' end), '/my/nhan-dat-lam');
  return null;
end $fn$;
revoke execute on function public.made_makers_news() from public, anon, authenticated;
create trigger made_makers_news after update of status on public.made_makers
  for each row when (new.status <> old.status and new.status <> 'pending') execute function public.made_makers_news();

-- 2. Đơn có nơi làm
alter table public.kit_orders
  add column maker_id   uuid references public.made_makers (id) on delete set null,
  /* tên lúc đặt, còn lại khi nơi làm xoá tài khoản */
  add column maker_name text,
  add constraint kit_orders_maker_is_made check (maker_id is null or kind = 'made' and payment_method = 'VIETQR');
create index kit_orders_maker_idx on public.kit_orders (maker_id, status) where maker_id is not null;
drop policy kit_orders_read on public.kit_orders;
create policy kit_orders_read on public.kit_orders for select to authenticated using (
  user_id = (select auth.uid()) or (select public.is_admin())
  or maker_id = (select public.my_maker_id()) and paid_at is not null and status <> 'CANCELLED');
drop policy made_order_lines_read on public.made_order_lines;
create policy made_order_lines_read on public.made_order_lines for select to authenticated using (
  (select public.is_admin())
  or exists (select 1 from public.kit_orders o where o.id = order_id and o.maker_id = (select public.my_maker_id()) and o.paid_at is not null and o.status <> 'CANCELLED'));

create table public.made_payouts (
  order_id   uuid primary key references public.kit_orders (id) on delete cascade,
  maker_id   uuid references public.made_makers (id) on delete set null,
  /* phần tiền hàng theo share_pct lúc đặt, cộng phí gửi vì nơi làm tự gửi hàng */
  amount_vnd bigint not null check (amount_vnd >= 0),
  paid_at    timestamptz
);
create index made_payouts_maker_id_fk_idx on public.made_payouts (maker_id);
alter table public.made_payouts enable row level security;
revoke all on public.made_payouts from anon, authenticated;
grant select on public.made_payouts to authenticated;
create policy made_payouts_read on public.made_payouts for select to authenticated using (
  (select public.is_admin())
  or maker_id = (select public.my_maker_id()) and exists (select 1 from public.kit_orders o where o.id = order_id and o.maker_id = (select public.my_maker_id())));

/* Ghi nơi làm của đơn và phần tiền trả cho nơi làm đó */
create function public.made_assign(p_order public.kit_orders, p_maker public.made_makers) returns public.kit_orders
language plpgsql security definer set search_path = '' as $fn$
begin
  delete from public.made_payouts where order_id = p_order.id;
  if p_maker.id is not null then
    insert into public.made_payouts (order_id, maker_id, amount_vnd)
    values (p_order.id, p_maker.id, round(p_order.goods_total_vnd * p_maker.share_pct / 100.0) + p_order.ship_fee_vnd);
  end if;
  update public.kit_orders set maker_id = p_maker.id, maker_name = p_maker.name, updated_at = now() where id = p_order.id returning * into p_order;
  return p_order;
end $fn$;

/* Báo nơi làm khi đơn trả tiền xong, đổi nơi làm, bị huỷ hoặc hoàn tất. Đơn huỷ thì không còn khoản phải trả. */
create function public.kit_orders_maker_news() returns trigger
language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid := (select user_id from public.made_makers where id = new.maker_id);
  v_link text := '/my/nhan-dat-lam#don-' || new.id;
  a uuid;
begin
  if new.maker_id is distinct from old.maker_id and old.status = 'PAID' then
    perform public.notify((select user_id from public.made_makers where id = old.maker_id), 'payment', format('Đơn đặt làm %s đã chuyển cho nơi khác', new.payment_code), new.recipe_title, '/my/nhan-dat-lam');
  end if;
  if new.maker_id is null then
    return null;
  end if;
  if new.status = 'PAID' then
    perform public.notify(v_user, 'payment', format('Đơn đặt làm %s cần bạn làm', new.payment_code), format('%s, %s × %s g', new.recipe_title, new.quantity, trim_scale(new.batch_size_gram)), v_link);
  elsif new.status = 'COMPLETED' then
    perform public.notify(v_user, 'payment', format('Khách đã nhận đơn đặt làm %s', new.payment_code), 'Ban quản trị sẽ chuyển phần tiền của bạn.', v_link);
    for a in select id from public.profiles where role = 'admin' loop
      perform public.notify(a, 'payment', format('Đơn đặt làm %s hoàn tất, cần trả tiền %s', new.payment_code, new.maker_name), new.recipe_title, '/admin/dat-lam?muc=noi-lam#tra-tien');
    end loop;
  elsif new.status = 'CANCELLED' then
    delete from public.made_payouts where order_id = new.id and paid_at is null;
    if old.status <> 'PENDING_PAYMENT' then
      perform public.notify(v_user, 'payment', format('Đơn đặt làm %s đã huỷ', new.payment_code), new.recipe_title || '. Bạn không cần làm đơn này nữa.', '/my/nhan-dat-lam');
    end if;
  end if;
  return null;
end $fn$;
revoke execute on function public.made_assign(public.kit_orders, public.made_makers), public.kit_orders_maker_news() from public, anon, authenticated;
create trigger kit_orders_maker_news after update of status, maker_id on public.kit_orders
  for each row when ((new.maker_id is not null or old.maker_id is not null) and (new.status, new.maker_id) is distinct from (old.status, old.maker_id)) execute function public.kit_orders_maker_news();

-- 3. Báo giá và đặt làm
/* Giá một sản phẩm: 50 g đầu cộng từng bậc 50 g, nhân theo mức giá của nơi làm rồi làm tròn tới nghìn đồng */
create function public.made_unit_price(p_base bigint, p_step bigint, p_gram integer, p_pct integer) returns bigint
language sql immutable set search_path = '' as $fn$
  select case when p_pct = 100 then v else round(v * p_pct / 100.0, -3)::bigint end from (select p_base + (p_gram / 50 - 1) * p_step as v) x
$fn$;

/* Các nơi làm khách chọn được. Không trả về liên hệ và phần tiền của nơi làm. */
create function public.made_maker_cards() returns jsonb
language sql stable security definer set search_path = '' as $fn$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'user_id', m.user_id, 'kind', m.kind, 'name', m.name, 'title', p.expert_title, 'intro', m.intro, 'producer', m.producer,
           'lead_days', m.lead_days, 'price_pct', m.price_pct, 'done', x.done, 'rating', x.rating) order by m.kind desc, x.done desc, m.created_at), '[]')
    from public.made_makers m
    left join public.profiles p on p.id = m.user_id
    left join lateral (select count(*) filter (where o.status = 'COMPLETED') as done, round(avg(o.rating), 1) as rating from public.kit_orders o where o.maker_id = m.id) x on true
   -- Nơi làm không tự đặt đơn cho mình
   where m.status = 'approved' and m.accepting and m.user_id is distinct from (select auth.uid())
$fn$;
revoke execute on function public.made_unit_price(bigint, bigint, integer, integer), public.made_maker_cards() from public, anon, authenticated;

create or replace function public.made_quote(p_recipe_id text, p_formula jsonb default null, p_type text default null, p_title text default null, p_level text default null)
returns jsonb language sql stable security definer set search_path = '' as $fn$
  select jsonb_build_object('title', m.title, 'difficulty', m.difficulty, 'base_vnd', m.base_vnd, 'step_vnd', m.step_vnd, 'allergens', coalesce(m.allergens, '{}'),
           'blocker', coalesce(m.blocker, case when not s.self and c.makers = '[]' then 'Hiện chưa có nơi nào nhận làm' end),
           'open', s.open, 'allow_cod', s.allow_cod, 'lead_days', s.lead_days, 'max_gram', s.max_gram, 'producer', s.producer, 'self', s.self, 'makers', c.makers,
           'ship_fee_vnd', k.ship_fee_vnd, 'free_ship_from_vnd', k.free_ship_from_vnd, 'vietqr_ship_discount_vnd', k.vietqr_ship_discount_vnd)
    from public.made_source(p_recipe_id, p_formula, p_type, p_title, p_level) m, public.made_settings s, public.kit_settings k, (select public.made_maker_cards() as makers) c
$fn$;

drop function public.create_made_order(text, jsonb, text, text, text, integer, integer, text, text, text, text, text, text, bigint);
create function public.create_made_order(p_recipe_id text, p_formula jsonb, p_type text, p_title text, p_level text, p_gram integer, p_quantity integer,
  p_recipient text, p_phone text, p_province text, p_address text, p_note text, p_payment_method text, p_expected_total_vnd bigint, p_maker uuid default null)
returns public.kit_orders language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  m record;
  s public.made_settings;
  w public.made_makers;
  o public.kit_orders;
  v_phone text := regexp_replace(regexp_replace(coalesce(p_phone, ''), '[\s.()-]', '', 'g'), '^\+?84', '0');
  v_goods bigint;
  v_max integer;
  a uuid;
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để đặt làm';
  end if;
  select * into s from public.made_settings;
  -- Quản trị viên đặt thử được khi chưa mở cho khách
  if not s.open and not public.is_admin() then
    raise exception 'OpenCosmetic chưa nhận đơn đặt làm';
  end if;
  if p_maker is not null then
    select * into w from public.made_makers where id = p_maker and status = 'approved' and accepting;
    if w.id is null then
      raise exception 'Nơi làm này vừa ngừng nhận đơn. Hãy chọn nơi khác';
    end if;
    if w.user_id = v_uid then
      raise exception 'Đây là hồ sơ nhận đặt làm của bạn. Hãy chọn nơi khác';
    end if;
  elsif not s.self then
    raise exception 'Hãy chọn cửa hàng hoặc chuyên gia làm sản phẩm';
  end if;
  -- Cửa hàng, chuyên gia tự gửi hàng nên OpenCosmetic phải nhận tiền trước
  if p_payment_method is null or p_payment_method not in ('VIETQR', 'COD') or p_payment_method = 'COD' and (not s.allow_cod or p_maker is not null) then
    raise exception 'Đơn đặt làm cần trả trước bằng VietQR';
  end if;
  if p_gram is null or p_gram % 50 <> 0 or p_gram not between 50 and s.max_gram then
    raise exception 'Mỗi sản phẩm từ 50 g đến % g, theo bậc 50 g', s.max_gram;
  end if;
  if p_quantity is null or p_quantity not between 1 and 20 then
    raise exception 'Mỗi đơn từ 1 đến 20 sản phẩm';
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
  select * into m from public.made_source(p_recipe_id, p_formula, p_type, p_title, p_level);
  if m.blocker is not null then
    raise exception '%', m.blocker;
  end if;

  -- Bấm đặt hai lần liền nhau: lượt sau chờ lượt trước rồi mới đếm số đơn. Cùng khoá với create_kit_order().
  perform pg_advisory_xact_lock(hashtextextended('kit_order:' || v_uid, 0));
  select max_open_orders into v_max from public.kit_settings;
  if (select count(*) from public.kit_orders where user_id = v_uid and status = 'PENDING_PAYMENT') >= v_max then
    raise exception 'Bạn đang có % đơn chờ thanh toán. Hãy thanh toán hoặc huỷ bớt trước khi đặt thêm', v_max;
  end if;
  v_goods := public.made_unit_price(m.base_vnd, m.step_vnd, p_gram, coalesce(w.price_pct, 100)) * p_quantity;
  if p_expected_total_vnd is distinct from v_goods + public.kit_ship_fee(v_goods, p_payment_method) then
    raise exception 'Giá đặt làm vừa thay đổi. Hãy xem lại tổng tiền rồi đặt lại';
  end if;

  -- Không giữ hàng trong kho nên không có hạn thanh toán (hold_until trống)
  insert into public.kit_orders (kind, user_id, recipe_id, recipe_title, difficulty, batch_size_gram, quantity, recipient, phone, province, address, note,
                                 goods_total_vnd, ship_fee_vnd, payment_method, payment_code)
  values ('made', v_uid, m.recipe_id, m.title, m.difficulty, p_gram, p_quantity, btrim(p_recipient), v_phone, p_province, btrim(p_address), nullif(left(btrim(p_note), 500), ''),
          v_goods, public.kit_ship_fee(v_goods, p_payment_method), p_payment_method, public.new_payment_code('LAM'))
  returning * into o;
  insert into public.made_order_lines (order_id, position, ingredient_id, name_vi, inci_name, percentage)
  select o.id, row_number() over (order by x.pct desc, x.id), x.id, g.name_vi, g.inci_name, x.pct
    from (select t.ingredient_id as id, sum(t.percentage) as pct from public.kit_formula(m.recipe_id, p_formula) t group by 1) x
    join public.ingredients g on g.id = x.id;
  if w.id is not null then
    o := public.made_assign(o, w);
  end if;

  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', format('Đơn đặt làm mới %s', o.payment_code),
      concat_ws(', ', o.recipe_title, format('%s × %s g', o.quantity, trim_scale(o.batch_size_gram)), o.total_vnd || ' đ', o.payment_method, 'nơi làm: ' || o.maker_name),
      '/admin/don-hang?loai=dat-lam' || case when p_payment_method = 'VIETQR' then '&tt=PENDING_PAYMENT' else '' end || '#don-' || o.id);
  end loop;
  return o;
end $fn$;
revoke execute on function public.create_made_order(text, jsonb, text, text, text, integer, integer, text, text, text, text, text, text, bigint, uuid) from public, anon;
grant execute on function public.create_made_order(text, jsonb, text, text, text, integer, integer, text, text, text, text, text, text, bigint, uuid) to authenticated;

-- 4. Chuyển đơn và trả tiền nơi làm
/* Quản trị viên giao đơn cho nơi khác (p_maker trống: OpenCosmetic làm); nơi làm trả đơn đã nhận về cho OpenCosmetic kèm lý do */
create function public.set_made_maker(p_id uuid, p_maker uuid default null, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $fn$
declare
  o public.kit_orders;
  w public.made_makers;
  v_admin boolean := public.is_admin();
  v_note text := nullif(left(btrim(p_note), 300), '');
  v_from text;
  a uuid;
begin
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null or o.kind <> 'made' or not v_admin and (o.paid_at is null or o.maker_id is distinct from public.my_maker_id() or o.maker_id is null) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status not in ('PENDING_PAYMENT', 'PAID') then
    raise exception 'Đơn đã gửi hoặc đã xong nên không đổi nơi làm được';
  end if;
  if not v_admin and (p_maker is not null or v_note is null) then
    raise exception 'Hãy ghi lý do bạn không làm được đơn này';
  end if;
  if exists (select 1 from public.made_payouts where order_id = o.id and paid_at is not null) then
    raise exception 'Đã trả tiền nơi làm của đơn này nên không đổi được';
  end if;
  if p_maker is not null then
    if o.payment_method <> 'VIETQR' then
      raise exception 'Đơn trả tiền khi nhận chỉ OpenCosmetic làm được';
    end if;
    select * into w from public.made_makers where id = p_maker and status = 'approved';
    if w.id is null then
      raise exception 'Nơi làm này chưa được xác nhận';
    end if;
  end if;
  if o.maker_id is not distinct from w.id then
    return o.maker_name;
  end if;
  v_from := o.maker_name;
  o := public.made_assign(o, w);
  if v_admin then
    perform public.notify(o.user_id, 'payment', format('Đơn đặt làm %s đổi nơi làm', o.payment_code), format('%s làm sản phẩm này, giá không đổi.', coalesce(o.maker_name, 'OpenCosmetic')), '/cua-toi/don-hang/' || o.id);
  else
    for a in select id from public.profiles where role = 'admin' loop
      perform public.notify(a, 'payment', format('%s trả lại đơn đặt làm %s', v_from, o.payment_code), v_note, '/admin/don-hang?loai=dat-lam#don-' || o.id);
    end loop;
  end if;
  return o.maker_name;
end $fn$;

create function public.pay_made_maker(p_id uuid) returns bigint
language plpgsql security definer set search_path = '' as $fn$
declare
  p public.made_payouts;
  o public.kit_orders;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên ghi được khoản đã trả';
  end if;
  select * into o from public.kit_orders where id = p_id;
  if o.status is distinct from 'COMPLETED' then
    raise exception 'Chỉ trả nơi làm khi đơn đã hoàn tất';
  end if;
  update public.made_payouts set paid_at = now() where order_id = p_id and paid_at is null returning * into p;
  if p.order_id is null then
    raise exception 'Khoản này đã trả hoặc không còn';
  end if;
  perform public.notify((select user_id from public.made_makers where id = p.maker_id), 'payment', format('Đã chuyển %s cho đơn đặt làm %s', public.vnd_text(p.amount_vnd), o.payment_code), o.recipe_title, '/my/nhan-dat-lam#don-' || o.id);
  return p.amount_vnd;
end $fn$;
revoke execute on function public.set_made_maker(uuid, uuid, text), public.pay_made_maker(uuid) from public, anon;
grant execute on function public.set_made_maker(uuid, uuid, text), public.pay_made_maker(uuid) to authenticated;

-- 5. Nơi làm báo đã gửi hàng và sửa mã vận đơn của đơn mình làm; lời báo cho quản trị viên nói rõ ai làm. Phần còn lại của ba hàm giữ nguyên.
do $do$
declare
  r record;
  v_def text;
begin
  for r in select * from (values
    ('public.update_kit_order(uuid,text,text,text)', '  v_admin boolean := public.is_admin();', E'  v_admin boolean := public.is_admin();\n  v_maker boolean;'),
    ('public.update_kit_order(uuid,text,text,text)', '  if o.id is null or auth.uid() is null or not (v_admin or o.user_id is not distinct from auth.uid()) then',
     E'  v_maker := o.paid_at is not null and coalesce(o.maker_id = public.my_maker_id(), false);\n  if o.id is null or auth.uid() is null or not (v_admin or v_maker or o.user_id is not distinct from auth.uid()) then'),
    ('public.update_kit_order(uuid,text,text,text)', 'not (p_status = ''COMPLETED'' and o.status = ''SHIPPING'') then', 'not (p_status = ''COMPLETED'' and o.status = ''SHIPPING'' and o.user_id is not distinct from auth.uid()) and not (v_maker and p_status = ''SHIPPING'') then'),
    ('public.update_kit_order(uuid,text,text,text)', 'tracking_code = case when v_admin then', 'tracking_code = case when v_admin or v_maker then'),
    ('public.update_kit_order(uuid,text,text,text)', 'carrier = case when v_admin then', 'carrier = case when v_admin or v_maker then'),
    ('public.set_kit_tracking(uuid,text,text)', '  if not public.is_admin() then', '  if not public.is_admin() and not exists (select 1 from public.kit_orders k where k.id = p_id and k.maker_id = public.my_maker_id() and k.paid_at is not null) then'),
    ('public.sepay_apply(jsonb)', 'case when k.kind = ''made'' then ''làm hàng'' else', 'case when k.maker_id is not null then k.maker_name || '' làm'' when k.kind = ''made'' then ''làm hàng'' else')) v(fn, was, now)
  loop
    v_def := pg_get_functiondef(r.fn::regprocedure);
    if position(r.was in v_def) = 0 then
      raise exception 'Không thấy đoạn cần sửa trong %: %', r.fn, r.was;
    end if;
    execute replace(v_def, r.was, r.now);
  end loop;
end $do$;

/* Nơi làm còn đơn phải làm thì chưa xoá tài khoản được */
do $do$
declare
  v_def text := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  v_at text := '  -- Công thức chưa chia sẻ công khai là dữ liệu riêng: xoá hẳn';
begin
  if position(v_at in v_def) = 0 then
    raise exception 'delete_my_account() đã khác bản đang có';
  end if;
  execute replace(v_def, v_at, $new$  if exists (select 1 from public.kit_orders where maker_id = public.my_maker_id() and status in ('PAID', 'SHIPPING')) then
    raise exception 'Bạn còn đơn đặt làm đang nhận. Hãy gửi hàng hoặc trả đơn về cho OpenCosmetic trước khi xoá tài khoản';
  end if;

$new$ || v_at);
end $do$;

notify pgrst, 'reload schema';
