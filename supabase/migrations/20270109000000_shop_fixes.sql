-- Sửa lỗi và bổ sung quy trình cho cửa hàng Business, tiếp thị liên kết.
--   * Người mua không xoá được đơn đã xác nhận (trước đây xoá đơn là dùng lại được mã một lượt và mất dấu đơn).
--   * Người tiếp thị xoá được tài khoản khi đã có đơn (trước đây trigger của đơn chặn).
--   * Bộ kit đã có đơn thì chỉ tạm dừng, không xoá. Cửa hàng còn nợ hoa hồng thì chưa xoá được tài khoản.
--   * Thêm trạng thái "hoàn hàng": huỷ hoa hồng chưa trả, trả lại lượt mã. Người mua quên bấm nhận thì sau 7 ngày cửa hàng đánh dấu giao xong được.
--   * Khuyến mãi cho riêng một bộ kit; sửa được tên, hạn, số lượt, đơn tối thiểu sau khi tạo.
--   * Nhắc hoa hồng tới hạn, khoản chờ xác nhận, gói sắp hết hạn. Tự mở liên kết của mình không tính lượt.

drop policy kit_requests_delete on public.kit_requests;
create policy kit_requests_delete on public.kit_requests for delete to authenticated
  using (user_id = (select auth.uid()) and status in ('pending', 'withdrawn', 'declined'));

alter table public.kit_requests drop constraint kit_requests_status_check;
alter table public.kit_requests add constraint kit_requests_status_check
  check (status in ('pending', 'accepted', 'shipped', 'received', 'declined', 'withdrawn', 'returned'));

