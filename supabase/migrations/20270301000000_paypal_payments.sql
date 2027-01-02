-- Thanh toán quốc tế qua PayPal (Orders API v2) cho gói Pro và Business, song song với chuyển khoản VietQR.
--
--   * PayPal không nhận đồng Việt Nam, nên mỗi gói có thêm giá USD (premium_plans.price_usd). Gói chưa đặt giá USD thì không bán qua PayPal.
--   * Đơn vẫn là premium_orders và đi qua create_premium_order(), nên luật bán gói, mã giảm giá, hoa hồng giới thiệu giữ nguyên.
--   * payment_transactions ghi từng lệnh PayPal của một đơn. fn_complete_paypal_payment() kích hoạt gói, gọi lại bao nhiêu lần cũng chỉ cộng hạn một lần.
--   * Máy chủ web không giữ service role. Nó gọi các hàm paypal_* bằng PAYPAL_DB_KEY, cơ sở dữ liệu chỉ lưu bản băm, giống khoá API SePay.
--
-- Đặt khoá (SQL Editor, cùng giá trị với biến PAYPAL_DB_KEY ở nơi chạy trang): select public.set_paypal_db_key('<khoá ít nhất 32 ký tự>');
-- Cài đặt đầy đủ: docs/PAYPAL.md

alter table public.premium_plans add column price_usd numeric(10, 2) check (price_usd >= 1);

create table public.payment_transactions (
  id                uuid primary key default gen_random_uuid(),
  -- Xoá tài khoản thì giữ lại dấu vết dòng tiền, chỉ bỏ liên kết tới người và đơn
  user_id           uuid references public.profiles (id) on delete set null,
  order_id          uuid references public.premium_orders (id) on delete set null,
  paypal_order_id   varchar(64) not null unique,
  paypal_capture_id varchar(64) unique,
  amount            numeric(10, 2) not null check (amount > 0),
  currency          char(3) not null default 'USD' check (currency = 'USD'),
  status            text not null default 'CREATED' check (status in ('CREATED', 'COMPLETED', 'FAILED', 'REFUNDED')),
  -- Việc quản trị viên cần biết: đã thu mà không kích hoạt được, hoàn một phần…
  note              text,
  raw_payload       jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (status not in ('COMPLETED', 'REFUNDED') or paypal_capture_id is not null)
);
create index payment_transactions_order_idx on public.payment_transactions (order_id, created_at desc);
create index payment_transactions_user_idx on public.payment_transactions (user_id);
create index payment_transactions_created_idx on public.payment_transactions (created_at desc);
alter table public.payment_transactions enable row level security;
create policy payment_transactions_read on public.payment_transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
revoke all on public.payment_transactions from public, anon, authenticated;
-- raw_payload có tên và email tài khoản PayPal của người trả: chỉ xem trong SQL Editor
grant select (id, user_id, order_id, paypal_order_id, paypal_capture_id, amount, currency, status, note, created_at, updated_at)
  on public.payment_transactions to authenticated;

