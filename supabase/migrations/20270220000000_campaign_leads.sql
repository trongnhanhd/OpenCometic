-- Phễu đăng ký ở /dat-cong-thuc-mien-phi: khách từ TikTok, YouTube, Facebook, Zalo, trợ lý AI chọn nhu cầu, nhận ngay một công thức mở rồi xác nhận email.
--   * campaign_leads: mỗi lần gửi biểu mẫu là một dòng. Khách không đọc, không ghi trực tiếp; chủ tài khoản chỉ thấy dòng của chính mình sau khi xác nhận email.
--   * save_campaign_lead(khoá, dữ liệu): máy chủ web ghi, mở bằng cùng khoá với hàng đợi email nên không ai gọi thẳng từ trình duyệt được.
--   * claim_campaign_leads(): vừa đăng nhập bằng email nào thì các lần đăng ký bằng email đó thuộc về tài khoản ấy.
--   * campaign_report(số ngày): từng kênh có bao nhiêu người đăng ký, xác nhận email, mua gói và thu được bao nhiêu; chỉ quản trị viên xem.
--   * campaign_settings: Zalo nhận tư vấn và mã Pixel TikTok, quản trị viên tự điền, không phải dựng lại trang.
-- Đăng ký chưa xác nhận email bị xoá sau 180 ngày.

create table public.campaign_leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  segment     text not null check (segment in ('personal_user', 'learner', 'spa_brand')),
  answers     jsonb not null default '{}' check (jsonb_typeof(answers) = 'object' and length(answers::text) <= 1000),
  /* mã công thức dịu nhẹ đã đưa cho khách (lib/gentle-formulas.ts) */
  formula     text not null check (formula ~ '^[a-z0-9-]{3,80}$'),
  name        text not null check (char_length(name) between 1 and 80),
  email       text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone       text check (phone ~ '^0[0-9]{8,10}$'),
  /* đồng ý được liên hệ tư vấn, tách riêng với đồng ý lưu thông tin để nhận công thức */
  contact_ok  boolean not null default false,
  /* đúng câu khách đã đồng ý, làm bằng chứng */
  wording     text not null check (char_length(wording) between 10 and 600),
  /* kênh đưa khách tới, có thể kèm mã bài đăng: 'TikTok · video-1' */
  channel     text not null default 'Vào thẳng' check (char_length(channel) between 1 and 80),
  user_id     uuid references public.profiles (id) on delete cascade,
  verified_at timestamptz,
  status      text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost')),
  note        text check (char_length(note) <= 500),
  /* có số điện thoại thì phải có đồng ý liên hệ */
  check (phone is null or contact_ok)
);
comment on table public.campaign_leads is 'Đăng ký nhận công thức từ các kênh; ghi qua save_campaign_lead(), quản trị viên xem qua campaign_report()';
create index campaign_leads_created_idx on public.campaign_leads (created_at desc);
create index campaign_leads_email_idx on public.campaign_leads (email, created_at);
create index campaign_leads_user_idx on public.campaign_leads (user_id) where user_id is not null;
alter table public.campaign_leads enable row level security;
revoke all on public.campaign_leads from public, anon, authenticated;
-- Ghi chú và tình trạng xử lý là của ban quản trị, chủ tài khoản không đọc được hai cột này
grant select (id, created_at, segment, answers, formula, name, email, phone, contact_ok, wording, channel, user_id, verified_at) on public.campaign_leads to authenticated;
grant update (status, note) on public.campaign_leads to authenticated;
grant delete on public.campaign_leads to authenticated;
create policy campaign_leads_read on public.campaign_leads for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy campaign_leads_update on public.campaign_leads for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy campaign_leads_delete on public.campaign_leads for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create function public.save_campaign_lead(p_key text, p_lead jsonb) returns uuid
language plpgsql security definer set search_path = '' as $fn$
declare
  v_email text := lower(btrim(p_lead ->> 'email'));
  v_id    uuid;
