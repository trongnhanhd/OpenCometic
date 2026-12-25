-- Cổng VietQR dùng chung và trang Đơn hàng bộ kit:
-- mã chuyển khoản ngắn, biên lai chờ duyệt tay, bước đóng gói và đơn vị vận chuyển, đánh giá bộ kit, siết quyền xem địa chỉ người mua.

-- 1. Mã chuyển khoản ngắn "OC PRO 482917", "OC KIT 482917" (lưu không dấu cách). Số ngẫu nhiên để gõ nhầm một chữ số không trúng đơn người khác.
create or replace function public.new_payment_code(p_kind text) returns text
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  v text;
begin
  loop
    v := 'OC' || p_kind || (100000 + floor(random() * 900000))::int;
    exit when not exists (select 1 from public.premium_orders where payment_code = v) and not exists (select 1 from public.kit_orders where payment_code = v);
  end loop;
  return v;
end $fn$;
revoke execute on function public.new_payment_code(text) from public, anon, authenticated;
alter table public.premium_orders alter column payment_code set default public.new_payment_code('PRO');
alter table public.kit_orders alter column payment_code set default public.new_payment_code('KIT');

create or replace function public.sepay_apply(p_tx jsonb)
 returns text
 language plpgsql
 security definer
 set search_path = ''
as $fn$
declare
  v_id text := nullif(btrim(p_tx ->> 'id'), '');
  v_amount bigint;
  v_content text := left(coalesce(p_tx ->> 'content', '') || ' ' || coalesce(p_tx ->> 'description', ''), 1000);
  v_code text;
  v_candidates text[];
  v_at timestamptz;
  v_paid bigint;
  v_result text;
  v_note text;
  v_until timestamptz;
  o public.premium_orders;
  q public.custom_requests;
  k public.kit_orders;
  a uuid;
  v_tx_id bigint;