create function public.set_paypal_db_key(p_key text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  -- Chạy từ SQL Editor (không có JWT) hoặc bởi admin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not public.is_admin() then
    raise exception 'Chỉ admin đặt khoá PayPal';
  end if;
  if p_key is null or char_length(btrim(p_key)) < 32 then
    raise exception 'Khoá PayPal cần ít nhất 32 ký tự ngẫu nhiên';
  end if;
  insert into public.payment_secrets (name, hash) values ('paypal_db_key', sha256(convert_to(btrim(p_key), 'UTF8')))
  on conflict (name) do update set hash = excluded.hash, updated_at = now();
end $fn$;

create function public.paypal_check_key(p_key text)
returns void language plpgsql stable security definer set search_path = '' as $fn$
begin
  if p_key is null or not exists (
    select 1 from public.payment_secrets where name = 'paypal_db_key' and hash = sha256(convert_to(p_key, 'UTF8'))) then
    raise exception 'forbidden';
  end if;
end $fn$;

/*
 * Người mua bấm nút PayPal: tạo đơn gói, hoặc dùng lại đơn đang chờ, rồi tính số USD phải trả. Trình duyệt chỉ gửi mã gói, không gửi số tiền.
 * Mã giảm giá và khuyến mãi bớt bao nhiêu phần trăm giá đồng thì bớt bấy nhiêu phần trăm giá USD.
 * Trả thêm lệnh PayPal đang mở của đúng đơn và số tiền này (bấm nhiều lần thì dùng lại) và khoá chống tạo trùng gửi kèm cho PayPal.
 */
create function public.paypal_begin(p_plan_id text, p_code text default null)
returns jsonb language plpgsql security definer set search_path = '' as $fn$
declare
  v_usd numeric;
  v_name text;
  v_amount numeric(10, 2);
  o public.premium_orders;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập để mua gói';
  end if;
  select price_usd, name_vi into v_usd, v_name from public.premium_plans where id = p_plan_id and active;
  if v_usd is null then
    raise exception 'Gói này chưa bán qua PayPal';
  end if;
  -- Bấm nhiều lần cùng lúc: lần sau chờ lần trước tạo đơn xong rồi dùng lại đơn đó
  perform pg_advisory_xact_lock(hashtext('paypal:' || auth.uid()));
  o := public.create_premium_order(p_plan_id, p_code);
  if exists (select 1 from public.payment_transactions t where t.order_id = o.id and t.status = 'CREATED' and t.paypal_capture_id is not null) then
    raise exception 'PayPal đang xử lý khoản tiền bạn đã trả cho gói này. Gói tự kích hoạt khi xong, bạn đừng trả thêm lần nữa';
  end if;
  v_amount := round(v_usd * o.price_vnd / nullif(o.price_vnd + o.discount_vnd, 0), 2);
  if v_amount is null or v_amount <= 0 then
    raise exception 'Đơn này không trả qua PayPal được';
  end if;
  return jsonb_build_object(
    'order_id', o.id, 'code', o.payment_code, 'name', v_name, 'amount', to_char(v_amount, 'FM9999990.00'),
    -- Lệnh PayPal hết hạn sau 3 giờ nếu khách chưa duyệt, nên chỉ dùng lại lệnh dưới 2 giờ
    'paypal_order_id', (select t.paypal_order_id from public.payment_transactions t
       where t.order_id = o.id and t.status = 'CREATED' and t.amount = v_amount and t.created_at > now() - interval '2 hours'
       order by t.created_at desc limit 1),
    'request_id', format('%s-%s-%s', o.id, v_amount, (select count(*) from public.payment_transactions t where t.order_id = o.id)));
end $fn$;

/* Ghi lệnh PayPal vừa tạo. Số tiền là số máy chủ đã gửi cho PayPal, về sau đối chiếu với số tiền thật sự thu được. */
create function public.paypal_record(p_key text, p_order_id uuid, p_paypal_order_id varchar, p_amount numeric, p_raw_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.paypal_check_key(p_key);
  insert into public.payment_transactions (user_id, order_id, paypal_order_id, amount, raw_payload)
  select o.member_id, o.id, p_paypal_order_id, p_amount, p_raw_payload from public.premium_orders o where o.id = p_order_id
  -- Bấm hai lần cùng lúc: PayPal trả về cùng một lệnh cho hai yêu cầu
  on conflict (paypal_order_id) do nothing;
end $fn$;

/*
 * Hỏi trước khi thu tiền, để không thu của đơn đã huỷ, đã trả bằng cách khác, hoặc của người đang còn hạn gói đó.
 * p_user: người đang bấm, phải là chủ đơn. Webhook không có người bấm nên để trống.
 * Trả về: ready | paid | closed | missing.
 */
create function public.paypal_ready(p_key text, p_paypal_order_id varchar, p_user uuid default null)
returns text language plpgsql stable security definer set search_path = '' as $fn$
declare
  t public.payment_transactions;
  o record;
begin
  perform public.paypal_check_key(p_key);
  select * into t from public.payment_transactions where paypal_order_id = p_paypal_order_id;
  if t.id is null or (p_user is not null and t.user_id is distinct from p_user) then
    return 'missing';
  end if;
  select x.status, pl.tier, p.premium_until, p.business_until into o
    from public.premium_orders x join public.premium_plans pl on pl.id = x.plan_id join public.profiles p on p.id = x.member_id
   where x.id = t.order_id;
  return case
    when t.status = 'COMPLETED' and o.status = 'paid' then 'paid'
    when t.status in ('COMPLETED', 'REFUNDED') or o.status is distinct from 'pending' then 'closed'
    when coalesce(o.business_until > now(), false) or (o.tier <> 'business' and coalesce(o.premium_until > now(), false)) then 'closed'
    else 'ready' end;
end $fn$;

/*
 * Tiền PayPal đã về: ghi giao dịch và kích hoạt gói, tất cả trong một giao dịch cơ sở dữ liệu.
 * p_raw_payload là câu trả lời của lệnh capture, hoặc sự kiện webhook PAYMENT.CAPTURE.COMPLETED đã xác minh chữ ký.
 * Trả về: applied    đã kích hoạt
 *         duplicate  lệnh này đã xử lý trước đó, không làm gì thêm
 *         review     đã nhận tiền nhưng không kích hoạt được (đơn đã huỷ, đã trả cách khác, sai số tiền): quản trị viên hoàn lại
 *         unknown    không có lệnh PayPal này
 */
create function public.fn_complete_paypal_payment(p_paypal_order_id varchar, p_paypal_capture_id varchar, p_raw_payload jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  t public.payment_transactions;
  o public.premium_orders;
  c jsonb;
  v_note text;
  v_until timestamptz;
begin
  -- Khoá dòng giao dịch: trình duyệt và webhook báo cùng lúc thì bên sau chờ, rồi thấy COMPLETED và bỏ qua
  select * into t from public.payment_transactions where paypal_order_id = p_paypal_order_id for update;
  if t.id is null then
    return 'unknown';
  end if;
  if t.status in ('COMPLETED', 'REFUNDED') then
    return 'duplicate';
  end if;

  select x into c from (
    select p_raw_payload -> 'resource' as x
    union all
    select jsonb_path_query(p_raw_payload, '$.purchase_units[*].payments.captures[*]')) s
   where x ->> 'id' = p_paypal_capture_id limit 1;
  if c is null or c ->> 'status' is distinct from 'COMPLETED' then
    raise exception 'Dữ liệu PayPal không có khoản thu % đã hoàn tất', p_paypal_capture_id;
  end if;

  select * into o from public.premium_orders where id = t.order_id for update;
  v_note := case
    when c #>> '{amount,currency_code}' is distinct from t.currency or (c #>> '{amount,value}')::numeric is distinct from t.amount
      then format('Số tiền thu được %s %s khác số phải trả', c #>> '{amount,value}', c #>> '{amount,currency_code}')
    when o.id is null then 'Đơn không còn'
    when o.status <> 'pending' then format('Đơn đã ở trạng thái %s', o.status) end;

  update public.payment_transactions
     set status = 'COMPLETED', paypal_capture_id = p_paypal_capture_id, raw_payload = p_raw_payload, note = v_note, updated_at = now()
   where id = t.id;

  if v_note is not null then
    perform public.notify_admins_payment(format('PayPal đã thu $%s, cần hoàn tiền hoặc xử lý tay', t.amount), concat_ws(' · ', o.payment_code, p_paypal_capture_id, v_note));
    perform public.notify(t.user_id, 'payment', format('Đã nhận $%s qua PayPal nhưng chưa kích hoạt được gói', t.amount),
      'Ban quản trị đã được báo để kiểm tra và hoàn lại tiền qua PayPal nếu đơn không còn hiệu lực.', '/nang-cap#don');
    return 'review';
  end if;

  select greatest(coalesce(premium_until, now()), now()) + make_interval(months => o.months) into v_until
    from public.profiles where id = o.member_id;
  perform set_config('opencosmetic.premium_grant', 'on', true);
  update public.profiles set premium_until = v_until where id = o.member_id;
  perform set_config('opencosmetic.premium_grant', 'off', true);
  -- Các trigger sẵn có của premium_orders lo phần còn lại: hạn Business, hoa hồng giới thiệu, email, đóng biên lai đang chờ
  update public.premium_orders set status = 'paid', paid_at = now(), confirmed_by = null where id = o.id;
  -- Thư xác nhận ghi đúng số tiền khách đã trả
  update public.email_outbox set data = data || jsonb_build_object('usd', t.amount) where template = 'plan_paid' and ref = o.id::text;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('premium_order', o.id::text, 'pending', 'paid', null, format('PayPal %s · $%s · premium tới %s', p_paypal_capture_id, t.amount, to_char(v_until, 'YYYY-MM-DD')));
  perform public.notify(o.member_id, 'payment', 'Đã nhận thanh toán, gói của bạn đã kích hoạt',
    'Gói Pro còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '.', '/nang-cap#don');
  return 'applied';
end $fn$;

/* Cửa để máy chủ web gọi fn_complete_paypal_payment: có khoá mới vào được */
create function public.paypal_complete(p_key text, p_paypal_order_id varchar, p_paypal_capture_id varchar, p_raw_payload jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.paypal_check_key(p_key);
  return public.fn_complete_paypal_payment(p_paypal_order_id, p_paypal_capture_id, p_raw_payload);
end $fn$;

/* PayPal từ chối khoản thu: lệnh này hỏng, lần bấm sau tạo lệnh mới. Lệnh đã thu được tiền thì không đổi. */
create function public.paypal_failed(p_key text, p_paypal_order_id varchar, p_raw_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.paypal_check_key(p_key);
  update public.payment_transactions set status = 'FAILED', note = null, raw_payload = p_raw_payload, updated_at = now()
   where paypal_order_id = p_paypal_order_id and status = 'CREATED';
end $fn$;

/* PayPal giữ khoản thu để xét duyệt: ghi mã khoản thu lại, để trong lúc chờ không mời khách trả lần nữa */
create function public.paypal_pending(p_key text, p_paypal_order_id varchar, p_paypal_capture_id varchar, p_raw_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.paypal_check_key(p_key);
  update public.payment_transactions
     set paypal_capture_id = p_paypal_capture_id, note = 'PayPal đang xét duyệt khoản tiền này', raw_payload = p_raw_payload, updated_at = now()
   where paypal_order_id = p_paypal_order_id and status = 'CREATED';
end $fn$;

/*
 * Tiền đã trả lại khách, do quản trị viên hoàn ở PayPal hoặc khách khiếu nại với PayPal. p_refunded là tổng đã hoàn tới lúc này.
 * Chỉ ghi lại và báo quản trị viên. Hạn gói không tự rút, vì có khi hoàn tiền là để xin lỗi khách.
 */
create function public.paypal_refunded(p_key text, p_paypal_capture_id varchar, p_refunded numeric, p_raw_payload jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  t public.payment_transactions;
  v_full boolean;
  v_note text;
begin
  perform public.paypal_check_key(p_key);
  select * into t from public.payment_transactions where paypal_capture_id = p_paypal_capture_id for update;
  if t.id is null then
    return 'unknown';
  end if;
  v_full := coalesce(p_refunded, t.amount) >= t.amount;
  v_note := case when v_full then 'Đã hoàn toàn bộ' else format('Đã hoàn $%s', p_refunded) end;
  if t.status = 'REFUNDED' or t.note is not distinct from v_note then
    return 'duplicate';
  end if;
  update public.payment_transactions
     set status = case when v_full then 'REFUNDED' else status end, note = v_note, raw_payload = p_raw_payload, updated_at = now()
   where id = t.id;
  perform public.notify_admins_payment(format('PayPal: %s cho khoản $%s', lower(left(v_note, 1)) || substr(v_note, 2), t.amount),
    concat_ws(' · ', (select payment_code from public.premium_orders where id = t.order_id), p_paypal_capture_id, 'Hạn gói của khách chưa bị rút'));
  return 'applied';
end $fn$;

-- fn_complete_paypal_payment không có khoá nên không ai gọi thẳng được qua API, nếu không thì ai cũng tự kích hoạt gói cho mình
revoke execute on function public.fn_complete_paypal_payment(varchar, varchar, jsonb), public.paypal_check_key(text) from public, anon, authenticated;
revoke execute on function public.set_paypal_db_key(text), public.paypal_begin(text, text) from public, anon;
grant execute on function public.set_paypal_db_key(text), public.paypal_begin(text, text) to authenticated;
revoke execute on function public.paypal_record(text, uuid, varchar, numeric, jsonb), public.paypal_ready(text, varchar, uuid), public.paypal_complete(text, varchar, varchar, jsonb),
  public.paypal_pending(text, varchar, varchar, jsonb), public.paypal_failed(text, varchar, jsonb), public.paypal_refunded(text, varchar, numeric, jsonb) from public;
grant execute on function public.paypal_record(text, uuid, varchar, numeric, jsonb), public.paypal_ready(text, varchar, uuid), public.paypal_complete(text, varchar, varchar, jsonb),
  public.paypal_pending(text, varchar, varchar, jsonb), public.paypal_failed(text, varchar, jsonb), public.paypal_refunded(text, varchar, numeric, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
