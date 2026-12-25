-- Thông báo của đơn bộ kit mở thẳng đơn đó: người bán vào đơn bán, người mua vào đơn đã mua.
-- Trước đây thông báo mở trang bộ kit, người dùng phải bấm thêm một lần. Thông báo cũ vẫn mở được vì trang bộ kit còn lối sang đơn.
-- Chỉ ba đường dẫn trong hàm đổi, phần còn lại giữ nguyên như bản 20270111000000.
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
      left(coalesce(new.message, 'Giao tới ' || new.address), 500), format('/cua-toi/don-hang?ban=1&don=%s#don-%s', new.id, new.id));
    return new;
  end if;

  -- Khiếu nại đã kết luận người mua đúng: chỉ đổi trạng thái, không sửa gì khác của đơn
  if new.status = 'returned' and old.status <> 'returned'
     and exists (select 1 from public.kit_disputes where order_id = old.id and outcome = 'nguoi-mua') then
    new := old;
    new.status := 'returned';
    new.updated_at := now();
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
      perform public.notify(k.seller_id, 'sharing', format('Người mua đã nhận bộ kit "%s"', k.title), null, format('/cua-toi/don-hang?ban=1&don=%s#don-%s', old.id, old.id));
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
        format('/cua-toi/don-hang?don=%s#don-%s', old.id, old.id));
    end if;
  elsif not public.is_staff() then
    raise exception 'Không có quyền sửa đơn này';
  end if;
  return new;
end $fn$;