begin
  if v_id is null or coalesce(p_tx ->> 'transferType', '') <> 'in' then
    return 'ignored';
  end if;
  if exists (select 1 from public.bank_transactions where provider = 'sepay' and provider_id = v_id) then
    return 'duplicate';
  end if;
  begin
    v_amount := (p_tx ->> 'transferAmount')::numeric::bigint;
  exception when others then
    v_amount := null;
  end;
  if v_amount is null or v_amount <= 0 then
    return 'ignored';
  end if;
  begin
    v_at := ((p_tx ->> 'transactionDate')::timestamp) at time zone 'Asia/Ho_Chi_Minh';
  exception when others then
    v_at := now();
  end;

  -- Mã đơn: "OC PRO 482917", "OC KIT 482917" (ngân hàng có thể bỏ hoặc đổi dấu cách), hoặc mã cũ PR/OC/KT + 8 ký tự hex
  select array_agg(c) into v_candidates from (
    select 'OC' || m[1] || m[2] from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), 'OC[^0-9A-Z]*(PRO|KIT)[^0-9A-Z]*([0-9]{6})', 'g') as m
    union all
    select m[1] from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), '((PR|OC|KT)[0-9A-F]{8})', 'g') as m) t(c);
  if v_candidates is not null then
    select c into v_code from unnest(v_candidates) with ordinality as t(c, n)
     where exists (select 1 from public.premium_orders where payment_code = c)
        or exists (select 1 from public.custom_requests where payment_code = c)
        or exists (select 1 from public.kit_orders where payment_code = c)
     order by n limit 1;
  end if;

  if v_code is null then
    v_result := 'review';
    v_note := 'Không tìm thấy mã đơn trong nội dung chuyển khoản';
  elsif v_code like 'PR%' or v_code like 'OCPRO%' then
    select * into o from public.premium_orders where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where premium_order_id = o.id;
    if o.status <> 'pending' then
      v_result := 'review';
      v_note := format('Đơn Pro đã ở trạng thái %s, cần hoàn tiền hoặc kích hoạt tay', o.status);
    elsif v_paid < o.price_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, o.price_vnd);
    else
      select greatest(coalesce(premium_until, now()), now()) + make_interval(months => o.months) into v_until
        from public.profiles where id = o.member_id;
      perform set_config('opencosmetic.premium_grant', 'on', true);
      update public.profiles set premium_until = v_until where id = o.member_id;
      perform set_config('opencosmetic.premium_grant', 'off', true);
      update public.premium_orders set status = 'paid', paid_at = now(), confirmed_by = null where id = o.id;
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('premium_order', o.id::text, 'pending', 'paid', null, 'SePay · premium tới ' || to_char(v_until, 'YYYY-MM-DD'));
      perform public.notify(o.member_id, 'payment', 'Đã nhận thanh toán, gói của bạn đã kích hoạt',
        'Gói Pro còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '.', '/nang-cap#don');
      v_result := 'applied';
      v_note := case when v_paid > o.price_vnd then format('Chuyển dư %s đ', v_paid - o.price_vnd) end;
    end if;
  elsif v_code like 'KT%' or v_code like 'OCKIT%' then
    select * into k from public.kit_orders where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where kit_order_id = k.id;
    -- Đơn quá hạn giữ hàng mà chưa ai đặt tiếp thì hàng vẫn còn trừ trong kho, nên vẫn nhận tiền bình thường
    if k.status <> 'PENDING_PAYMENT' or k.payment_method <> 'VIETQR' then
      v_result := 'review';
      v_note := format('Đơn bộ kit %s đang ở trạng thái %s, cần hoàn tiền hoặc xử lý tay', k.payment_method, k.status);
    elsif v_paid < k.total_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, k.total_vnd);
    else
      update public.kit_orders set status = 'PAID', paid_at = now(), hold_until = null, updated_at = now() where id = k.id;
      perform public.notify(k.user_id, 'payment', format('Đã nhận thanh toán đơn bộ kit %s', k.payment_code), k.recipe_title, '/cua-toi/don-hang/' || k.id);
      for a in select id from public.profiles where role = 'admin' loop
        perform public.notify(a, 'payment', format('Đơn bộ kit %s đã thanh toán, cần gửi hàng', k.payment_code), k.recipe_title, '/admin/don-hang?tt=PAID#don-' || k.id);
      end loop;
      v_result := 'applied';
      v_note := case when v_paid > k.total_vnd then format('Chuyển dư %s đ', v_paid - k.total_vnd) end;
    end if;
  else
    select * into q from public.custom_requests where payment_code = v_code for update;
    select coalesce(sum(amount_vnd), 0) + v_amount into v_paid from public.bank_transactions where custom_request_id = q.id;
    if q.status <> 'quoted' or q.price_vnd is null then
      v_result := 'review';
      v_note := format('Yêu cầu độc quyền đang ở trạng thái %s, chưa có báo giá để đối chiếu', q.status);
    elsif v_paid < q.price_vnd then
      v_result := 'partial';
      v_note := format('Đã nhận %s / %s đ', v_paid, q.price_vnd);
    else
      update public.custom_requests set status = 'paid', paid_at = now(), paid_confirmed_by = null where id = q.id;
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('custom_request', q.id::text, 'quoted', 'paid', null, 'SePay · ' || v_paid || ' đ');
      perform public.notify(q.member_id, 'payment', 'Đã nhận thanh toán yêu cầu ' || q.payment_code,
        'Ban biên tập sẽ bắt đầu thiết kế công thức cho bạn.', '/exclusive/' || q.id);
      v_result := 'applied';
      v_note := case when v_paid > q.price_vnd then format('Chuyển dư %s đ', v_paid - q.price_vnd) end;
    end if;
  end if;

  insert into public.bank_transactions (provider, provider_id, gateway, account_number, transaction_at, amount_vnd, content,
                                        reference_code, payment_code, premium_order_id, custom_request_id, kit_order_id, result, note, raw)
  values ('sepay', v_id, left(p_tx ->> 'gateway', 100), left(p_tx ->> 'accountNumber', 50), v_at, v_amount, v_content,
          left(p_tx ->> 'referenceCode', 100), v_code, o.id, q.id, k.id, v_result, v_note, p_tx)
  on conflict (provider, provider_id) do nothing
  returning id into v_tx_id;
  if v_tx_id is null then
    -- Hai lần gửi cùng lúc: lần kia đã ghi, huỷ mọi thay đổi của lần này
    raise exception 'duplicate';
  end if;

  if v_result = 'review' or v_note is not null and v_result = 'applied' then
    perform public.notify_admins_payment(
      format('Giao dịch %s đ cần xem', v_amount),
      concat_ws(' · ', v_code, v_note, left(v_content, 200)));
  end if;
  return v_result;
