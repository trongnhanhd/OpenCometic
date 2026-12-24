-- Hàng đợi email giao dịch (gửi qua Resend từ máy chủ web, xem lib/email.ts).
--   * Trigger ghi vào email_outbox khi đơn gói được thanh toán và khi yêu cầu độc quyền được báo giá, nhận tiền, gửi hàng, hoàn tất.
--   * Máy chủ web gọi claim_emails() bằng một khoá riêng để lấy email cần gửi, rồi báo kết quả bằng finish_email().
--     Nhờ vậy máy chủ web không cần khoá service role (cùng cách với sepay_ingest).
-- Email người nhận đọc từ auth.users lúc gửi, không chép vào hàng đợi.
-- Khoá này máy chủ web tự suy ra từ RESEND_API_KEY; admin bấm "Bật email thông báo" ở /admin/premium để lưu bản băm vào đây.

create table public.email_outbox (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  template   text not null check (template in ('plan_paid', 'request_quoted', 'request_paid', 'request_shipped', 'request_delivered')),
  -- Chống gửi trùng: mỗi sự kiện của một đơn chỉ vào hàng đợi một lần
  ref        text not null,
  data       jsonb not null default '{}',
  attempts   integer not null default 0,
  claimed_at timestamptz,
  sent_at    timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (template, ref)
);
create index email_outbox_user_idx on public.email_outbox (user_id);
create index email_outbox_pending_idx on public.email_outbox (created_at) where sent_at is null;
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from public, anon, authenticated;

-- Tên trigger xếp sau premium_orders_business để hạn gói Business đã được cộng
create or replace function public.premium_orders_email()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  insert into public.email_outbox (user_id, template, ref, data)
  select new.member_id, 'plan_paid', new.id::text,
         jsonb_build_object('plan', pl.name_vi, 'amount', new.price_vnd,
           'until', case when pl.tier = 'business' then p.business_until else p.premium_until end)
    from public.profiles p join public.premium_plans pl on pl.id = new.plan_id
   where p.id = new.member_id
  on conflict (template, ref) do nothing;
  return null;
end $fn$;
revoke execute on function public.premium_orders_email() from public, anon, authenticated;
create trigger premium_orders_email after update of status on public.premium_orders
  for each row when (new.status = 'paid' and old.status <> 'paid') execute function public.premium_orders_email();

create or replace function public.custom_requests_email()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if new.status not in ('quoted', 'paid', 'shipped', 'delivered')
     or (new.status, new.price_vnd) is not distinct from (old.status, old.price_vnd)
     or (new.status <> 'quoted' and new.status = old.status) then
    return null;
  end if;
  insert into public.email_outbox (user_id, template, ref, data)
  values (new.member_id, 'request_' || new.status,
          -- Báo giá lại với giá khác thì gửi email mới
          new.id::text || case when new.status = 'quoted' then ':' || new.price_vnd else '' end,
          jsonb_build_object('id', new.id, 'code', new.payment_code, 'amount', new.price_vnd, 'tracking', new.tracking_code))
  on conflict (template, ref) do nothing;
  return null;
end $fn$;
revoke execute on function public.custom_requests_email() from public, anon, authenticated;
create trigger custom_requests_email after update of status, price_vnd on public.custom_requests
  for each row execute function public.custom_requests_email();

create or replace function public.set_email_outbox_key(p_key text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  -- Chạy từ SQL Editor (không có JWT) hoặc bởi admin
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' and not public.is_admin() then
    raise exception 'Chỉ admin đặt khoá hàng đợi email';
  end if;
  if p_key is null or char_length(btrim(p_key)) < 32 then
    raise exception 'Khoá hàng đợi email cần ít nhất 32 ký tự ngẫu nhiên';
  end if;
  insert into public.payment_secrets (name, hash) values ('email_outbox_key', sha256(convert_to(btrim(p_key), 'UTF8')))
  on conflict (name) do update set hash = excluded.hash, updated_at = now();
end $fn$;
revoke execute on function public.set_email_outbox_key(text) from public, anon;
grant execute on function public.set_email_outbox_key(text) to authenticated;

create or replace function public.check_email_outbox_key(p_key text)
returns void language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_hash bytea;
begin
  select hash into v_hash from public.payment_secrets where name = 'email_outbox_key';
  if v_hash is null or p_key is null or sha256(convert_to(p_key, 'UTF8')) <> v_hash then
    raise exception 'forbidden';
  end if;
end $fn$;
revoke execute on function public.check_email_outbox_key(text) from public, anon, authenticated;

-- Trang quản trị dùng để biết email thông báo đã bật với khoá hiện tại hay chưa
create or replace function public.email_outbox_ready(p_key text)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select public.is_staff() and exists (
    select 1 from public.payment_secrets where name = 'email_outbox_key' and hash = sha256(convert_to(p_key, 'UTF8')))
$fn$;
revoke execute on function public.email_outbox_ready(text) from public, anon;
grant execute on function public.email_outbox_ready(text) to authenticated;

-- Lấy email cần gửi. Email đã lấy mà 10 phút chưa báo kết quả thì được lấy lại; thử tối đa 5 lần.
-- Email cũ hơn 2 ngày bị bỏ qua để không gửi tin đã lỗi thời.
create or replace function public.claim_emails(p_key text, p_limit integer default 10)
returns table (id bigint, email text, template text, data jsonb)
language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.check_email_outbox_key(p_key);
  return query
  with picked as (
    select o.id from public.email_outbox o
     where o.sent_at is null and o.attempts < 5 and o.created_at > now() - interval '2 days'
       and (o.claimed_at is null or o.claimed_at < now() - interval '10 minutes')
     order by o.id limit least(greatest(coalesce(p_limit, 10), 1), 20)
     for update skip locked
  ), claimed as (
    update public.email_outbox o set claimed_at = now(), attempts = o.attempts + 1
      from picked where o.id = picked.id
    returning o.id, o.user_id, o.template, o.data
  )
  select c.id, u.email::text, c.template, c.data
    from claimed c join auth.users u on u.id = c.user_id
   where u.email is not null
   order by c.id;
end $fn$;
revoke execute on function public.claim_emails(text, integer) from public;
grant execute on function public.claim_emails(text, integer) to anon, authenticated;

-- p_error null: đã gửi. p_retry false: lỗi không thể tự hết (ví dụ địa chỉ sai), không thử lại.
create or replace function public.finish_email(p_key text, p_id bigint, p_error text default null, p_retry boolean default true)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.check_email_outbox_key(p_key);
  update public.email_outbox
     set sent_at = case when p_error is null then now() end,
         last_error = left(p_error, 300),
         claimed_at = case when p_error is null then claimed_at end,
         attempts = case when p_error is not null and not p_retry then 5 else attempts end
   where id = p_id and sent_at is null;
end $fn$;
revoke execute on function public.finish_email(text, bigint, text, boolean) from public;
grant execute on function public.finish_email(text, bigint, text, boolean) to anon, authenticated;
