-- Khiếu nại đơn bộ kit: người mua gửi lý do và ảnh, người bán trả lời hoặc nhận hoàn tiền, ban quản trị quyết định.
--   * Mỗi đơn một khiếu nại, trong 14 ngày từ khi nhận hàng. Chưa gửi hàng thì chỉ khiếu nại được đơn đã chuyển khoản.
--   * Người mua đúng: đơn thành hoàn hàng, hoa hồng chưa trả bị huỷ, lượt mã được trả lại. Trang không giữ tiền nên người bán tự hoàn.
--   * Đang khiếu nại thì hoa hồng của đơn chưa tới hạn (tối đa 30 ngày).
--   * Ảnh nằm trong kho riêng tư, chỉ hai bên và ban quản trị xem.

create table public.kit_disputes (
  id           bigint generated always as identity primary key,
  order_id     bigint not null unique references public.kit_requests (id) on delete cascade,
  kind         text not null check (kind in ('khong-nhan', 'thieu-sai', 'hu-hong', 'khac')),
  body         text not null check (char_length(btrim(body)) between 10 and 1000),
  photos       text[] not null default '{}' check (cardinality(photos) <= 4),
  seller_reply text check (char_length(btrim(seller_reply)) between 1 and 1000),
  replied_at   timestamptz,
  status       text not null default 'open' check (status in ('open', 'resolved')),
  outcome      text check (outcome in ('nguoi-mua', 'nguoi-ban', 'tu-thoa-thuan')),
  decision     text check (char_length(btrim(decision)) between 1 and 1000),
  decided_by   uuid references public.profiles (id) on delete set null,
  decided_at   timestamptz,
  -- Hạn trả hoa hồng trước khi khiếu nại, để trả lại nếu người bán đúng
  hold_was     timestamptz,
  created_at   timestamptz not null default now(),
  check ((status = 'open') = (outcome is null))
);
create index kit_disputes_decided_by_fk_idx on public.kit_disputes (decided_by);
create index kit_disputes_open_idx on public.kit_disputes (created_at) where status = 'open';
alter table public.kit_disputes enable row level security;
create policy kit_disputes_read on public.kit_disputes for select to authenticated
  using (exists (select 1 from public.kit_requests r where r.id = order_id
                 and (r.user_id = (select auth.uid()) or public.kit_seller(r.kit_id) = (select auth.uid()) or (select public.is_staff()))));
-- Chỉ các hàm bên dưới ghi
revoke all on public.kit_disputes from public, anon, authenticated;
grant select (id, order_id, kind, body, photos, seller_reply, replied_at, status, outcome, decision, decided_at, created_at) on public.kit_disputes to authenticated;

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
    and not exists (select 1 from public.kit_disputes d where d.order_id = new.id and d.status = 'open')
  returning xmax = 0 into v_new;
  if v_new then
    perform public.notify(v_member, 'payment', 'Bạn có hoa hồng tiếp thị mới', format('%s từ %s.', public.vnd_text(v_amount), public.shop_name(v_owner)), '/my/tiep-thi');
  end if;
  return null;
end $fn$;

-- Người bán ghi hoàn hàng khi đang có khiếu nại: coi như đồng ý với người mua
create or replace function public.kit_requests_dispute()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  update public.kit_disputes set status = 'resolved', outcome = 'nguoi-mua', decision = 'Người bán ghi hoàn hàng', decided_at = now()
   where order_id = new.id and status = 'open';
  return null;
end $fn$;
revoke execute on function public.kit_requests_dispute() from public, anon, authenticated;
create trigger kit_requests_dispute after update of status on public.kit_requests
  for each row when (new.status = 'returned' and old.status <> 'returned') execute function public.kit_requests_dispute();

-- Kết thúc một khiếu nại (nội bộ): đổi đơn và hoa hồng theo kết quả
create or replace function public.finish_kit_dispute(p_id bigint, p_outcome text, p_decision text, p_by uuid)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  d public.kit_disputes;
begin
  update public.kit_disputes set status = 'resolved', outcome = p_outcome, decision = p_decision, decided_by = p_by, decided_at = now()
   where id = p_id and status = 'open' returning * into d;
  if d.id is null then
    raise exception 'Khiếu nại này đã kết thúc';
  end if;
  if p_outcome = 'nguoi-mua' then
    update public.kit_requests set status = 'returned' where id = d.order_id;
  else
    update public.shop_commissions set available_at = coalesce(d.hold_was, available_at) where order_id = d.order_id and status = 'pending';
  end if;
