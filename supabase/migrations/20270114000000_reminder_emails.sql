-- Email nhắc hạn cho cửa hàng và người tiếp thị. Trong trang chỉ thấy nhắc khi mở trang, nên việc có hạn được gửi thêm qua email.
--   * shop_reminders(user): việc tới hạn của một người, dùng chung cho thông báo trong trang và email. mail = false thì chỉ báo trong trang.
--   * reminder_emails: mỗi việc chỉ gửi email một lần. Mỗi người mỗi ngày nhận nhiều nhất một thư, gom mọi việc.
--   * claim_reminder_emails / finish_reminder_emails: chỉ tác vụ gửi thư (.github/workflows/reminders.yml, nối thẳng cơ sở dữ liệu)
--     gọi được. Địa chỉ email không đi qua API của trang.
--   * reminder_email_optouts: người đã tắt thư nhắc, ở trang Tài khoản hoặc bằng liên kết trong thư.
-- Chưa cài dịch vụ gửi thư thì không có thư nào được gửi. Xem docs/EMAIL.md.

create function public.shop_reminders(p_user uuid)
returns table (key text, title text, body text, link text, mail boolean)
language sql stable security definer set search_path = '' as $fn$
    -- Cửa hàng còn hoa hồng tới hạn: nhắc mỗi tuần một lần
    select 'shopdue:' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'IYYY-IW'), 'Có hoa hồng tới hạn trả',
           format('%s cho %s người tiếp thị.', public.vnd_text(sum(c.amount_vnd)), count(distinct c.member_id)), '/my/cua-hang#can-tra', true
    from public.shop_commissions c
    where c.owner_id = p_user and c.member_id is not null and c.status = 'pending' and c.available_at <= now()
    having count(*) > 0
    union all
    -- Mỗi lần chuyển nhắc tối đa ba lần: sau 2 ngày, khi sắp tự xác nhận (10 ngày), và khi đã tự xác nhận mà còn báo được
    select format('shoppaid:%s:%s:%s', t.owner_id, extract(epoch from t.paid_at)::bigint, t.stage),
           case t.stage when 3 then 'Khoản hoa hồng đã tự xác nhận' when 2 then 'Khoản hoa hồng sắp tự xác nhận' else 'Bạn đã nhận được hoa hồng chưa?' end,
           format('%s báo đã chuyển %s.', public.shop_name(t.owner_id), public.vnd_text(t.amount)) || case t.stage
             when 3 then format(' Chưa nhận được thì báo trước ngày %s.', to_char((t.paid_at + interval '44 days') at time zone 'Asia/Ho_Chi_Minh', 'DD/MM'))
             when 2 then format(' Chưa nhận được thì báo trước ngày %s.', to_char((t.paid_at + interval '14 days') at time zone 'Asia/Ho_Chi_Minh', 'DD/MM'))
             else '' end, '/my/tiep-thi', true
    from (
      select c.owner_id, c.paid_at, sum(c.amount_vnd) as amount,
             case when max(c.denied_at) is not null or c.paid_at > now() - interval '10 days' then 1
                  when c.paid_at > now() - interval '14 days' then 2 else 3 end as stage
      from public.shop_commissions c
      where c.member_id = p_user and c.owner_id is not null and c.status = 'paid' and c.paid_at < now() - interval '2 days'
        and (c.denied_at is not null or c.paid_at > now() - interval '44 days')
      group by c.owner_id, c.paid_at) t
    union all
    -- Khiếu nại chờ người bán trả lời quá một ngày
    select 'dispute:' || d.id, 'Khiếu nại đang chờ bạn trả lời',
           format('Đơn #%s, %s. Nếu bạn không trả lời, ban quản trị chỉ có thông tin từ người mua khi quyết định.', r.id, k.title), format('/my/orders?ban=1&don=%s#don-%s', r.id, r.id), true
    from public.recipe_kits k
    join public.kit_requests r on r.kit_id = k.id
    join public.kit_disputes d on d.order_id = r.id
    where k.seller_id = p_user and d.status = 'open' and d.replied_at is null and d.created_at < now() - interval '1 day'
    union all
    -- Gói sắp hết hạn trong 7 ngày. Business gồm cả Pro nên chỉ nhắc một gói khi hai hạn trùng nhau.
    select format('plan:%s:%s', x.plan, x.until::date), format('Gói %s sắp hết hạn', x.plan),
           format('Hạn đến %s. Gia hạn sớm thì thời gian được cộng dồn.', to_char(x.until at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')), '/nang-cap#goi', x.plan = 'Business'
    from public.profiles p
    cross join lateral (values ('Business', p.business_until), ('Pro', p.premium_until)) x (plan, until)
    where p.id = p_user and x.until between now() and now() + interval '7 days'
      and (x.plan = 'Business' or p.business_until is null or p.business_until < now() or p.premium_until > p.business_until + interval '1 day')
$fn$;
revoke execute on function public.shop_reminders(uuid) from public, anon, authenticated;

do $$
declare
  d text := pg_get_functiondef('public.unread_notifications()'::regprocedure);
  a int := position('    -- Cửa hàng còn hoa hồng tới hạn: nhắc mỗi tuần một lần' in d);
  z int := position('  ), fresh as (' in d);
begin
  if a = 0 or z < a then
    raise exception 'unread_notifications đã đổi, cần xem lại';
  end if;
  execute left(d, a - 1) || E'    select s.key, s.title, s.body, s.link from public.shop_reminders(v_user) s\n' || substr(d, z);
end $$;

create table public.reminder_email_optouts (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.reminder_email_optouts enable row level security;
create policy reminder_email_optouts_read on public.reminder_email_optouts for select to authenticated using (user_id = (select auth.uid()));
create policy reminder_email_optouts_insert on public.reminder_email_optouts for insert to authenticated with check (user_id = (select auth.uid()));
create policy reminder_email_optouts_delete on public.reminder_email_optouts for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.reminder_email_optouts from public, anon, authenticated;
grant select, insert (user_id), delete on public.reminder_email_optouts to authenticated;

create table public.reminder_emails (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  key        text not null,
  mail       uuid not null,
  claimed_at timestamptz not null default now(),
  sent_at    timestamptz,
  primary key (user_id, key)
);
create index reminder_emails_mail_idx on public.reminder_emails (mail);
-- Bảng nội bộ: không có policy, chỉ các hàm bên dưới ghi
alter table public.reminder_emails enable row level security;
revoke all on public.reminder_emails from public, anon, authenticated;

-- Giữ chỗ các việc cần gửi rồi trả nội dung thư. Lần chạy trước hỏng giữa chừng thì sau 20 giờ việc đó được lấy lại.
create function public.claim_reminder_emails(p_limit int default 90)
returns jsonb language sql security definer set search_path = '' as $fn$
  with people as (
    select owner_id as id from public.shop_commissions where status = 'pending' and available_at <= now()
    union select member_id from public.shop_commissions where status = 'paid'
    union select k.seller_id from public.kit_disputes d join public.kit_requests r on r.id = d.order_id join public.recipe_kits k on k.id = r.kit_id where d.status = 'open'
    union select id from public.profiles where business_until between now() and now() + interval '7 days'
  ), items as (
    select p.id, s.key, s.title, s.body, s.link
    from people p
    cross join lateral public.shop_reminders(p.id) s
    where s.mail and not exists (select 1 from public.reminder_email_optouts o where o.user_id = p.id)
      and not exists (select 1 from public.reminder_emails e where e.user_id = p.id and e.key = s.key and (e.sent_at is not null or e.claimed_at > now() - interval '20 hours'))
      -- Mỗi người mỗi ngày một thư
      and not exists (select 1 from public.reminder_emails e where e.user_id = p.id and e.sent_at > now() - interval '20 hours')
  ), mails as (
    select i.id, gen_random_uuid() as mail, u.email::text as email
    from (select distinct id from items) i join auth.users u on u.id = i.id
    where u.email like '%_@_%' order by i.id limit greatest(p_limit, 0)
  ), held as (
    insert into public.reminder_emails as e (user_id, key, mail)
    select i.id, i.key, m.mail from items i join mails m using (id)
    on conflict (user_id, key) do update set mail = excluded.mail, claimed_at = now() where e.sent_at is null and e.claimed_at <= now() - interval '20 hours'
    returning e.user_id, e.key, e.mail
  )
  select coalesce(jsonb_agg(t.x), '[]'::jsonb) from (
    select jsonb_build_object('mail', m.mail, 'email', m.email, 'name', pr.display_name,
             'items', jsonb_agg(jsonb_build_object('title', i.title, 'body', i.body, 'link', i.link) order by i.key)) as x
    from held h join mails m on m.mail = h.mail join items i on i.id = h.user_id and i.key = h.key join public.profiles pr on pr.id = m.id
    group by m.mail, m.email, pr.display_name) t
$fn$;

-- Ghi kết quả: thư đã gửi thì không gửi lại, thư hỏng thì trả chỗ để lần sau gửi
create function public.finish_reminder_emails(p_sent uuid[], p_failed uuid[])
returns void language sql security definer set search_path = '' as $fn$
  update public.reminder_emails set sent_at = now() where mail = any (p_sent) and sent_at is null;
  delete from public.reminder_emails where mail = any (p_failed) and sent_at is null;
$fn$;
revoke execute on function public.claim_reminder_emails(int), public.finish_reminder_emails(uuid[], uuid[]) from public, anon, authenticated;

-- Tắt thư nhắc bằng mã trong thư, không cần đăng nhập. Mã sai cũng trả về như thường để không ai dò được.
create function public.stop_reminder_emails(p_mail uuid)
returns void language sql security definer set search_path = '' as $fn$
  insert into public.reminder_email_optouts (user_id) select distinct user_id from public.reminder_emails where mail = p_mail on conflict do nothing
$fn$;
revoke execute on function public.stop_reminder_emails(uuid) from public;
grant execute on function public.stop_reminder_emails(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
