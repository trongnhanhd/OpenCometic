-- Thanh toán tự động qua SePay (https://sepay.vn): SePay theo dõi tài khoản ngân hàng nhận tiền và gọi webhook
-- /api/sepay/webhook mỗi khi có tiền vào. Webhook gọi sepay_ingest() để ghi giao dịch và tự xác nhận đơn:
--   * premium_orders  (mã PRxxxxxxxx): đủ tiền thì kích hoạt / cộng thời hạn gói Pro như khi admin xác nhận.
--   * custom_requests (mã OCxxxxxxxx): yêu cầu đã báo giá, đủ tiền thì chuyển sang "đã thanh toán".
-- Mã đơn tìm trong nội dung chuyển khoản; chuyển nhiều lần cho cùng mã thì cộng dồn.
-- Giao dịch không khớp đơn nào, thiếu tiền, hoặc đơn đã huỷ / đã xử lý được giữ lại để admin xem ở /admin/premium.
-- Bộ kit không đi qua đây: tiền bộ kit chuyển thẳng cho người bán.
--
-- Khoá API của webhook chỉ lưu dạng băm SHA-256 trong bảng không ai đọc được qua API.
-- Đặt khoá (chạy trong SQL Editor của Supabase, khoá giống hệt khoá đã nhập ở SePay):
--   select public.set_sepay_api_key('khoá-ngẫu-nhiên-dài-ít-nhất-32-ký-tự');

create table public.payment_secrets (
  name       text primary key,
  hash       bytea not null,
  updated_at timestamptz not null default now()
);
alter table public.payment_secrets enable row level security;
revoke all on public.payment_secrets from public, anon, authenticated;

create or replace function public.set_sepay_api_key(p_key text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  -- Chạy từ SQL Editor (không có JWT) hoặc bởi admin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not public.is_admin() then
    raise exception 'Chỉ admin đặt khoá SePay';
  end if;
  if p_key is null or char_length(btrim(p_key)) < 32 then
    raise exception 'Khoá SePay cần ít nhất 32 ký tự ngẫu nhiên';
  end if;
  insert into public.payment_secrets (name, hash) values ('sepay_api_key', sha256(convert_to(btrim(p_key), 'UTF8')))
  on conflict (name) do update set hash = excluded.hash, updated_at = now();
end $fn$;
revoke execute on function public.set_sepay_api_key(text) from public, anon;
grant execute on function public.set_sepay_api_key(text) to authenticated;

create table public.bank_transactions (
  id               bigint generated always as identity primary key,
  provider         text not null default 'sepay',
  provider_id      text not null,
  gateway          text,
  account_number   text,
  transaction_at   timestamptz,
  amount_vnd       bigint not null,
  content          text,
  reference_code   text,
  payment_code     text,
  premium_order_id uuid references public.premium_orders (id) on delete set null,
  custom_request_id uuid references public.custom_requests (id) on delete set null,
  -- applied: đã xác nhận đơn · partial: đã ghi, chưa đủ tiền · review: cần admin xem (không khớp, đơn đã huỷ / đã xử lý)
  result           text not null check (result in ('applied', 'partial', 'review')),
  note             text,
  raw              jsonb not null,
  created_at       timestamptz not null default now(),
  unique (provider, provider_id)
);
create index bank_transactions_code_idx on public.bank_transactions (payment_code);
create index bank_transactions_created_idx on public.bank_transactions (created_at desc);
alter table public.bank_transactions enable row level security;
create policy bank_transactions_staff_read on public.bank_transactions for select to authenticated using (public.is_staff());
revoke all on public.bank_transactions from public, anon, authenticated;
grant select on public.bank_transactions to authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing', 'group_buy', 'watch', 'payment'));

-- Báo mọi admin về giao dịch cần xem
create or replace function public.notify_admins_payment(p_title text, p_body text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  a uuid;
begin
  for a in select id from public.profiles where role = 'admin' loop
    perform public.notify(a, 'payment', p_title, p_body, '/admin/premium#giao-dich');
  end loop;
end $fn$;
revoke execute on function public.notify_admins_payment(text, text) from public, anon, authenticated;

-- Nhận một giao dịch từ webhook SePay. Trả về: applied | partial | review | duplicate | ignored.
-- Sai khoá thì báo lỗi "forbidden". Gọi lại cùng giao dịch (SePay gửi lại) không xử lý lần hai.
create or replace function public.sepay_ingest(p_key text, p_tx jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  v_hash bytea;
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
  v_tx_id bigint;
begin
  select hash into v_hash from public.payment_secrets where name = 'sepay_api_key';
  if v_hash is null or p_key is null or sha256(convert_to(p_key, 'UTF8')) <> v_hash then
    raise exception 'forbidden';
  end if;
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

  -- Mã đơn: ưu tiên trường "code" SePay tách sẵn, sau đó mọi chuỗi PR/OC + 8 ký tự hex trong nội dung
  select array_agg(m[1]) into v_candidates
    from regexp_matches(upper(coalesce(p_tx ->> 'code', '') || ' ' || v_content), '((PR|OC)[0-9A-F]{8})', 'g') as m;
  if v_candidates is not null then
    select c into v_code from unnest(v_candidates) with ordinality as t(c, n)
     where exists (select 1 from public.premium_orders where payment_code = c)
        or exists (select 1 from public.custom_requests where payment_code = c)
     order by n limit 1;
  end if;

  if v_code is null then
    v_result := 'review';
    v_note := 'Không tìm thấy mã đơn trong nội dung chuyển khoản';
  elsif v_code like 'PR%' then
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
      perform public.notify(o.member_id, 'payment', 'Đã nhận thanh toán, gói Pro đã kích hoạt',
        'Gói Pro còn hạn đến ' || to_char(v_until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || '.', '/nang-cap#don');
      v_result := 'applied';
      v_note := case when v_paid > o.price_vnd then format('Chuyển dư %s đ', v_paid - o.price_vnd) end;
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
                                        reference_code, payment_code, premium_order_id, custom_request_id, result, note, raw)
  values ('sepay', v_id, left(p_tx ->> 'gateway', 100), left(p_tx ->> 'accountNumber', 50), v_at, v_amount, v_content,
          left(p_tx ->> 'referenceCode', 100), v_code, o.id, q.id, v_result, v_note, p_tx)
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
revoke execute on function public.sepay_ingest(text, jsonb) from public;
-- Webhook gọi bằng khoá công khai (vai trò anon); quyền thật nằm ở khoá API được kiểm tra bên trong
grant execute on function public.sepay_ingest(text, jsonb) to anon, authenticated;
