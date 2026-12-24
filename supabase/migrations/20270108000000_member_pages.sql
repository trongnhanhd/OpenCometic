-- Trang riêng của thành viên Pro và Business: địa chỉ dễ nhớ opencometic.com/@ten để đặt ở mạng xã hội.
--   * member_pages: tên địa chỉ, câu giới thiệu, link mạng xã hội. Hết gói thì trang tạm ngừng, tên vẫn được giữ.
--   * member_page_visits: số lượt mở mỗi ngày theo kênh (?k=facebook…), không lưu ai mở.
--   * Trang hiện thêm mã giới thiệu Pro và cửa hàng người đó đang tiếp thị nếu họ cho phép (show_promo).

create table public.member_pages (
  member_id     uuid primary key references public.profiles (id) on delete cascade,
  handle        text not null unique check (handle ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  headline      text check (char_length(headline) between 1 and 160),
  links         jsonb not null default '{}'::jsonb,
  show_promo    boolean not null default true,
  hidden_reason text check (char_length(hidden_reason) between 1 and 300),
  updated_at    timestamptz not null default now()
);
alter table public.member_pages enable row level security;
create policy member_pages_own on public.member_pages for select to authenticated using (member_id = (select auth.uid()));
revoke all on public.member_pages from public, anon, authenticated;
grant select on public.member_pages to authenticated;

create table public.member_page_visits (
  member_id uuid not null references public.member_pages (member_id) on delete cascade,
  day       date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  channel   text not null check (channel in ('facebook', 'tiktok', 'youtube', 'instagram', 'zalo', 'khac')),
  visits    int not null default 1,
  primary key (member_id, day, channel)
);
alter table public.member_page_visits enable row level security;
create policy member_page_visits_own on public.member_page_visits for select to authenticated using (member_id = (select auth.uid()));
revoke all on public.member_page_visits from public, anon, authenticated;
grant select on public.member_page_visits to authenticated;

-- Link mạng xã hội phải đúng trang của kênh đó, để không ai giấu link lạ sau biểu tượng quen
create or replace function public.member_link_ok(p_kind text, p_url text)
returns boolean language sql immutable set search_path = '' as $fn$
  select char_length(p_url) <= 300 and p_url ~ '^https://[^\s@/?#:]+([/?#]\S*)?$' and case p_kind
    when 'facebook' then h ~ '(^|\.)(facebook\.com|fb\.com)$'
    when 'tiktok' then h ~ '(^|\.)tiktok\.com$'
    when 'youtube' then h ~ '(^|\.)(youtube\.com|youtu\.be)$'
    when 'instagram' then h ~ '(^|\.)instagram\.com$'
    when 'zalo' then h ~ '(^|\.)zalo\.me$'
    when 'website' then h ~ '\.[a-z0-9-]{2,}$'
    else false end
  from (select lower(substring(p_url from '^https://([^/?#:]+)')) as h) x
$fn$;
revoke execute on function public.member_link_ok(text, text) from public, anon, authenticated;

create or replace function public.save_my_page(p_handle text, p_headline text, p_links jsonb, p_show_promo boolean)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
  v_handle text := lower(btrim(coalesce(p_handle, '')));
  v_links jsonb := '{}'::jsonb;
  l record;
begin
  if v_uid is null or not public.is_premium() then
    raise exception 'Trang riêng dành cho gói Pro và Business';
  end if;
  if v_handle !~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$' then
    raise exception 'Tên địa chỉ gồm 3 đến 30 chữ không dấu, số hoặc gạch nối, không bắt đầu hay kết thúc bằng gạch nối';
  end if;
  -- Tên dễ gây nhầm với trang chính thức chỉ ban quản trị dùng được
  if not public.is_staff() and replace(v_handle, '-', '') ~ '(opencos?metic|^admin|quantri|^hotro$|^support$|^mod$|^moderator|banbientap|chinhthuc|official)' then
    raise exception 'Tên % dễ gây nhầm với trang chính thức, hãy chọn tên khác', v_handle;
  end if;
  for l in select key, btrim(value) as value from jsonb_each_text(coalesce(p_links, '{}'::jsonb)) where btrim(value) <> '' loop
    if not coalesce(public.member_link_ok(l.key, l.value), false) then
      raise exception 'Link % chưa đúng. Hãy dán địa chỉ đầy đủ, bắt đầu bằng https://', l.key;
    end if;
    v_links := v_links || jsonb_build_object(l.key, l.value);
  end loop;
  insert into public.member_pages as m (member_id, handle, headline, links, show_promo)
  values (v_uid, v_handle, nullif(left(btrim(p_headline), 160), ''), v_links, coalesce(p_show_promo, false))
  on conflict (member_id) do update set handle = excluded.handle, headline = excluded.headline, links = excluded.links,
    show_promo = excluded.show_promo, updated_at = now();
  return v_handle;
exception when unique_violation then
  raise exception 'Tên % đã có người dùng', v_handle;
end $fn$;
revoke execute on function public.save_my_page(text, text, jsonb, boolean) from public, anon;
grant execute on function public.save_my_page(text, text, jsonb, boolean) to authenticated;

-- Nội dung trang cho khách. Trang bị ẩn hoặc hết gói thì chỉ chủ trang và ban quản trị thấy (live = false).
create or replace function public.member_page(p_handle text)
returns table (member_id uuid, handle text, display_name text, bio text, expert_title text, headline text, links jsonb, live boolean,
               hidden_reason text, business boolean, shop text, commission_pct int, referral_code text, referral_pct int, promoting jsonb)
language sql stable security definer set search_path = '' as $fn$
  select m.member_id, m.handle, p.display_name, p.bio, p.expert_title, m.headline, m.links, x.live, m.hidden_reason, x.business,
    case when x.business then public.shop_name(m.member_id) end,
    case when x.business then (select g.commission_pct from public.shop_programs g where g.owner_id = m.member_id and g.enabled) end,
    case when m.show_promo and s.referral_enabled then (select r.code from public.referral_codes r where r.member_id = m.member_id) end,
    s.referee_discount_pct,
    case when m.show_promo then (
      select jsonb_agg(jsonb_build_object('shop', public.shop_name(a.owner_id), 'code', a.code, 'kits', k.kits) order by a.id)
      from public.shop_affiliates a
      join public.shop_programs g on g.owner_id = a.owner_id and g.enabled
      cross join lateral (select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'price_vnd', t.price_vnd, 'batch_g', t.batch_g)) as kits
        from (select id, title, price_vnd, batch_g from public.recipe_kits where seller_id = a.owner_id and status = 'open' order by created_at desc limit 6) t) k
      where a.member_id = m.member_id and a.status = 'active' and public.user_has_business(a.owner_id) and k.kits is not null) end
  from public.member_pages m
  join public.profiles p on p.id = m.member_id
  cross join public.promo_settings s
  cross join lateral (select m.hidden_reason is null and public.user_has_pro(m.member_id) as live, public.user_has_business(m.member_id) as business) x
  where m.handle = lower(p_handle) and (x.live or m.member_id = (select auth.uid()) or (select public.is_staff()))