end $fn$;
revoke execute on function public.finish_kit_dispute(bigint, text, text, uuid) from public, anon, authenticated;

create or replace function public.open_kit_dispute(p_order bigint, p_kind text, p_body text)
returns bigint language plpgsql security definer set search_path = '' as $fn$
declare
  r public.kit_requests;
  k public.recipe_kits;
  v_id bigint;
  v_hold timestamptz;
begin
  select * into r from public.kit_requests where id = p_order and user_id = auth.uid() for update;
  if r.id is null then
    raise exception 'Không tìm thấy đơn của bạn';
  end if;
  if not (r.status = 'shipped' or (r.status = 'accepted' and r.payment = 'transfer') or (r.status = 'received' and r.received_at > now() - interval '14 days')) then
    raise exception 'Chỉ khiếu nại được đơn đang giao, đơn đã chuyển khoản chờ gửi, hoặc đơn nhận trong 14 ngày qua';
  end if;
  select * into k from public.recipe_kits where id = r.kit_id;
  select available_at into v_hold from public.shop_commissions where order_id = r.id and status = 'pending';
  -- Đã tự thoả thuận mà chưa xong thì mở lại được
  insert into public.kit_disputes as d (order_id, kind, body, hold_was) values (r.id, p_kind, btrim(p_body), v_hold)
  on conflict (order_id) do update set kind = excluded.kind, body = excluded.body, hold_was = excluded.hold_was, status = 'open', outcome = null, decision = null,
    decided_by = null, decided_at = null, created_at = now() where d.outcome = 'tu-thoa-thuan'
  returning id into v_id;
  if v_id is null then
    raise exception 'Đơn này đã có khiếu nại';
  end if;
  update public.shop_commissions set available_at = greatest(available_at, now() + interval '30 days') where order_id = r.id and status = 'pending';
  perform public.notify(k.seller_id, 'sharing', format('Người mua khiếu nại đơn bộ kit "%s"', k.title), left(btrim(p_body), 500), format('/my/orders?ban=1&don=%s#don-%s', r.id, r.id));
  perform public.notify(p.id, 'moderation', 'Có khiếu nại đơn bộ kit mới', k.title, '/admin/disputes')
    from public.profiles p where p.role = 'admin' and p.id not in (k.seller_id, r.user_id);
  return v_id;
end $fn$;

