-- Huỷ đơn thì khách được báo kèm lý do; khách đã chuyển tiền thì gửi khiếu nại hoàn tiền ngay trên đơn.
--   * Một trigger báo cho mọi cách huỷ của ba loại đơn trả tiền cho OpenCosmetic: bộ kit và đặt làm, gói Pro/Business, công thức độc quyền.
--     Tự huỷ thì không báo (notify bỏ qua chính người bấm). Quản trị viên huỷ thì gửi thêm email.
--   * refund_claims: khách ghi tài khoản nhận tiền, quản trị viên chuyển khoản tay rồi đánh dấu, hoặc từ chối có lý do.
--   * Đơn mua của cửa hàng thành viên: người bán giữ tiền, nên khiếu nại đi theo kit_disputes, nay mở cho cả đơn bị từ chối.

alter table public.kit_orders add column cancel_reason text check (char_length(cancel_reason) <= 300);
alter table public.premium_orders add column cancel_reason text check (char_length(cancel_reason) <= 300);

create table public.refund_claims (
  id                bigint generated always as identity primary key,
  payment_code      text not null,
  premium_order_id  uuid references public.premium_orders (id) on delete cascade,
  kit_order_id      uuid references public.kit_orders (id) on delete cascade,
  custom_request_id uuid references public.custom_requests (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  -- Số tiền khách nói đã chuyển, và số trang tự thấy đã về lúc gửi khiếu nại
  amount_vnd        bigint not null check (amount_vnd between 1000 and 1000000000),
  seen_vnd          bigint not null default 0,
  bank_name         text not null check (char_length(bank_name) between 2 and 60),
  account_number    text not null check (account_number ~ '^[0-9A-Z]{4,30}$'),
  account_name      text not null check (char_length(account_name) between 2 and 80),
  photo             text check (char_length(photo) <= 200),
  note              text check (char_length(note) <= 300),
  status            text not null default 'pending' check (status in ('pending', 'refunded', 'rejected')),
  reply             text check (char_length(reply) <= 300),
  decided_by        uuid references public.profiles (id) on delete set null,
  decided_at        timestamptz,
  created_at        timestamptz not null default now(),
  check (num_nonnulls(premium_order_id, kit_order_id, custom_request_id) = 1)
);
-- Đang chờ hoặc đã hoàn thì không gửi thêm; bị từ chối thì gửi lại được
create unique index refund_claims_one_live on public.refund_claims (payment_code) where status <> 'rejected';
create index refund_claims_code_idx on public.refund_claims (payment_code, id desc);
create index refund_claims_status_idx on public.refund_claims (status, created_at);
create index refund_claims_premium_order_id_fk_idx on public.refund_claims (premium_order_id);
create index refund_claims_kit_order_id_fk_idx on public.refund_claims (kit_order_id);
create index refund_claims_custom_request_id_fk_idx on public.refund_claims (custom_request_id);
create index refund_claims_user_id_fk_idx on public.refund_claims (user_id);
create index refund_claims_decided_by_fk_idx on public.refund_claims (decided_by);
alter table public.refund_claims enable row level security;
revoke all on public.refund_claims from anon, authenticated;
grant select on public.refund_claims to authenticated;
create policy refund_claims_read on public.refund_claims for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

/* Đơn đã huỷ có thể có tiền để hoàn. seen: tiền trang biết chắc đã về (sao kê, hoặc đơn từng được ghi đã trả) */
create function public.cancelled_order(p_code text)
returns table (kind text, id uuid, owner uuid, name text, due bigint, seen bigint, link text)
language sql stable security definer set search_path = '' as $fn$
  select o.kind, o.id, o.owner, o.name, o.due, greatest(coalesce(b.total, 0), case when o.paid then o.due else 0 end), o.link
    from (
      select 'kit' as kind, k.id, k.user_id as owner, 'Đơn ' || public.kit_order_name(k.kind) as name, k.total_vnd as due, k.paid_at is not null as paid,
             '/cua-toi/don-hang/' || k.id || '#hoan-tien-' || k.payment_code as link, k.payment_method = 'VIETQR' as by_bank
        from public.kit_orders k where k.payment_code = p_code and k.status = 'CANCELLED'
      union all
      select 'premium', p.id, p.member_id, 'Đơn mua gói', p.price_vnd::bigint, p.paid_at is not null,
             '/nang-cap?huy=' || p.payment_code || '#hoan-tien-' || p.payment_code, true
        from public.premium_orders p where p.payment_code = p_code and p.status = 'cancelled'
      union all
      select 'custom', q.id, q.member_id, 'Yêu cầu công thức', q.price_vnd::bigint, q.paid_at is not null,
             '/exclusive/' || q.id || '#hoan-tien-' || q.payment_code, q.price_vnd is not null
        from public.custom_requests q where q.payment_code = p_code and q.status = 'cancelled') o
    left join lateral (select sum(t.amount_vnd)::bigint as total from public.bank_transactions t
                        where t.premium_order_id = o.id or t.kit_order_id = o.id or t.custom_request_id = o.id) b on true
   -- by_bank sai (COD, chưa báo giá) thì khách chưa có gì để chuyển, trừ khi tiền vẫn về
   where o.by_bank or b.total > 0
$fn$;

/* Đơn đã huỷ của người đang xem kèm khiếu nại gần nhất, để trang đơn hiện nút hoặc tình trạng */
create function public.my_refunds()
returns table (code text, due bigint, seen bigint, has_receipt boolean, claim_status text, amount_vnd bigint, bank_name text, account_number text, reply text, claimed_at timestamptz, decided_at timestamptz)
language sql stable security definer set search_path = '' as $fn$
  select m.code, o.due, o.seen, exists (select 1 from public.payment_receipts r where r.payment_code = m.code),
         c.status, c.amount_vnd, c.bank_name, c.account_number, c.reply, c.created_at, c.decided_at
    from (select payment_code as code from public.kit_orders where user_id = auth.uid() and status = 'CANCELLED'
          union all select payment_code from public.premium_orders where member_id = auth.uid() and status = 'cancelled'
          union all select payment_code from public.custom_requests where member_id = auth.uid() and status = 'cancelled') m
    cross join lateral public.cancelled_order(m.code) o
    left join lateral (select * from public.refund_claims x where x.payment_code = m.code order by x.id desc limit 1) c on true
$fn$;

create function public.open_refund_claim(p_code text, p_amount bigint, p_bank text, p_account text, p_name text, p_note text default null, p_photo text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  o record;
  v_account text := upper(regexp_replace(coalesce(p_account, ''), '[\s.-]', '', 'g'));
  v_photo text := p_photo;
begin
  select * into o from public.cancelled_order(p_code);
  if o.id is null or auth.uid() is null or o.owner is distinct from auth.uid() then
    raise exception 'Không tìm thấy đơn đã huỷ của bạn';
  end if;
  if p_amount is null or p_amount not between 1000 and 1000000000 then
    raise exception 'Hãy ghi số tiền bạn đã chuyển';
  end if;
  if char_length(btrim(coalesce(p_bank, ''))) not between 2 and 60 or v_account !~ '^[0-9A-Z]{4,30}$' or char_length(btrim(coalesce(p_name, ''))) not between 2 and 80 then
    raise exception 'Hãy ghi đủ ngân hàng, số tài khoản và tên chủ tài khoản nhận tiền';
  end if;
  if v_photo is not null and split_part(v_photo, '/', 1) <> auth.uid()::text then
    raise exception 'Ảnh không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(hashtext('refund:' || p_code));
  if exists (select 1 from public.refund_claims where payment_code = p_code and status <> 'rejected') then
    raise exception 'Đơn này đã có khiếu nại hoàn tiền';
  end if;
  if (select count(*) from public.refund_claims where payment_code = p_code) >= 5 then
    raise exception 'Bạn đã gửi 5 khiếu nại cho đơn này. Hãy liên hệ ban quản trị';
  end if;
  -- Đã gửi biên lai trước khi đơn bị huỷ thì dùng lại ảnh đó
  v_photo := coalesce(v_photo, (select r.photo from public.payment_receipts r where r.payment_code = p_code and r.user_id = auth.uid() order by r.id desc limit 1));
  if v_photo is null and o.seen = 0 then
    raise exception 'Hãy kèm ảnh biên lai chuyển khoản';
  end if;
  insert into public.refund_claims (payment_code, premium_order_id, kit_order_id, custom_request_id, user_id, amount_vnd, seen_vnd, bank_name, account_number, account_name, photo, note)
  values (p_code, case when o.kind = 'premium' then o.id end, case when o.kind = 'kit' then o.id end, case when o.kind = 'custom' then o.id end,
          auth.uid(), p_amount, o.seen, btrim(p_bank), v_account, btrim(p_name), v_photo, nullif(btrim(left(p_note, 300)), ''));
  perform public.notify(a.id, 'payment', format('Khiếu nại hoàn tiền đơn %s', p_code), format('Khách báo đã chuyển %s.', public.vnd_text(p_amount)), '/admin/don-hang?loai=hoan-tien')
    from public.profiles a where a.role = 'admin';
end $fn$;

create function public.decide_refund_claim(p_id bigint, p_ok boolean, p_reply text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  c public.refund_claims;
  o record;
  v_reply text := nullif(btrim(left(p_reply, 300)), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xử lý được khiếu nại hoàn tiền' using errcode = '42501';
  end if;
  select * into c from public.refund_claims where id = p_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'Khiếu nại này đã được xử lý';
  end if;
  if p_ok is null or not p_ok and v_reply is null then
    raise exception 'Hãy ghi lý do để khách biết cần làm gì';
  end if;
  update public.refund_claims set status = case when p_ok then 'refunded' else 'rejected' end, reply = v_reply, decided_by = auth.uid(), decided_at = now() where id = c.id;
  select * into o from public.cancelled_order(c.payment_code);
  perform public.notify(c.user_id, 'payment',
    case when p_ok then format('Đã hoàn %s cho đơn %s', public.vnd_text(c.amount_vnd), c.payment_code) else format('Khiếu nại hoàn tiền đơn %s chưa được chấp nhận', c.payment_code) end,
    concat_ws(' ', case when p_ok then format('Tiền chuyển về %s, tài khoản đuôi %s.', c.bank_name, right(c.account_number, 4)) end, v_reply), o.link);
end $fn$;

/* Quản trị viên huỷ đơn bộ kit, đặt làm hoặc đơn gói kèm lý do cho khách */
create function public.cancel_order(p_code text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_reason text := nullif(btrim(left(p_reason, 300)), '');
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên huỷ được đơn của khách' using errcode = '42501';
  end if;
  if v_reason is null then
    raise exception 'Hãy ghi lý do huỷ để khách biết';
  end if;
  update public.kit_orders set cancel_reason = v_reason where payment_code = p_code and status <> 'CANCELLED' returning id into v_id;
  if v_id is not null then
    perform public.update_kit_order(v_id, 'CANCELLED');
    return;
  end if;
  update public.premium_orders set cancel_reason = v_reason where payment_code = p_code and status = 'pending' returning id into v_id;
  if v_id is null then
    raise exception 'Đơn này không huỷ được nữa';
  end if;
  perform public.update_premium_order(v_id, 'cancel');
end $fn$;

create function public.order_cancelled_news()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  c record;
  v_owner uuid;
  v_what text;
  v_why text;
  v_link text;
  v_late boolean := false;
begin
  select * into c from public.cancelled_order(new.payment_code);
  if tg_table_name = 'kit_orders' then
    v_owner := new.user_id;
    v_what := 'Đơn ' || public.kit_order_name(new.kind);
    v_why := new.cancel_reason;
    v_link := '/cua-toi/don-hang/' || new.id;
    v_late := coalesce(old.hold_until < now(), false) and not public.is_admin();
  elsif tg_table_name = 'premium_orders' then
    v_owner := new.member_id;
    v_what := 'Đơn mua gói';
    v_why := new.cancel_reason;
    v_link := '/nang-cap#don';
  else
    v_owner := new.member_id;
    v_what := 'Yêu cầu công thức';
    -- Ghi chú cũ là lời kèm báo giá, không phải lý do huỷ
    v_why := case when new.staff_note is distinct from old.staff_note then new.staff_note end;
    v_link := '/exclusive/' || new.id;
  end if;
  -- Tự huỷ thì không cần báo lại
  if v_owner is null or v_owner is not distinct from auth.uid() then
    return null;
  end if;
  perform public.notify(v_owner, 'payment', format(case when v_late then '%s %s đã huỷ vì quá hạn trả tiền' else '%s %s đã huỷ' end, v_what, new.payment_code),
    concat_ws(' ', 'Lý do: ' || rtrim(left(v_why, 250), '. ') || '.',
      case when c.seen > 0 then format('Bạn đã chuyển %s. Mở đơn và bấm Khiếu nại hoàn tiền để nhận lại.', public.vnd_text(c.seen))
           when c.id is not null then 'Đừng chuyển tiền cho mã này nữa. Nếu đã chuyển, hãy mở đơn và bấm Khiếu nại hoàn tiền.'
           else 'Bạn không phải trả tiền cho đơn này.' end),
    coalesce(c.link, v_link));
  if auth.uid() is not null and public.is_staff() then
    insert into public.email_outbox (user_id, template, ref, data)
    values (v_owner, 'order_cancelled', new.id::text,
            jsonb_build_object('name', v_what, 'code', new.payment_code, 'reason', left(v_why, 300), 'amount', c.seen, 'refund', c.id is not null, 'path', coalesce(c.link, v_link)))
    on conflict (template, ref) do nothing;
  end if;
  return null;
end $fn$;
create trigger kit_orders_cancelled after update of status on public.kit_orders
  for each row when (new.status = 'CANCELLED' and old.status <> 'CANCELLED') execute function public.order_cancelled_news();
create trigger premium_orders_cancelled after update of status on public.premium_orders
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled') execute function public.order_cancelled_news();
create trigger custom_requests_cancelled after update of status on public.custom_requests
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled') execute function public.order_cancelled_news();

/* Tiền về sau khi đơn đã huỷ: chỉ khách mới biết tài khoản nhận lại, nên báo họ gửi khiếu nại */
create function public.late_money_news()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  perform public.notify(o.owner, 'payment', format('Đã nhận %s cho đơn %s đã huỷ', public.vnd_text(new.amount_vnd), new.payment_code), 'Mở đơn và bấm Khiếu nại hoàn tiền để nhận lại.', o.link)
    from public.cancelled_order(new.payment_code) o;
  return null;
end $fn$;
create trigger bank_transactions_late after insert on public.bank_transactions
  for each row when (new.result = 'review' and new.payment_code is not null) execute function public.late_money_news();

alter table public.email_outbox drop constraint email_outbox_template_check;
alter table public.email_outbox add constraint email_outbox_template_check check (template in
  ('plan_paid', 'request_quoted', 'request_paid', 'request_shipped', 'request_delivered', 'proposal_new', 'proposal_accepted', 'formula_delivered', 'order_cancelled'));

-- Đơn mua của cửa hàng thành viên bị từ chối sau khi khách đã chuyển khoản
alter table public.kit_disputes drop constraint kit_disputes_kind_check;
alter table public.kit_disputes add constraint kit_disputes_kind_check check (kind in ('khong-nhan', 'thieu-sai', 'hu-hong', 'chua-hoan', 'khac'));

-- Sửa vài dòng trong các hàm có sẵn, phần còn lại giữ nguyên; không tìm thấy dòng cần sửa thì dừng
do $do$
declare
  r record;
  d text;
begin
  for r in select * from (values
    -- Báo huỷ nay do trigger làm, bỏ lời báo cũ để khách không nhận hai lần
    ('public.update_kit_order(uuid, text, text, text)', $a$if p_status = 'COMPLETED' and not v_admin then$a$, $b$if p_status = 'CANCELLED' or p_status = 'COMPLETED' and not v_admin then$b$),
    ('public.update_kit_order(uuid, text, text, text)', $a$when 'COMPLETED' then 'Đơn %s %s đã hoàn tất'
      else 'Đơn %s %s đã huỷ' end$a$, $b$else 'Đơn %s %s đã hoàn tất' end$b$),
    ('public.run_made_groups()', $a$    perform public.notify(o.user_id, 'payment', format('Đơn đặt chung %s đã huỷ vì quá hạn trả tiền', o.payment_code), o.recipe_title || '. Bạn đừng chuyển tiền cho mã này nữa.', '/cua-toi/don-hang/' || o.id)
      from public.kit_orders o where o.id = v_id;
$a$, ''),
    ('public.kit_requests_guard()', $a$'Mã vận đơn: ' || new.tracking_code end, new.seller_reply)$a$,
     $b$'Mã vận đơn: ' || new.tracking_code end,
          case when new.status = 'declined' and old.payment = 'transfer' then concat_ws(' ', left(new.seller_reply, 350), 'Nếu bạn đã chuyển tiền, hãy mở đơn và bấm Khiếu nại hoàn tiền.') end, new.seller_reply)$b$),
    ('public.open_kit_dispute(bigint, text, text)', $a$(r.status = 'accepted' and r.payment = 'transfer') or$a$,
     $b$(r.status = 'accepted' and r.payment = 'transfer') or (r.status = 'declined' and r.payment = 'transfer' and r.updated_at > now() - interval '14 days') or$b$),
    ('public.open_kit_dispute(bigint, text, text)', 'đơn đã chuyển khoản chờ gửi, hoặc', 'đơn đã chuyển khoản mà chờ gửi hoặc bị từ chối, hoặc')
  ) t(fn, a, b) loop
    d := pg_get_functiondef(r.fn::regprocedure);
    if position(r.a in d) = 0 then
      raise exception 'Không thấy đoạn cần sửa trong %', r.fn;
    end if;
    execute replace(d, r.a, r.b);
  end loop;
end
$do$;

-- Thêm loại việc Khiếu nại hoàn tiền; các dòng khác như bản 20270223000000
create or replace function public.staff_work()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v jsonb;
begin
  if not public.is_staff() then
    return '{}';
  end if;
  v := jsonb_build_object(
    'recipes', (select count(*) from public.recipes where status = 'pending_review' and published_at is null),
    'taken_down', (select count(*) from public.recipes where status = 'pending_review' and published_at is not null),
    'warnings', (select count(*) from public.safety_warnings where status in ('pending_review', 'needs_changes')),
    'reports', (select count(*) from public.content_reports where status = 'open'),
    'photos', (select count(*) from public.recipe_photos where status = 'pending'),
    'proposals', (select count(*) from public.ingredient_proposals where status = 'pending'),
    'substitutes', (select count(*) from public.ingredient_substitutes where status = 'pending'),
    'suppliers', (select count(*) from public.suppliers where status = 'pending'),
    'claims', (select count(*) from public.supplier_claims where status = 'pending'),
    'posts', (select count(*) from public.forum_posts where status = 'pending'),
    'disputes', (select count(*) from public.kit_disputes where status = 'open'),
    -- Đã báo giá và đang giao thì chờ khách, không phải việc của ban quản trị
    'requests', (select count(*) from public.custom_requests where status in ('submitted', 'paid', 'in_progress')),
    'errors', (select count(*) from public.error_reports where status = 'open')
  );
  if public.is_admin() then
    v := v || jsonb_build_object(
      -- Cùng điều kiện với TO_SHIP trong lib/kit-orders.ts
      'kit_orders', (select count(*) from public.kit_orders where kind <> 'made' and (status = 'PAID' or (status = 'PENDING_PAYMENT' and payment_method = 'COD'))),
      'made_orders', (select count(*) from public.kit_orders where kind = 'made' and (status = 'PAID' or (status = 'PENDING_PAYMENT' and payment_method = 'COD'))),
      'refunds', (select count(*) from public.refund_claims where status = 'pending'),
      'receipts', (select count(*) from public.payment_receipts where status = 'pending'),
      'maker_payouts', (select count(*) from public.made_payouts p join public.kit_orders o on o.id = p.order_id where p.paid_at is null and o.status = 'COMPLETED'),
      'referral_payouts', (select count(*) from public.referral_payouts where status = 'requested'),
      'makers', (select count(*) from public.made_makers where status = 'pending'),
      'experts', (select count(*) from public.maker_profiles where status = 'pending'),
      'formula_orders', (select count(*) from public.formula_orders o where o.status = 'pending_match' and not exists (select 1 from public.order_proposals p where p.order_id = o.id)),
      -- Khách để lại số và đồng ý cho gọi; 90 ngày là khoảng dài nhất trang Khách đăng ký hiện
      'leads', (select count(*) from public.campaign_leads where status = 'new' and contact_ok and phone is not null and created_at > now() - interval '90 days'),
      'appeals', (select count(*) from public.appeals where status = 'open'),
      'nominations', (select count(*) from public.moderator_nominations where status = 'open')
    );
  end if;
  return v;
end $$;

revoke execute on function public.cancelled_order(text), public.order_cancelled_news(), public.late_money_news() from public, anon, authenticated;
revoke execute on function public.my_refunds(), public.open_refund_claim(text, bigint, text, text, text, text, text), public.decide_refund_claim(bigint, boolean, text), public.cancel_order(text, text) from public, anon;
grant execute on function public.my_refunds(), public.open_refund_claim(text, bigint, text, text, text, text, text), public.decide_refund_claim(bigint, boolean, text), public.cancel_order(text, text) to authenticated;

-- Ảnh gắn vào khiếu nại dùng chung kho ảnh biên lai, cũng không xoá được
do $do$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    raise notice 'Không có schema storage: bỏ qua phần kho ảnh';
    return;
  end if;
  execute 'drop policy payment_receipts_remove on storage.objects';
  execute $p$create policy payment_receipts_remove on storage.objects for delete to authenticated
    using (bucket_id = 'payment-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text
           and not exists (select 1 from public.payment_receipts r where r.photo = name)
           and not exists (select 1 from public.refund_claims c where c.photo = name))$p$;
end
$do$;

notify pgrst, 'reload schema';