$fn$;
revoke execute on function public.member_page(text) from public;
grant execute on function public.member_page(text) to anon, authenticated;

-- Đếm một lượt mở, không tính chủ trang
create or replace function public.visit_member_page(p_handle text, p_channel text)
returns void language sql security definer set search_path = '' as $fn$
  insert into public.member_page_visits as v (member_id, channel)
  select member_id, case when p_channel in ('facebook', 'tiktok', 'youtube', 'instagram', 'zalo') then p_channel else 'khac' end
    from public.member_pages where handle = lower(p_handle) and hidden_reason is null and member_id is distinct from auth.uid()
      and public.user_has_pro(member_id)
  on conflict (member_id, day, channel) do update set visits = v.visits + 1
$fn$;
revoke execute on function public.visit_member_page(text, text) from public;
grant execute on function public.visit_member_page(text, text) to anon, authenticated;

-- Ban quản trị ẩn trang vi phạm (cần lý do), hoặc bỏ ẩn (để trống lý do)
create or replace function public.hide_member_page(p_handle text, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_reason text := left(nullif(btrim(p_reason), ''), 300);
  v_member uuid;
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị ẩn được trang';
  end if;
  update public.member_pages set hidden_reason = v_reason where handle = lower(p_handle) returning member_id into v_member;
  if v_member is null then
    raise exception 'Không tìm thấy trang';
  end if;
  perform public.notify(v_member, 'moderation', case when v_reason is null then 'Trang riêng của bạn được hiện lại' else 'Trang riêng của bạn đã bị ẩn' end, v_reason, '/my/trang-rieng');
end $fn$;
revoke execute on function public.hide_member_page(text, text) from public, anon;
grant execute on function public.hide_member_page(text, text) to authenticated;

notify pgrst, 'reload schema';