create or replace function public.kit_requests_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  k public.recipe_kits;
begin
  select * into k from public.recipe_kits where id = coalesce(new.kit_id, old.kit_id);
  new.message := nullif(btrim(new.message), '');
  new.contact := nullif(btrim(new.contact), '');
  new.seller_reply := nullif(btrim(new.seller_reply), '');
  new.recipient := nullif(btrim(new.recipient), '');
  new.phone := nullif(btrim(new.phone), '');
  new.address := nullif(btrim(new.address), '');
  new.tracking_code := nullif(btrim(new.tracking_code), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'pending';
    new.seller_reply := null;
    new.tracking_code := null;
    new.shipped_at := null;
    new.received_at := null;
    -- Giá chốt theo lúc đặt, người bán sửa giá sau không ảnh hưởng đơn
    new.unit_price_vnd := k.price_vnd;
    new.ship_fee_vnd := k.ship_fee_vnd;
    if k.status <> 'open' or not public.user_has_pro(k.seller_id) then
      raise exception 'Bộ kit này không còn nhận đặt';
    end if;
    if k.seller_id = auth.uid() then
      raise exception 'Không đặt bộ kit của chính bạn';
    end if;
    if new.recipient is null or new.phone is null or new.province is null or new.address is null then
      raise exception 'Cần tên người nhận, số điện thoại, tỉnh và địa chỉ giao hàng';
    end if;
    if new.payment is null or not (new.payment = any (k.pay_methods)) then
      raise exception 'Người bán không nhận cách thanh toán này';
    end if;
    if not k.ships_nationwide and new.province <> k.province then
      raise exception 'Bộ kit này chỉ giao trong tỉnh của người bán';
    end if;
    if (select count(*) from public.kit_requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Bạn đã đặt 20 đơn trong 24 giờ, hãy thử lại sau';
    end if;
    perform public.notify(k.seller_id, 'sharing', format('Đơn mới: %s bộ kit "%s"', new.quantity, k.title),
      left(coalesce(new.message, 'Giao tới ' || new.address), 500), '/kits/' || k.id || '#don');
    return new;
  end if;

  new.kit_id := old.kit_id;
  new.user_id := old.user_id;
  new.unit_price_vnd := old.unit_price_vnd;
  new.ship_fee_vnd := old.ship_fee_vnd;
  new.created_at := old.created_at;
  if auth.uid() = old.user_id and auth.uid() is distinct from k.seller_id then
    -- Người mua: sửa thông tin khi còn chờ, huỷ khi còn chờ, báo đã nhận khi đã gửi
    new.seller_reply := old.seller_reply;
    new.tracking_code := old.tracking_code;
    new.shipped_at := old.shipped_at;
    if not ((old.status = 'pending' and new.status = 'withdrawn')
         or (old.status in ('accepted', 'shipped') and new.status = 'received')) then
      new.status := old.status;
    end if;
    new.received_at := case when new.status = 'received' and old.status <> 'received' then now() else old.received_at end;
    if old.status <> 'pending' then
      new.message := old.message;
      new.contact := old.contact;
      new.quantity := old.quantity;
      new.recipient := old.recipient;
      new.phone := old.phone;
      new.province := old.province;
      new.address := old.address;
      new.payment := old.payment;
    end if;
    if new.status = 'received' and old.status <> 'received' then
      perform public.notify(k.seller_id, 'sharing', format('Người mua đã nhận bộ kit "%s"', k.title), null, '/kits/' || k.id || '#don');
    end if;
  elsif auth.uid() = k.seller_id then
    -- Người bán: xác nhận / từ chối đơn chờ, báo đã gửi kèm mã vận đơn, trả lời
    new.message := old.message;
    new.contact := old.contact;
    new.quantity := old.quantity;
    new.recipient := old.recipient;
    new.phone := old.phone;
    new.province := old.province;
    new.address := old.address;
    new.payment := old.payment;
    if not ((old.status = 'pending' and new.status in ('accepted', 'declined'))
         or (old.status = 'accepted' and new.status in ('shipped', 'declined'))
         or (old.status = 'shipped' and (new.status = 'returned' or new.status = 'received' and old.shipped_at < now() - interval '7 days'))
         or new.status = old.status) then
      new.status := old.status;
    end if;
    new.received_at := case when new.status = 'received' and old.status <> 'received' then now() else old.received_at end;
    new.shipped_at := case when new.status = 'shipped' and old.status <> 'shipped' then now() else old.shipped_at end;
    if new.status is distinct from old.status then
      perform public.notify(old.user_id, 'sharing',
        case new.status
          when 'accepted' then format('Người bán đã xác nhận đơn bộ kit "%s"', k.title)
          when 'shipped' then format('Bộ kit "%s" đã được gửi', k.title)
          when 'received' then format('Đơn bộ kit "%s" đã được đánh dấu giao xong', k.title)
          when 'returned' then format('Đơn bộ kit "%s" được ghi là hoàn hàng', k.title)
          else format('Đơn bộ kit "%s" chưa được nhận', k.title) end,
        coalesce(case when new.status = 'shipped' and new.tracking_code is not null then 'Mã vận đơn: ' || new.tracking_code end, new.seller_reply),
        '/kits/' || k.id || '#don');
    end if;
  elsif not public.is_staff() then
    raise exception 'Không có quyền sửa đơn này';
  end if;
  return new;
end $fn$;

-- Khoá ngoại đặt affiliate_id, promo_id về null khi người tiếp thị hoặc khuyến mãi bị xoá: không phải ai đó sửa đơn.
-- Người dùng không có quyền ghi hai cột này.
drop trigger kit_requests_guard on public.kit_requests;
create trigger kit_requests_guard before insert on public.kit_requests
  for each row execute function public.kit_requests_guard();
create trigger kit_requests_guard_update before update on public.kit_requests
  for each row when (old.affiliate_id is not distinct from new.affiliate_id and old.promo_id is not distinct from new.promo_id)
  execute function public.kit_requests_guard();

create or replace function public.recipe_kits_keep_orders()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  -- Chỉ chặn khi người dùng tự bấm xoá; xoá theo tài khoản hoặc công thức (khoá ngoại) thì vẫn cho qua
  if auth.uid() is not null and pg_trigger_depth() = 1 and exists (select 1 from public.kit_requests where kit_id = old.id and status in ('accepted', 'shipped', 'received', 'returned')) then
    raise exception 'Bộ kit đã có đơn nên không xoá được. Hãy chọn Tạm dừng';
  end if;
  return old;
end $fn$;
revoke execute on function public.recipe_kits_keep_orders() from public, anon, authenticated;
create trigger recipe_kits_keep_orders before delete on public.recipe_kits
  for each row execute function public.recipe_kits_keep_orders();

create or replace function public.exchange_partners(p_kind text, p_ref bigint, a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select case p_kind
    when 'offer' then exists (
      select 1 from public.offer_requests r join public.ingredient_offers o on o.id = r.offer_id
      where o.id = p_ref and r.status = 'accepted'
        and ((o.user_id = a and r.user_id = b) or (o.user_id = b and r.user_id = a)))
    when 'group_buy' then exists (
      select 1 from public.group_buy_joins j join public.group_buys g on g.id = j.group_buy_id
      where g.id = p_ref and g.status = 'done'
        and ((g.user_id = a and j.user_id = b) or (g.user_id = b and j.user_id = a)))
    when 'wanted' then exists (
      select 1 from public.wanted_replies r join public.ingredient_wanted w on w.id = r.wanted_id
      where w.id = p_ref and r.status = 'chosen'
        and ((w.user_id = a and r.user_id = b) or (w.user_id = b and r.user_id = a)))
    when 'kit' then exists (
      select 1 from public.kit_requests r join public.recipe_kits k on k.id = r.kit_id
      where k.id = p_ref and r.status in ('accepted', 'shipped', 'received', 'returned')
        and ((k.seller_id = a and r.user_id = b) or (k.seller_id = b and r.user_id = a)))
    else false
  end
$fn$;

alter table public.shop_promos add column kit_id bigint references public.recipe_kits (id) on delete cascade,
  add constraint shop_promos_kit_check check (kit_id is null or channel = 'kits');
create index shop_promos_kit_id_fk_idx on public.shop_promos (kit_id);
drop policy shop_promos_insert on public.shop_promos;
create policy shop_promos_insert on public.shop_promos for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_business()) and (supplier_id is null or public.owns_supplier(supplier_id))
              and (kit_id is null or public.kit_seller(kit_id) = (select auth.uid())));
grant insert (kit_id), update (title_vi, ends_at, max_uses, per_member, min_order_vnd) on public.shop_promos to authenticated;

create or replace function public.shop_promo_live(p public.shop_promos)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select p.active and p.hidden_reason is null and p.starts_at <= now() and (p.ends_at is null or p.ends_at > now())
     and public.user_has_business(p.owner_id)
     and (p.supplier_id is null or exists (select 1 from public.suppliers where id = p.supplier_id and owner_id = p.owner_id and status = 'visible'))
     and (p.max_uses is null or p.max_uses > (select count(*) from public.kit_requests where promo_id = p.id and status not in ('declined', 'withdrawn', 'returned')))
$fn$;

create or replace function public.kit_discount(p_kit public.recipe_kits, p_qty int, p_code text, p_member uuid)
returns table (discount int, label text, promo bigint)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_code text := nullif(upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')), '');
  v_goods bigint := p_kit.price_vnd::bigint * p_qty;
  c public.shop_promos;
  a public.shop_promos;
begin
  discount := 0;
  if v_code is not null then
    select * into c from public.shop_promos where owner_id = p_kit.seller_id and channel = 'kits' and code = v_code;
    if c.id is null then
      raise exception 'Cửa hàng không có mã %', v_code;
    elsif c.kit_id <> p_kit.id then
      raise exception 'Mã % không áp dụng cho bộ kit này', v_code;
    elsif not public.shop_promo_live(c) then
      raise exception 'Mã % đã hết hạn hoặc hết lượt', v_code;
    elsif v_goods < c.min_order_vnd then
      raise exception 'Mã % dành cho đơn từ %', v_code, public.vnd_text(c.min_order_vnd);
    elsif c.per_member <= (select count(*) from public.kit_requests where promo_id = c.id and user_id = p_member and status not in ('declined', 'withdrawn', 'returned')) then
      raise exception 'Bạn đã dùng hết lượt của mã %', v_code;
    end if;
    discount := public.shop_promo_value(c, v_goods);
    label := 'Mã ' || v_code;
    promo := c.id;
  end if;
  for a in select * from public.shop_promos p where p.owner_id = p_kit.seller_id and p.channel = 'kits' and p.code is null and p.active
               and (p.kit_id is null or p.kit_id = p_kit.id) loop
    if public.shop_promo_value(a, v_goods) > discount and public.shop_promo_live(a)
       and (a.per_member is null or a.per_member > (select count(*) from public.kit_requests where promo_id = a.id and user_id = p_member and status not in ('declined', 'withdrawn', 'returned'))) then
      discount := public.shop_promo_value(a, v_goods);
      label := a.title_vi;
      promo := a.id;
    end if;
  end loop;
  return next;
end $fn$;

drop function public.shop_offers(uuid);
create function public.shop_offers(p_owner uuid default null)
returns table (id bigint, owner_id uuid, shop text, supplier_id bigint, channel text, title_vi text, code text, percent int,
               amount_vnd int, max_discount_vnd int, min_order_vnd int, ends_at timestamptz, kit_id bigint)
language sql stable security definer set search_path = '' as $fn$
  select p.id, p.owner_id, public.shop_name(p.owner_id), p.supplier_id, p.channel, p.title_vi, p.code, p.percent,
         p.amount_vnd, p.max_discount_vnd, p.min_order_vnd, p.ends_at, p.kit_id
  from public.shop_promos p
  where p.listed and p.active and (p_owner is null or p.owner_id = p_owner) and public.shop_promo_live(p)
  order by p.ends_at nulls last, p.id desc limit 200
$fn$;
revoke execute on function public.shop_offers(uuid) from public;
grant execute on function public.shop_offers(uuid) to anon, authenticated;

create or replace function public.kit_requests_commission()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_base int := new.unit_price_vnd * new.quantity - new.discount_vnd;
  v_amount int := floor(v_base::numeric * new.commission_pct / 100)::int;
  v_owner uuid;
  v_member uuid;
  v_due timestamptz;
  v_new boolean;
begin
  if new.status = 'returned' then
    update public.shop_commissions set status = 'void', note = 'Đơn hoàn hàng' where order_id = new.id and status = 'pending' returning member_id into v_member;
    if found then
      perform public.notify(v_member, 'payment', 'Một khoản hoa hồng tiếp thị đã bị huỷ', 'Đơn hoàn hàng', '/my/tiep-thi');
    end if;
    return null;
  end if;
  if v_amount <= 0 then
    return null;
  end if;
  select owner_id, member_id into v_owner, v_member from public.shop_affiliates where id = new.affiliate_id;
  select now() + make_interval(days => hold_days + case when new.status = 'received' then 0 else 21 end) into v_due
    from public.shop_programs where owner_id = v_owner;
  insert into public.shop_commissions as c (owner_id, member_id, order_id, base_vnd, pct, amount_vnd, available_at)
  values (v_owner, v_member, new.id, v_base, new.commission_pct, v_amount, v_due)
  on conflict (order_id) do update set available_at = least(c.available_at, excluded.available_at) where c.status = 'pending'
  returning xmax = 0 into v_new;
  if v_new then
    perform public.notify(v_member, 'payment', 'Bạn có hoa hồng tiếp thị mới', format('%s từ %s.', public.vnd_text(v_amount), public.shop_name(v_owner)), '/my/tiep-thi');
  end if;
  return null;
end $fn$;

drop trigger kit_requests_commission on public.kit_requests;
create trigger kit_requests_commission after update of status on public.kit_requests
  for each row when (new.affiliate_id is not null and new.status in ('shipped', 'received', 'returned') and new.status <> old.status)
  execute function public.kit_requests_commission();

create or replace function public.affiliate_visit(p_code text)
returns uuid language sql security definer set search_path = '' as $fn$
  update public.shop_affiliates a set clicks = clicks + (a.member_id is distinct from auth.uid() and a.owner_id is distinct from auth.uid())::int
   where a.code = p_code and a.status = 'active' and public.user_has_business(a.owner_id)
     and exists (select 1 from public.shop_programs g where g.owner_id = a.owner_id and g.enabled)
  returning a.owner_id
$fn$;

create or replace function public.affiliate_shops()
returns table (owner_id uuid, shop text, open boolean, commission_pct int, hold_days int, terms text, kits int, paid_vnd bigint, overdue int,
               code text, status text, payout_info text, clicks int, orders int, holding_vnd bigint, due_vnd bigint, sent_vnd bigint, received_vnd bigint)
language sql stable security definer set search_path = '' as $fn$
  select g.owner_id, public.shop_name(g.owner_id), x.open, g.commission_pct, g.hold_days, g.terms,
    (select count(*)::int from public.recipe_kits k where k.seller_id = g.owner_id and k.status = 'open'),
    t.paid, t.overdue, a.code, a.status, a.payout_info, a.clicks,
    (select count(*)::int from public.kit_requests r where r.affiliate_id = a.id and r.status not in ('declined', 'withdrawn', 'returned')),
    t.holding, t.due, t.sent, t.received
  from public.shop_programs g
  cross join lateral (select g.enabled and public.user_has_business(g.owner_id) as open) x
  left join public.shop_affiliates a on a.owner_id = g.owner_id and a.member_id = (select auth.uid())
  cross join lateral (
    select coalesce(sum(c.amount_vnd) filter (where c.status in ('paid', 'confirmed')), 0)::bigint as paid,
      count(*) filter (where c.status = 'pending' and c.available_at < now() - interval '7 days')::int as overdue,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at > now()), 0)::bigint as holding,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at <= now()), 0)::bigint as due,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'paid'), 0)::bigint as sent,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'confirmed'), 0)::bigint as received
    from public.shop_commissions c where c.owner_id = g.owner_id) t
  where (select auth.uid()) is not null and g.owner_id <> (select auth.uid()) and (x.open or a.id is not null)
  order by a.id is null, g.commission_pct desc limit 200