begin
  perform public.check_email_outbox_key(p_key);
  -- Hai lần gửi cùng lúc bằng một email thì lần sau chờ lần trước, để đếm đúng
  perform pg_advisory_xact_lock(hashtext('campaign_leads:' || coalesce(v_email, '')));
  if (select count(*) from public.campaign_leads where email = v_email and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Email này đã nhận 5 công thức hôm nay. Hãy quay lại vào ngày mai';
  end if;
  if (select count(*) from public.campaign_leads where created_at > now() - interval '1 day') >= 3000 then
    raise exception 'Hôm nay đã quá nhiều lượt đăng ký. Hãy quay lại vào ngày mai';
  end if;
  delete from public.campaign_leads where user_id is null and created_at < now() - interval '180 days';
  insert into public.campaign_leads (segment, answers, formula, name, email, phone, contact_ok, wording, channel)
  values (p_lead ->> 'segment', coalesce(p_lead -> 'answers', '{}'), p_lead ->> 'formula', btrim(p_lead ->> 'name'), v_email, nullif(btrim(p_lead ->> 'phone'), ''),
          coalesce((p_lead ->> 'contact_ok')::boolean, false), p_lead ->> 'wording', coalesce(nullif(btrim(p_lead ->> 'channel'), ''), 'Vào thẳng'))
  returning id into v_id;
  -- Chủ Spa, thương hiệu để lại số Zalo là đang chờ người gọi lại
  if p_lead ->> 'segment' = 'spa_brand' then
    perform public.notify(a.id, 'moderation', 'Một Spa hoặc thương hiệu vừa đăng ký, đang chờ bạn nhắn Zalo', null, '/admin/chien-dich')
      from public.profiles a where a.role = 'admin';
  end if;
  return v_id;
end $fn$;
revoke execute on function public.save_campaign_lead(text, jsonb) from public;
grant execute on function public.save_campaign_lead(text, jsonb) to anon, authenticated;

create function public.claim_campaign_leads() returns integer
language plpgsql security definer set search_path = '' as $fn$
declare
  v_n integer;
begin
  if auth.uid() is null then return 0; end if;
  update public.campaign_leads l set user_id = auth.uid(), verified_at = now()
   where l.user_id is null and l.email = (select lower(u.email) from auth.users u where u.id = auth.uid());
  get diagnostics v_n = row_count;
  return v_n;
end $fn$;
revoke execute on function public.claim_campaign_leads() from public, anon;
grant execute on function public.claim_campaign_leads() to authenticated;

create function public.campaign_report(p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_from timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return (
    -- Một người điền nhiều lần vẫn là một người, tính cho kênh của lần đầu. Không tính ban quản trị tự thử.
    with people as (
      select distinct on (l.email) l.email, l.channel, l.segment, l.created_at
        from public.campaign_leads l
       where not exists (select 1 from public.profiles p where p.id = l.user_id and p.role in ('admin', 'moderator'))
       order by l.email, l.created_at
    ), full_people as (
      select x.*, (select l.user_id from public.campaign_leads l where l.email = x.email and l.user_id is not null limit 1) as uid
        from people x where x.created_at >= v_from
    ), paid as (
      select f.email, count(o.id) as orders, coalesce(sum(o.price_vnd), 0) as vnd
        from full_people f join public.premium_orders o on o.member_id = f.uid and o.status = 'paid' and o.paid_at >= f.created_at
       group by f.email
    )
    select jsonb_build_object(
      'channels', (select coalesce(jsonb_agg(jsonb_build_object('channel', c.channel, 'segment', c.segment, 'leads', c.leads, 'verified', c.verified, 'buyers', c.buyers, 'vnd', c.vnd) order by c.leads desc, c.channel, c.segment), '[]')
                     from (select f.channel, f.segment, count(*) as leads, count(f.uid) as verified, count(p.email) as buyers, coalesce(sum(p.vnd), 0) as vnd
                             from full_people f left join paid p on p.email = f.email group by f.channel, f.segment) c),
      'leads', (select coalesce(jsonb_agg(to_jsonb(r) order by r.created_at desc), '[]')
                  from (select l.id, l.created_at, l.segment, l.answers, l.formula, l.name, l.email, l.phone, l.contact_ok, l.channel, l.verified_at is not null as verified, l.status, l.note,
                               coalesce((select p.vnd from paid p where p.email = l.email), 0) as paid_vnd
                          from public.campaign_leads l where l.created_at >= v_from order by l.created_at desc limit 200) r)));
end $fn$;
revoke execute on function public.campaign_report(integer) from public, anon;
grant execute on function public.campaign_report(integer) to authenticated;

create table public.campaign_settings (
  id           boolean primary key default true check (id),
  /* số điện thoại Zalo hoặc mã Zalo OA, chỉ gồm chữ số; trống thì trang đích không hiện nút Zalo */
  zalo         text check (zalo ~ '^[0-9]{8,20}$'),
  /* mã Pixel TikTok; trống thì trang đích không hỏi và không gửi gì cho TikTok */
  tiktok_pixel text check (tiktok_pixel ~ '^[A-Z0-9]{10,40}$')
);
insert into public.campaign_settings default values;
alter table public.campaign_settings enable row level security;
revoke all on public.campaign_settings from anon, authenticated;
grant select on public.campaign_settings to anon, authenticated;
grant update (zalo, tiktok_pixel) on public.campaign_settings to authenticated;
create policy campaign_settings_read on public.campaign_settings for select to anon, authenticated using (true);
create policy campaign_settings_update on public.campaign_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

notify pgrst, 'reload schema';
