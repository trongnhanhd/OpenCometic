-- Liên kết mua hàng (Shopee, Lazada) cho nguyên liệu và dụng cụ, và số lượt bấm theo ngày.
--   * affiliate_links: [{"platform": "shopee", "seller": "Tên nhà bán", "url": "https://…", "active": true}], tối đa 6 link.
--     Chỉ nhận link của chính hai sàn, để cột này không thành chỗ chuyển hướng người dùng đi nơi khác.
--     Quyền ghi theo quyền sẵn có của hai bảng: chỉ quản trị viên. Đổi link không đổi updated_at (không phải nội dung trang).
--   * affiliate_clicks: cộng dồn theo ngày, không lưu ai bấm, như supplier_clicks. Chỉ ghi được qua affiliate_go().
--     Hoa hồng thật do sàn đối soát; bảng này chỉ cho biết lượt bấm.

create function public.affiliate_links_ok(p_links jsonb)
returns boolean language sql immutable set search_path = '' as $fn$
  select case when jsonb_typeof(p_links) <> 'array' then false else (
    select count(*) <= 6
       and count(*) = count(distinct (e ->> 'platform', lower(e ->> 'seller')))
       and coalesce(bool_and(coalesce(
             jsonb_typeof(e) = 'object'
         and char_length(e ->> 'seller') between 2 and 80 and e ->> 'seller' = btrim(e ->> 'seller')
         and char_length(e ->> 'url') <= 500
         and case e ->> 'platform'
               when 'shopee' then e ->> 'url' ~ '^https://(([a-z0-9-]+\.)*shopee\.vn|([a-z0-9-]+\.)?(shope|shp)\.ee)/[^\s]+$'
               when 'lazada' then e ->> 'url' ~ '^https://([a-z0-9-]+\.)*lazada\.vn/[^\s]+$'
             end
         and jsonb_typeof(coalesce(e -> 'active', 'true')) = 'boolean', false)), true)
    from jsonb_array_elements(p_links) e) end
$fn$;

alter table public.ingredients add column affiliate_links jsonb not null default '[]'
  constraint ingredients_affiliate_links_check check (public.affiliate_links_ok(affiliate_links));
alter table public.equipment add column affiliate_links jsonb not null default '[]'
  constraint equipment_affiliate_links_check check (public.affiliate_links_ok(affiliate_links));

create table public.affiliate_clicks (
  day       date not null,   -- theo giờ Việt Nam
  item_kind text not null check (item_kind in ('ingredient', 'equipment')),
  item_id   text not null,
  platform  text not null,
  seller    text not null,
  source    text not null check (source in ('lab', 'inci', 'other')),
  clicks    integer not null default 1,
  primary key (day, item_kind, item_id, platform, seller, source)
);
alter table public.affiliate_clicks enable row level security;
create policy affiliate_clicks_read on public.affiliate_clicks for select to authenticated using (public.is_admin());
revoke all on public.affiliate_clicks from anon, authenticated;
grant select on public.affiliate_clicks to authenticated;

-- Trả về link đích và cộng một lượt bấm. Link không còn, đã tắt, hoặc nguyên liệu chưa duyệt thì trả null và không đếm.
-- Ban quản trị bấm thử thì không đếm.
create function public.affiliate_go(p_item text, p_platform text, p_seller text, p_source text default 'other', p_kind text default 'ingredient')
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  links jsonb;
  hit jsonb;
begin
  if p_kind = 'equipment' then
    select affiliate_links into links from public.equipment where id = p_item;
  else
    select affiliate_links into links from public.ingredients where id = p_item and status = 'approved';
  end if;
  select e into hit from jsonb_array_elements(links) e
   where e ->> 'platform' = p_platform and lower(e ->> 'seller') = lower(p_seller) and coalesce((e ->> 'active')::boolean, true);
  if hit is null then
    return null;
  end if;
  if not public.is_staff() then
    insert into public.affiliate_clicks as c (day, item_kind, item_id, platform, seller, source)
    values ((now() at time zone 'Asia/Ho_Chi_Minh')::date, case when p_kind = 'equipment' then 'equipment' else 'ingredient' end, p_item,
            hit ->> 'platform', hit ->> 'seller', case when p_source in ('lab', 'inci') then p_source else 'other' end)
    on conflict (day, item_kind, item_id, platform, seller, source) do update set clicks = c.clicks + 1;
  end if;
  return hit ->> 'url';
end $fn$;
revoke execute on function public.affiliate_go(text, text, text, text, text) from public;
grant execute on function public.affiliate_go(text, text, text, text, text) to anon, authenticated;