end $fn$;

-- 2. Đơn của OpenCosmetic: đơn vị vận chuyển, người mua báo đã nhận, đánh giá
alter table public.kit_orders
  add column carrier     text check (char_length(carrier) between 2 and 60),
  add column rating      smallint check (rating between 1 and 5),
  add column review      text check (char_length(review) <= 500),
  add column reviewed_at timestamptz,
  add constraint kit_orders_review_needs_rating check (rating is not null or review is null);

drop function public.update_kit_order(uuid, text, text);
create or replace function public.update_kit_order(p_id uuid, p_status text, p_tracking_code text default null, p_carrier text default null)
 returns kit_orders
 language plpgsql
 security definer
 set search_path = ''
as $fn$
declare
  o public.kit_orders;
  v_admin boolean := public.is_admin();
begin
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null or auth.uid() is null or not (v_admin or o.user_id is not distinct from auth.uid()) then
    raise exception 'Không tìm thấy đơn';
  end if;
  if p_status = 'CANCELLED' then
    if not (o.status = 'PENDING_PAYMENT' or v_admin and o.status in ('PAID', 'SHIPPING')) then
      raise exception 'Đơn này không huỷ được nữa';
    end if;
    perform public.kit_lock_stock(null, array[o.id]);
    perform public.kit_move_stock(array[o.id], 1);
  elsif not v_admin and not (p_status = 'COMPLETED' and o.status = 'SHIPPING') then
    -- Người mua chỉ huỷ đơn chưa trả tiền và báo đã nhận hàng
    raise exception 'Chỉ quản trị viên đổi được trạng thái này';
  elsif not coalesce(case p_status
      when 'PAID' then o.status = 'PENDING_PAYMENT' and o.payment_method = 'VIETQR'
      when 'SHIPPING' then o.status = 'PAID' or o.status = 'PENDING_PAYMENT' and o.payment_method = 'COD'
      when 'COMPLETED' then o.status = 'SHIPPING' end, false) then
    raise exception 'Không chuyển được đơn từ % sang %', o.status, p_status;
  end if;
  update public.kit_orders set
    status = p_status, hold_until = null, updated_at = now(),
    tracking_code = case when v_admin then coalesce(nullif(btrim(p_tracking_code), ''), tracking_code) else tracking_code end,
    carrier = case when v_admin then coalesce(nullif(btrim(p_carrier), ''), carrier) else carrier end,
    -- Đơn COD thu tiền lúc giao
    paid_at = case when p_status = 'PAID' or p_status = 'COMPLETED' and payment_method = 'COD' then now() else paid_at end,
    shipped_at = case when p_status = 'SHIPPING' then now() else shipped_at end,
    completed_at = case when p_status = 'COMPLETED' then now() else completed_at end,
    cancelled_at = case when p_status = 'CANCELLED' then now() else cancelled_at end
  where id = o.id returning * into o;
  if p_status = 'COMPLETED' and not v_admin then
    return o;
  end if;
  perform public.notify(o.user_id, 'payment', format(case p_status
      when 'PAID' then 'Đã nhận thanh toán đơn bộ kit %s'
      when 'SHIPPING' then 'Đơn bộ kit %s đã được gửi'
      when 'COMPLETED' then 'Đơn bộ kit %s đã hoàn tất'
      else 'Đơn bộ kit %s đã huỷ' end, o.payment_code),
    concat_ws('. ', o.recipe_title, case when p_status = 'SHIPPING' then o.carrier end, case when p_status = 'SHIPPING' then 'Mã vận đơn: ' || o.tracking_code end), '/cua-toi/don-hang/' || o.id);
  return o;
end $fn$;

