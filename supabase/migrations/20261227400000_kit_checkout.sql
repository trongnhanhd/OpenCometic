-- Luồng mua nhanh bộ kit: đơn mua có người nhận, địa chỉ, cách thanh toán, trạng thái giao hàng.
--   * recipe_kits: thêm phí gửi (null = thoả thuận), số ngày chuẩn bị, cách thanh toán nhận (COD / chuyển khoản).
--   * kit_requests thành đơn mua:
--       pending (chờ người bán xác nhận) → accepted (đã xác nhận) → shipped (đã gửi, có mã vận đơn) → received (người mua đã nhận)
--       pending → declined (người bán từ chối) | withdrawn (người mua huỷ)
--     Người nhận, điện thoại, địa chỉ chỉ người mua và người bán thấy (RLS cũ). Lời nhắn không còn bắt buộc.
--     Một người mua lại cùng bộ kit nhiều lần được, nhưng mỗi lúc chỉ một đơn đang chờ xác nhận.
--   * Đánh giá sau giao dịch tính từ khi người bán xác nhận đơn.

alter table public.recipe_kits
  add column ship_fee_vnd int check (ship_fee_vnd is null or (ship_fee_vnd >= 0 and ship_fee_vnd <= 10000000)),
  add column prep_days    int not null default 2 check (prep_days between 0 and 30),
  add column pay_methods  text[] not null default '{cod,transfer}'
    check (cardinality(pay_methods) between 1 and 2 and pay_methods <@ array['cod', 'transfer']);
grant insert (ship_fee_vnd, prep_days, pay_methods), update (ship_fee_vnd, prep_days, pay_methods) on public.recipe_kits to authenticated;

alter table public.kit_requests drop constraint kit_requests_kit_id_user_id_key;
create unique index kit_requests_one_pending on public.kit_requests (kit_id, user_id) where status = 'pending';
alter table public.kit_requests drop constraint kit_requests_message_check;
alter table public.kit_requests alter column message drop not null;
alter table public.kit_requests add constraint kit_requests_message_check check (message is null or char_length(message) <= 500);
alter table public.kit_requests drop constraint kit_requests_status_check;
alter table public.kit_requests add constraint kit_requests_status_check
  check (status in ('pending', 'accepted', 'shipped', 'received', 'declined', 'withdrawn'));
alter table public.kit_requests
  add column recipient     text check (recipient is null or char_length(recipient) between 2 and 80),
  add column phone         text check (phone is null or phone ~ '^\+?[0-9 .-]{8,20}$'),
  add column province      text references public.vn_provinces (code),
  add column address       text check (address is null or char_length(address) between 5 and 300),
  add column payment       text check (payment is null or payment in ('cod', 'transfer')),
  add column unit_price_vnd int check (unit_price_vnd is null or unit_price_vnd >= 0),
  add column ship_fee_vnd  int check (ship_fee_vnd is null or ship_fee_vnd >= 0),
  add column tracking_code text check (tracking_code is null or char_length(tracking_code) <= 80),
  add column shipped_at    timestamptz,
  add column received_at   timestamptz;
create index kit_requests_kit_idx on public.kit_requests (kit_id, created_at desc);
grant insert (recipient, phone, province, address, payment), update (recipient, phone, province, address, payment, tracking_code)
  on public.kit_requests to authenticated;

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
    new.received_at := old.received_at;
    if not ((old.status = 'pending' and new.status in ('accepted', 'declined'))
         or (old.status = 'accepted' and new.status in ('shipped', 'declined'))
         or new.status = old.status) then
      new.status := old.status;
    end if;
    new.shipped_at := case when new.status = 'shipped' and old.status <> 'shipped' then now() else old.shipped_at end;
    if new.status is distinct from old.status then
      perform public.notify(old.user_id, 'sharing',
        case new.status
          when 'accepted' then format('Người bán đã xác nhận đơn bộ kit "%s"', k.title)
          when 'shipped' then format('Bộ kit "%s" đã được gửi', k.title)
          else format('Đơn bộ kit "%s" chưa được nhận', k.title) end,
        coalesce(case when new.status = 'shipped' and new.tracking_code is not null then 'Mã vận đơn: ' || new.tracking_code end, new.seller_reply),
        '/kits/' || k.id || '#don');
    end if;
  elsif not public.is_staff() then
    raise exception 'Không có quyền sửa đơn này';
  end if;
  return new;
end $fn$;
revoke execute on function public.kit_requests_guard() from public, anon, authenticated;

-- Đếm đơn đã bán (đã xác nhận trở đi)
create or replace view public.kit_request_counts with (security_invoker = false) as
  select r.kit_id, count(*) filter (where r.status in ('accepted', 'shipped', 'received'))::int as accepted
  from public.kit_requests r
  join public.recipe_kits k on k.id = r.kit_id and k.status in ('open', 'sold_out')
  group by r.kit_id;
grant select on public.kit_request_counts to anon, authenticated;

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
      where k.id = p_ref and r.status in ('accepted', 'shipped', 'received')
        and ((k.seller_id = a and r.user_id = b) or (k.seller_id = b and r.user_id = a)))
    else false
  end
$fn$;
