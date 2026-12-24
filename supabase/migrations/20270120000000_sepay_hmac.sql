-- Webhook SePay ký bằng HMAC-SHA256, và đơn hàng báo trạng thái qua Supabase Realtime.
--
--   * Trước đây webhook chỉ gửi khoá API: ai đọc được một yêu cầu là gửi giả được mãi. Với HMAC, SePay ký "<thời điểm>.<nội dung>"
--     bằng khoá bí mật; sửa một ký tự hoặc gửi lại sau 5 phút đều bị từ chối.
--   * HMAC cần khoá gốc chứ không dùng bản băm được, nên khoá nằm trong Supabase Vault (mã hoá), không ai đọc được qua API.
--   * Phần xử lý tiền (khoá đơn FOR UPDATE, so số tiền, cộng hạn, chống ghi trùng) giữ nguyên, tách ra sepay_apply() để hai cách
--     chứng thực dùng chung. Khoá API vẫn chạy cho tới khi chuyển xong.
--
-- Đặt khoá (SQL Editor, cùng khoá với ô Secret Key ở SePay):  select public.set_sepay_hmac_secret('<khoá ít nhất 32 ký tự>');
-- Bỏ khoá API sau khi HMAC đã chạy:                            delete from public.payment_secrets where name = 'sepay_api_key';

-- ---------------------------------------------------------------- xử lý giao dịch
-- Ghi một giao dịch SePay đã được chứng thực. Trả về: applied | partial | review | duplicate | ignored.
create function public.sepay_apply(p_tx jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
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
      perform public.notify(o.member_id, 'payment', 'Đã nhận thanh toán, gói của bạn đã kích hoạt',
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
revoke execute on function public.sepay_apply(jsonb) from public, anon, authenticated;

create or replace function public.sepay_ingest(p_key text, p_tx jsonb)
returns text language plpgsql security definer set search_path = '' as $fn$
begin
  if p_key is null or not exists (
    select 1 from public.payment_secrets where name = 'sepay_api_key' and hash = sha256(convert_to(p_key, 'UTF8'))) then
    raise exception 'forbidden';
  end if;
  return public.sepay_apply(p_tx);
end $fn$;

-- ---------------------------------------------------------------- chữ ký
-- HMAC-SHA256 theo RFC 2104, chỉ dùng hàm có sẵn (pgcrypto nằm ở schema khác nhau giữa Supabase và máy cá nhân)
create function public.hmac_sha256(p_key bytea, p_msg bytea)
returns bytea language plpgsql immutable strict parallel safe set search_path = '' as $fn$
declare
  k bytea := case when length(p_key) > 64 then sha256(p_key) else p_key end;
  ipad bytea := decode(repeat('36', 64), 'hex');
  opad bytea := decode(repeat('5c', 64), 'hex');
begin
  for i in 0 .. length(k) - 1 loop
    ipad := set_byte(ipad, i, get_byte(k, i) # 54);
    opad := set_byte(opad, i, get_byte(k, i) # 92);
  end loop;
  return sha256(opad || sha256(ipad || p_msg));
end $fn$;
revoke execute on function public.hmac_sha256(bytea, bytea) from public, anon, authenticated;

create function public.set_sepay_hmac_secret(p_secret text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_id uuid;
begin
  -- Chạy từ SQL Editor (không có JWT) hoặc bởi admin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not public.is_admin() then
    raise exception 'Chỉ admin đặt khoá SePay';
  end if;
  if p_secret is null or char_length(btrim(p_secret)) < 32 then
    raise exception 'Khoá SePay cần ít nhất 32 ký tự ngẫu nhiên';
  end if;
  select id into v_id from vault.secrets where name = 'sepay_hmac_secret';
  if v_id is null then
    perform vault.create_secret(btrim(p_secret), 'sepay_hmac_secret', 'Khoá ký webhook SePay');
  else
    perform vault.update_secret(v_id, btrim(p_secret));
  end if;
end $fn$;
revoke execute on function public.set_sepay_hmac_secret(text) from public, anon;
grant execute on function public.set_sepay_hmac_secret(text) to authenticated;

-- p_body phải là nội dung nguyên văn SePay gửi: chữ ký tính trên từng byte, đọc JSON rồi ghi lại sẽ khác.
-- p_signature là đầu mục X-SePay-Signature ("sha256=<hex>"), p_timestamp là X-SePay-Timestamp (giây).
create function public.sepay_ingest_signed(p_body text, p_signature text, p_timestamp text)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  v_secret text;
  v_want text;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'sepay_hmac_secret';
  if v_secret is null or p_body is null or p_signature is null or p_timestamp is null or p_timestamp !~ '^[0-9]{1,12}$' then
    raise exception 'forbidden';
  end if;
  v_want := 'sha256=' || encode(public.hmac_sha256(convert_to(v_secret, 'UTF8'), convert_to(p_timestamp || '.' || p_body, 'UTF8')), 'hex');
  -- So bản băm của hai chuỗi để thời gian so sánh không lộ chữ ký đúng tới ký tự nào
  if sha256(convert_to(lower(btrim(p_signature)), 'UTF8')) <> sha256(convert_to(v_want, 'UTF8')) then
    raise exception 'forbidden';
  end if;
  if abs(extract(epoch from now()) - p_timestamp::bigint) > 300 then
    raise exception 'forbidden: quá 5 phút';
  end if;
  return public.sepay_apply(p_body::jsonb);
end $fn$;
revoke execute on function public.sepay_ingest_signed(text, text, text) from public;
-- Webhook gọi bằng khoá công khai (vai trò anon); quyền thật nằm ở chữ ký được kiểm bên trong
grant execute on function public.sepay_ingest_signed(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------- Realtime
-- Trang thanh toán nghe hai bảng này để biết ngay khi đơn đổi trạng thái. RLS vẫn áp dụng: ai chỉ nghe được đơn của mình.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.premium_orders, public.custom_requests;
  end if;
end $$;