drop function public.set_kit_tracking(uuid, text);
create or replace function public.set_kit_tracking(p_id uuid, p_code text, p_carrier text default null)
 returns text
 language plpgsql
 security definer
 set search_path = ''
as $fn$
declare
  o public.kit_orders;
  v_code text := nullif(btrim(regexp_replace(coalesce(p_code, ''), '\s+', ' ', 'g')), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên sửa được mã vận đơn' using errcode = '42501';
  end if;
  if char_length(v_code) > 80 then
    raise exception 'Mã vận đơn tối đa 80 ký tự';
  end if;
  select * into o from public.kit_orders where id = p_id for update;
  if o.id is null then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status <> 'SHIPPING' then
    raise exception 'Chỉ sửa mã vận đơn khi đơn đang giao';
  end if;
  update public.kit_orders set carrier = coalesce(nullif(btrim(p_carrier), ''), carrier), updated_at = now() where id = o.id;
  if o.tracking_code is distinct from v_code then
    update public.kit_orders set tracking_code = v_code, updated_at = now() where id = o.id;
    if v_code is not null then
      perform public.notify(o.user_id, 'payment', format('Mã vận đơn của đơn %s', o.payment_code), concat_ws('. ', o.recipe_title, 'Mã vận đơn: ' || v_code), '/cua-toi/don-hang/' || o.id);
    end if;
  end if;
  return v_code;
end $fn$;

create function public.rate_kit_order(p_id uuid, p_rating integer, p_review text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
begin
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Hãy chọn từ 1 đến 5 sao';
  end if;
  update public.kit_orders set rating = p_rating, review = nullif(btrim(left(p_review, 500)), ''), reviewed_at = now()
   where id = p_id and user_id = auth.uid() and status = 'COMPLETED';
  if not found then
    raise exception 'Chỉ đánh giá được đơn của bạn sau khi đã nhận hàng';
  end if;
end $fn$;

-- 3. Đơn thành viên bán: bước đóng gói và đơn vị vận chuyển. Hai cột này không cấp quyền sửa trực tiếp, chỉ đi qua hai hàm dưới.
alter table public.kit_requests
  add column packed_at timestamptz,
  add column carrier   text check (char_length(carrier) between 2 and 60);

create function public.pack_kit_request(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  o public.kit_requests;
begin
  select * into o from public.kit_requests where id = p_id for update;
  if o.id is null or auth.uid() is null or public.kit_seller(o.kit_id) is distinct from auth.uid() then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status <> 'accepted' or o.packed_at is not null then
    raise exception 'Đơn vừa thay đổi nên chưa làm được bước này. Hãy xem lại trạng thái đơn';
  end if;
  update public.kit_requests set packed_at = now() where id = o.id;
  perform public.notify(o.user_id, 'sharing', format('Đơn bộ kit #%s đã đóng gói xong', o.id), 'Người bán sắp giao cho đơn vị vận chuyển.', format('/cua-toi/don-hang?don=%s#don-%s', o.id, o.id));
end $fn$;

/* Chuyển sang đang giao, hoặc sửa đơn vị vận chuyển và mã vận đơn của đơn đang giao. Tự giao thì không cần mã. */
create function public.ship_kit_request(p_id bigint, p_carrier text, p_code text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  o public.kit_requests;
  v_carrier text := nullif(btrim(regexp_replace(coalesce(p_carrier, ''), '\s+', ' ', 'g')), '');
  v_code text := nullif(btrim(regexp_replace(coalesce(p_code, ''), '\s+', ' ', 'g')), '');
begin
  select * into o from public.kit_requests where id = p_id for update;
  if o.id is null or auth.uid() is null or public.kit_seller(o.kit_id) is distinct from auth.uid() then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.status not in ('accepted', 'shipped') then
    raise exception 'Đơn vừa thay đổi nên chưa làm được bước này. Hãy xem lại trạng thái đơn';
  end if;
  if v_carrier is null or char_length(v_carrier) not between 2 and 60 then
    raise exception 'Hãy chọn đơn vị vận chuyển';
  end if;
  if v_code is null and v_carrier <> 'Tự giao' then
    raise exception 'Hãy nhập mã vận đơn';
  end if;
  if char_length(v_code) > 80 then
    raise exception 'Mã vận đơn tối đa 80 ký tự';
  end if;
  update public.kit_requests set status = 'shipped', packed_at = coalesce(packed_at, now()), carrier = v_carrier, tracking_code = v_code where id = o.id;
  if o.status = 'shipped' and (o.tracking_code, o.carrier) is distinct from (v_code, v_carrier) then
    perform public.notify(o.user_id, 'sharing', format('Mã vận đơn của đơn bộ kit #%s đã đổi', o.id), concat_ws(', ', v_carrier, v_code), format('/cua-toi/don-hang?don=%s#don-%s', o.id, o.id));
  end if;
end $fn$;

/* Ba con số đầu trang của người bán. Doanh thu là tiền hàng sau giảm giá của đơn khách đã nhận trong tháng này, giờ Việt Nam. */
create function public.kit_seller_stats() returns table (waiting bigint, shipping bigint, revenue_vnd bigint, sold bigint)
language sql stable security definer set search_path = '' as $fn$
  with mine as (
    select r.status, r.unit_price_vnd::bigint * r.quantity - r.discount_vnd as goods,
           r.status = 'received' and r.received_at >= date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as done
      from public.kit_requests r join public.recipe_kits k on k.id = r.kit_id
     where k.seller_id = auth.uid())
  select count(*) filter (where status in ('pending', 'accepted')), count(*) filter (where status = 'shipped'),
         coalesce(sum(goods) filter (where done), 0)::bigint, count(*) filter (where done)
    from mine
$fn$;

-- 4. Địa chỉ, số điện thoại người mua: chỉ người mua và người bán. Ban quản trị chỉ xem được đơn đang hoặc từng có khiếu nại.
create function public.kit_request_disputed(p_id bigint) returns boolean
language sql stable security definer set search_path = '' as $fn$
  select exists (select 1 from public.kit_disputes where order_id = p_id)
$fn$;
drop policy kit_requests_read on public.kit_requests;
create policy kit_requests_read on public.kit_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.kit_seller(kit_id) = (select auth.uid()) or (select public.is_staff()) and public.kit_request_disputed(id));

-- 5. Biên lai: khách đã chuyển khoản mà đơn chưa tự xác nhận thì gửi ảnh để quản trị viên duyệt tay
create table public.payment_receipts (
  id                bigint generated always as identity primary key,
  payment_code      text not null,
  premium_order_id  uuid references public.premium_orders (id) on delete cascade,
  kit_order_id      uuid references public.kit_orders (id) on delete cascade,
  custom_request_id uuid references public.custom_requests (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  amount_vnd        bigint not null,
  photo             text not null check (char_length(photo) <= 200),
  note              text check (char_length(note) <= 300),
  -- closed: đơn đã xong hoặc đã huỷ trước khi có người duyệt
  status            text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'closed')),
  reply             text check (char_length(reply) <= 300),
  decided_by        uuid references public.profiles (id) on delete set null,
  decided_at        timestamptz,
  created_at        timestamptz not null default now(),
  check (num_nonnulls(premium_order_id, kit_order_id, custom_request_id) = 1)
);
create unique index payment_receipts_one_pending on public.payment_receipts (payment_code) where status = 'pending';
create index payment_receipts_code_idx on public.payment_receipts (payment_code, created_at desc);
create index payment_receipts_status_idx on public.payment_receipts (status, created_at);
create index payment_receipts_premium_order_id_fk_idx on public.payment_receipts (premium_order_id);
create index payment_receipts_kit_order_id_fk_idx on public.payment_receipts (kit_order_id);
create index payment_receipts_custom_request_id_fk_idx on public.payment_receipts (custom_request_id);
create index payment_receipts_user_id_fk_idx on public.payment_receipts (user_id);
create index payment_receipts_decided_by_fk_idx on public.payment_receipts (decided_by);
alter table public.payment_receipts enable row level security;
revoke all on public.payment_receipts from anon, authenticated;
grant select on public.payment_receipts to authenticated;
create policy payment_receipts_read on public.payment_receipts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

/* Đơn đứng sau một mã chuyển khoản, gộp ba loại đơn về một dạng. state: waiting (chờ tiền), paid, closed */
create function public.payment_order(p_code text)
returns table (kind text, id uuid, owner uuid, due bigint, state text, link text)
language sql stable security definer set search_path = '' as $fn$
  select 'premium', o.id, o.member_id, o.price_vnd::bigint, case o.status when 'pending' then 'waiting' when 'paid' then 'paid' else 'closed' end, '/nang-cap#don'
    from public.premium_orders o where o.payment_code = p_code
  union all
  select 'kit', k.id, k.user_id, k.total_vnd,
         case when k.status = 'PENDING_PAYMENT' and k.payment_method = 'VIETQR' then 'waiting' when k.status in ('PAID', 'SHIPPING', 'COMPLETED') then 'paid' else 'closed' end, '/cua-toi/don-hang/' || k.id
    from public.kit_orders k where k.payment_code = p_code
  union all
  select 'custom', q.id, q.member_id, q.price_vnd::bigint,
         case when q.status = 'quoted' and q.price_vnd is not null then 'waiting' when q.status in ('submitted', 'quoted', 'cancelled') then 'closed' else 'paid' end, '/exclusive/' || q.id
    from public.custom_requests q where q.payment_code = p_code
$fn$;

/* Cổng thanh toán hỏi mỗi vài giây: đơn của tôi đã nhận bao nhiêu, đã xong chưa, biên lai tới đâu */
create function public.my_payment(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $fn$
declare
  o record;
  r public.payment_receipts;
begin
  select * into o from public.payment_order(p_code);
  if o.id is null or auth.uid() is null or o.owner is distinct from auth.uid() then
    return null;
  end if;
  select * into r from public.payment_receipts where payment_code = p_code order by created_at desc, id desc limit 1;
  return jsonb_build_object('state', o.state, 'due', o.due,
    'received', (select coalesce(sum(amount_vnd), 0) from public.bank_transactions where o.id in (premium_order_id, kit_order_id, custom_request_id)),
    'receipt', r.status, 'reply', r.reply);
end $fn$;

create function public.send_payment_receipt(p_code text, p_photo text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  o record;
begin
  select * into o from public.payment_order(p_code);
  if o.id is null or auth.uid() is null or o.owner is distinct from auth.uid() then
    raise exception 'Không tìm thấy đơn';
  end if;
  if o.state <> 'waiting' then
    raise exception 'Đơn này không còn chờ thanh toán';
  end if;
  if p_photo is null or split_part(p_photo, '/', 1) <> auth.uid()::text then
    raise exception 'Hãy chọn ảnh biên lai';
  end if;
  perform pg_advisory_xact_lock(hashtext('receipt:' || p_code));
  if exists (select 1 from public.payment_receipts where payment_code = p_code and status = 'pending') then
    raise exception 'Biên lai của đơn này đang chờ duyệt';
  end if;
  if (select count(*) from public.payment_receipts where payment_code = p_code) >= 5 then
    raise exception 'Bạn đã gửi 5 biên lai cho đơn này. Hãy liên hệ ban quản trị';
  end if;
  insert into public.payment_receipts (payment_code, premium_order_id, kit_order_id, custom_request_id, user_id, amount_vnd, photo, note)
  values (p_code, case when o.kind = 'premium' then o.id end, case when o.kind = 'kit' then o.id end, case when o.kind = 'custom' then o.id end,
          auth.uid(), o.due, p_photo, nullif(btrim(left(p_note, 300)), ''));
  perform public.notify(a.id, 'payment', format('Biên lai đơn %s chờ duyệt', p_code), format('Khách báo đã chuyển %s.', public.vnd_text(o.due)), '/admin/don-hang?loai=bien-lai')
    from public.profiles a where a.role = 'admin';
end $fn$;

create function public.decide_payment_receipt(p_id bigint, p_ok boolean, p_reply text default null) returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  r public.payment_receipts;
  o record;
  v_reply text := nullif(btrim(left(p_reply, 300)), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên duyệt được biên lai' using errcode = '42501';
  end if;
  select * into r from public.payment_receipts where id = p_id for update;
  if r.id is null or r.status <> 'pending' then
    raise exception 'Biên lai này đã được xử lý';
  end if;
  if not p_ok and v_reply is null then
    raise exception 'Hãy ghi lý do để khách biết cần làm gì';
  end if;
  select * into o from public.payment_order(r.payment_code);
  update public.payment_receipts set status = case when p_ok then 'approved' else 'rejected' end, reply = v_reply, decided_by = auth.uid(), decided_at = now() where id = r.id;
  if not p_ok then
    perform public.notify(r.user_id, 'payment', format('Biên lai đơn %s chưa được duyệt', r.payment_code), v_reply, o.link);
    return;
  end if;
  if o.kind = 'kit' then
    perform public.update_kit_order(o.id, 'PAID');
  elsif o.kind = 'premium' then
    perform public.update_premium_order(o.id, 'confirm_paid');
    perform public.notify(r.user_id, 'payment', 'Đã nhận thanh toán, gói của bạn đã kích hoạt', null, o.link);
  else
    perform public.update_custom_request(o.id, 'confirm_paid');
    perform public.notify(r.user_id, 'payment', format('Đã nhận thanh toán yêu cầu %s', r.payment_code), null, o.link);
  end if;
end $fn$;

/* Tiền tự về hoặc đơn bị huỷ thì biên lai đang chờ không còn gì để duyệt */
create function public.close_payment_receipts() returns trigger
language plpgsql security definer set search_path = '' as $fn$
begin
  update public.payment_receipts set status = 'closed', decided_at = now() where payment_code = new.payment_code and status = 'pending';
  return null;
end $fn$;
create trigger premium_orders_receipts after update of status on public.premium_orders for each row when (new.status <> old.status and new.status <> 'pending') execute function public.close_payment_receipts();
create trigger kit_orders_receipts after update of status on public.kit_orders for each row when (new.status <> old.status and new.status <> 'PENDING_PAYMENT') execute function public.close_payment_receipts();
create trigger custom_requests_receipts after update of status on public.custom_requests for each row when (new.status <> old.status and new.status <> 'quoted') execute function public.close_payment_receipts();

revoke execute on function public.payment_order(text), public.close_payment_receipts() from public, anon, authenticated;
revoke execute on function public.update_kit_order(uuid, text, text, text), public.set_kit_tracking(uuid, text, text), public.rate_kit_order(uuid, integer, text),
  public.pack_kit_request(bigint), public.ship_kit_request(bigint, text, text), public.kit_seller_stats(), public.kit_request_disputed(bigint),
  public.my_payment(text), public.send_payment_receipt(text, text, text), public.decide_payment_receipt(bigint, boolean, text) from public, anon;
grant execute on function public.update_kit_order(uuid, text, text, text), public.set_kit_tracking(uuid, text, text), public.rate_kit_order(uuid, integer, text),
  public.pack_kit_request(bigint), public.ship_kit_request(bigint, text, text), public.kit_seller_stats(), public.kit_request_disputed(bigint),
  public.my_payment(text), public.send_payment_receipt(text, text, text), public.decide_payment_receipt(bigint, boolean, text) to authenticated;

-- 6. Kho ảnh biên lai riêng tư (bỏ qua khi không có schema storage)
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Không có schema storage: bỏ qua phần kho ảnh';
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('payment-receipts', 'payment-receipts', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  execute $p$create policy payment_receipts_upload on storage.objects for insert to authenticated
    with check (bucket_id = 'payment-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
  execute $p$create policy payment_receipts_view on storage.objects for select to authenticated
    using (bucket_id = 'payment-receipts' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())))$p$;
  -- Chỉ dọn được ảnh chưa gắn vào biên lai nào
  execute $p$create policy payment_receipts_remove on storage.objects for delete to authenticated
    using (bucket_id = 'payment-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text
           and not exists (select 1 from public.payment_receipts r where r.photo = name))$p$;
end
$do$;

notify pgrst, 'reload schema';