$fn$;

create or replace function public.premium_orders_business()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_until timestamptz;
begin
  if not exists (select 1 from public.premium_plans where id = new.plan_id and tier = 'business') then
    -- Đơn SePay đã có thông báo riêng; đơn xác nhận tay trước đây không báo cho người mua
    if new.confirmed_by is not null then
      perform public.notify(new.member_id, 'payment', 'Đã nhận thanh toán, gói Pro đã kích hoạt', null, '/nang-cap#don');
    end if;
    return null;
  end if;
  perform set_config('opencosmetic.premium_grant', 'on', true);
  update public.profiles set business_until = greatest(coalesce(business_until, now()), now()) + make_interval(months => new.months)
   where id = new.member_id returning business_until into v_until;
  perform set_config('opencosmetic.premium_grant', 'off', true);
  perform public.notify(new.member_id, 'payment', 'Gói Business đã bật',
    'Còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '. Tạo khuyến mãi và mở tiếp thị liên kết cho cửa hàng.', '/my/cua-hang');
  return null;
end $fn$;

-- Số đơn của một bộ kit: trước đây đơn đã gửi, đã nhận bị rớt khỏi số đếm
create or replace view public.kit_request_counts with (security_invoker = false) as
  select r.kit_id, count(*) filter (where r.status in ('accepted', 'shipped', 'received'))::int as accepted
  from public.kit_requests r
  join public.recipe_kits k on k.id = r.kit_id and k.status in ('open', 'sold_out')
  group by r.kit_id;

-- Tin SePay dùng chung cho mọi gói
do $$
declare
  d text := pg_get_functiondef('public.sepay_ingest(text, jsonb)'::regprocedure);
begin
  if position('Đã nhận thanh toán, gói Pro đã kích hoạt' in d) = 0 then
    raise exception 'sepay_ingest đã đổi, cần xem lại';
  end if;
  execute replace(d, 'Đã nhận thanh toán, gói Pro đã kích hoạt', 'Đã nhận thanh toán, gói của bạn đã kích hoạt');
end $$;

create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Bạn cần đăng nhập để xoá tài khoản';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and role = 'admin')
     and not exists (select 1 from public.profiles where role = 'admin' and id <> v_uid) then
    raise exception 'Bạn là quản trị viên cuối cùng. Hãy chỉ định một quản trị viên khác trước khi xoá tài khoản';
  end if;
  if exists (select 1 from public.custom_requests where member_id = v_uid and status in ('paid', 'in_progress')) then
    raise exception 'Bạn còn yêu cầu công thức độc quyền đã thanh toán hoặc đang thực hiện. Hãy chờ nhận công thức hoặc liên hệ ban quản trị trước khi xoá tài khoản';
  end if;

  if exists (select 1 from public.shop_commissions where owner_id = v_uid and member_id is not null and status = 'pending') then
    raise exception 'Bạn còn hoa hồng chưa trả cho người tiếp thị. Hãy trả hoặc huỷ có lý do trước khi xoá tài khoản';
  end if;

  -- Công thức chưa chia sẻ công khai là dữ liệu riêng: xoá hẳn
  delete from public.recipes where author_id = v_uid and status not in ('published', 'archived');
  delete from auth.users where id = v_uid;
end $$;

create or replace function public.unread_notifications()
returns integer language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if v_user is null then
    return 0;
  end if;

  with due as (
    -- Mục hồ sơ tới hẹn
    select format('pif:%s:%s:%s', d.id, e.key, e.value) as key,
           format('Đến hẹn: %s', case e.key
             when '4' then 'phiếu kim loại nặng' when '5' then 'phiếu vi sinh' when '6' then 'báo cáo ổn định'
             when '7' then 'COA, SDS nguyên liệu' when '8' then 'thông tin trên nhãn' when '9' then 'báo cáo an toàn đã ký'
             else 'bổ sung hồ sơ' end) as title,
           format('Hồ sơ %s. Có rồi thì bổ sung, chưa có thì hẹn lại ngày khác.', coalesce(d.product_name, d.snapshot -> 'recipe' ->> 'title_vi')) as body,
           format('/my/pif/%s#muc-%s', d.id, e.key) as link
    from public.pif_dossiers d
    cross join lateral jsonb_each_text(d.reminders) e
    where d.owner_id = v_user and d.status = 'draft'
      and e.key ~ '^([1-9]|10)$' and e.value ~ '^\d{4}-\d{2}-\d{2}$' and e.value <= v_today::text
    union all
    -- Mẻ tới ngày kiểm tra trong 7 ngày qua, mỗi mẻ một thông báo cho mốc gần nhất.
    -- Mốc ngày giống CHECK_WEEKS (lib/batches.ts) và SAMPLES (lib/stability.ts).
    select format('make:%s:%s', x.make_id, x.day), 'Đến ngày kiểm tra mẻ',
           format('%s, làm ngày %s. Xem tách lớp, mùi, màu, mốc rồi ghi lại.', r.title_vi, to_char(x.made_on, 'DD/MM')),
           format('/my/batches/%s#%s', x.make_id, x.anchor)
    from (
      select distinct on (s.make_id) s.* from (
        select m.id as make_id, m.recipe_id, m.made_on, m.made_on + w * 7 as day, 'nhat-ky' as anchor
        from public.recipe_makes m cross join unnest(array[1, 4, 12]) w
        where m.user_id = v_user and not exists (select 1 from public.make_checks c where c.make_id = m.id and c.week = w)
        union all
        select m.id, m.recipe_id, m.made_on, p.started_on + t, 'thu-nhanh'
        from public.stability_plans p
        join public.recipe_makes m on m.id = p.make_id
        join public.stability_samples s on s.plan_id = p.id
        cross join lateral unnest(case s.code
          when 'R' then array[1, 7, 14, 28, 56, 84] when 'C' then array[1, 7, 14, 28] when 'H' then array[1, 3, 7, 14, 28, 56]
          when 'F' then array[2, 4, 6] else array[7, 14, 28] end) t
        where p.user_id = v_user and not exists (select 1 from public.stability_checks k where k.sample_id = s.id and k.day = t)
      ) s
      where s.day between v_today - 6 and v_today
      order by s.make_id, s.day desc, s.anchor desc
    ) x
    join public.recipes r on r.id = x.recipe_id
    union all
    -- Cửa hàng còn hoa hồng tới hạn: nhắc mỗi tuần một lần
    select 'shopdue:' || to_char(v_today, 'IYYY-IW'), 'Có hoa hồng tới hạn trả',
           format('%s cho %s người tiếp thị.', public.vnd_text(sum(c.amount_vnd)), count(distinct c.member_id)), '/my/cua-hang#can-tra'
    from public.shop_commissions c
    where c.owner_id = v_user and c.member_id is not null and c.status = 'pending' and c.available_at <= now()
    having count(*) > 0
    union all
    -- Cửa hàng báo đã chuyển hơn 2 ngày mà người tiếp thị chưa trả lời
    select format('shoppaid:%s:%s', c.owner_id, max(c.paid_at)::date), 'Bạn đã nhận được hoa hồng chưa?',
           format('%s báo đã chuyển %s.', public.shop_name(c.owner_id), public.vnd_text(sum(c.amount_vnd))), '/my/tiep-thi'
    from public.shop_commissions c
    where c.member_id = v_user and c.owner_id is not null and c.status = 'paid' and c.paid_at < now() - interval '2 days'
    group by c.owner_id
    union all
    -- Gói sắp hết hạn trong 7 ngày. Business gồm cả Pro nên chỉ nhắc một gói khi hai hạn trùng nhau.
    select format('plan:%s:%s', x.plan, x.until::date), format('Gói %s sắp hết hạn', x.plan),
           format('Hạn đến %s. Gia hạn sớm thì thời gian được cộng dồn.', to_char(x.until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')), '/nang-cap#goi'
    from public.profiles p
    cross join lateral (values ('Business', p.business_until), ('Pro', p.premium_until)) x (plan, until)
    where p.id = v_user and x.until between now() and now() + interval '7 days'
      and (x.plan = 'Business' or p.business_until is null or p.business_until < now() or p.premium_until > p.business_until + interval '1 day')
  ), fresh as (
    insert into public.reminder_log (user_id, key) select v_user, key from due on conflict do nothing returning key
  )
  insert into public.notifications (user_id, kind, title, body, link)
  select v_user, 'reminder', due.title, left(due.body, 500), due.link from due join fresh using (key);

  return (select count(*) from public.notifications where user_id = v_user and read_at is null);
end $fn$;

notify pgrst, 'reload schema';