create or replace function public.add_dispute_photo(p_id bigint, p_path text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if p_path !~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception 'Ảnh không hợp lệ';
  end if;
  update public.kit_disputes d set photos = d.photos || p_path
    from public.kit_requests r
   where d.id = p_id and d.status = 'open' and r.id = d.order_id and auth.uid() in (r.user_id, public.kit_seller(r.kit_id)) and cardinality(d.photos) < 4;
  if not found then
    raise exception 'Mỗi khiếu nại nhận tối đa 4 ảnh, khi chưa kết thúc';
  end if;
end $fn$;

-- Người bán trả lời, hoặc nhận hoàn tiền để kết thúc ngay
create or replace function public.reply_kit_dispute(p_id bigint, p_reply text, p_refund boolean default false)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_reply text := nullif(btrim(p_reply), '');
  v_buyer uuid;
  v_order bigint;
begin
  select r.user_id, r.id into v_buyer, v_order from public.kit_disputes d join public.kit_requests r on r.id = d.order_id
   where d.id = p_id and d.status = 'open' and public.kit_seller(r.kit_id) = auth.uid() for update of d;
  if v_order is null then
    raise exception 'Khiếu nại này đã kết thúc hoặc không phải đơn của bạn';
  end if;
  if v_reply is null and not p_refund then
    raise exception 'Hãy ghi câu trả lời cho người mua';
  end if;
  if v_reply is not null then
    update public.kit_disputes set seller_reply = v_reply, replied_at = now() where id = p_id;
  end if;
  if p_refund then
    perform public.finish_kit_dispute(p_id, 'nguoi-mua', 'Người bán đồng ý hoàn tiền', auth.uid());
  end if;
  perform public.notify(v_buyer, 'sharing', case when p_refund then 'Người bán đồng ý hoàn tiền cho khiếu nại của bạn' else 'Người bán đã trả lời khiếu nại của bạn' end,
    left(v_reply, 500), format('/my/orders?don=%s#don-%s', v_order, v_order));
end $fn$;

-- Người mua rút khiếu nại khi hai bên đã tự thoả thuận
create or replace function public.withdraw_kit_dispute(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_kit bigint;
  v_order bigint;
begin
  select r.kit_id, r.id into v_kit, v_order from public.kit_disputes d join public.kit_requests r on r.id = d.order_id where d.id = p_id and r.user_id = auth.uid();
  if v_order is null then
    raise exception 'Không tìm thấy khiếu nại của bạn';
  end if;
  perform public.finish_kit_dispute(p_id, 'tu-thoa-thuan', null, auth.uid());
  perform public.notify(public.kit_seller(v_kit), 'sharing', 'Người mua đã rút khiếu nại', null, format('/my/orders?ban=1&don=%s#don-%s', v_order, v_order));
end $fn$;

create or replace function public.decide_kit_dispute(p_id bigint, p_outcome text, p_decision text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_note text := left(nullif(btrim(p_decision), ''), 1000);
  v_buyer uuid;
  v_seller uuid;
  v_order bigint;
  v_title text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị quyết định khiếu nại';
  end if;
  if p_outcome is null or p_outcome not in ('nguoi-mua', 'nguoi-ban') or v_note is null then
    raise exception 'Hãy chọn kết quả và ghi lý do';
  end if;
  select r.user_id, k.seller_id, r.id, k.title into v_buyer, v_seller, v_order, v_title
    from public.kit_disputes d join public.kit_requests r on r.id = d.order_id join public.recipe_kits k on k.id = r.kit_id where d.id = p_id;
  -- Người trong cuộc không tự xử, trừ khi trang chỉ có một người quản trị
  if auth.uid() in (v_buyer, v_seller) and exists (select 1 from public.profiles where role in ('admin', 'moderator') and id not in (v_buyer, v_seller)) then
    raise exception 'Đơn này của chính bạn. Hãy để người khác trong ban quản trị quyết định';
  end if;
  perform public.finish_kit_dispute(p_id, p_outcome, v_note, auth.uid());
  perform public.notify(v_buyer, 'moderation', case when p_outcome = 'nguoi-mua' then 'Khiếu nại của bạn được chấp nhận' else 'Khiếu nại của bạn không được chấp nhận' end,
    v_note, format('/my/orders?don=%s#don-%s', v_order, v_order));
  perform public.notify(v_seller, 'moderation', format(case when p_outcome = 'nguoi-mua' then 'Bạn cần hoàn tiền đơn bộ kit "%s"' else 'Khiếu nại đơn bộ kit "%s" đã khép lại, bạn không phải hoàn tiền' end, v_title),
    v_note, format('/my/orders?ban=1&don=%s#don-%s', v_order, v_order));
end $fn$;

revoke execute on function public.open_kit_dispute(bigint, text, text), public.add_dispute_photo(bigint, text), public.reply_kit_dispute(bigint, text, boolean),
  public.withdraw_kit_dispute(bigint), public.decide_kit_dispute(bigint, text, text) from public, anon;
grant execute on function public.open_kit_dispute(bigint, text, text), public.add_dispute_photo(bigint, text), public.reply_kit_dispute(bigint, text, boolean),
  public.withdraw_kit_dispute(bigint), public.decide_kit_dispute(bigint, text, text) to authenticated;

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

  if exists (select 1 from public.kit_disputes d join public.kit_requests r on r.id = d.order_id where d.status = 'open' and public.kit_seller(r.kit_id) = v_uid) then
    raise exception 'Bạn còn khiếu nại đơn bộ kit chưa giải quyết. Hãy trả lời người mua và chờ kết quả trước khi xoá tài khoản';
  end if;

  -- Công thức chưa chia sẻ công khai là dữ liệu riêng: xoá hẳn
  delete from public.recipes where author_id = v_uid and status not in ('published', 'archived');
  delete from auth.users where id = v_uid;
end $$;

-- Kho ảnh riêng tư (bỏ qua khi không có schema storage)
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Không có schema storage: bỏ qua phần kho ảnh';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('dispute-photos', 'dispute-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  execute $p$create policy dispute_photos_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'dispute-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
  -- Xem theo quyền đọc khiếu nại: hai bên và ban quản trị
  execute $p$create policy dispute_photos_view on storage.objects for select to authenticated
    using (bucket_id = 'dispute-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text
           or exists (select 1 from public.kit_disputes d where name = any (d.photos))))$p$;
  -- Chỉ dọn được tệp chưa gắn vào khiếu nại nào, để không ai xoá bằng chứng
  execute $p$create policy dispute_photos_remove on storage.objects for delete to authenticated
    using (bucket_id = 'dispute-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
           and not exists (select 1 from public.kit_disputes d where name = any (d.photos)))$p$;
end
$do$;

notify pgrst, 'reload schema';
