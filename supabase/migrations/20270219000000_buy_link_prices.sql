-- Link mua kèm giá, và đếm lượt bấm theo từng trang.
--   * affiliate_links nhận thêm ba khoá, đều có thể bỏ trống: price_vnd (giá nguyên gói, đồng), pack_g (số gam của gói), priced_on (ngày xem giá).
--   * Nhận thêm platform 'web': website riêng của shop. Chỉ quản trị viên ghi được cột này; không nhận địa chỉ IP hay tên miền giả hai sàn.
--   * affiliate_clicks.source thêm: ingredient (trang nguyên liệu), recipe (đi chợ của công thức), basket (giỏ đi chợ).

create or replace function public.affiliate_links_ok(p_links jsonb)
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
               when 'web' then e ->> 'url' ~ '^https://([a-z0-9-]+\.)+[a-z]{2,}/[^\s]+$' and substring(e ->> 'url' from '^https://([^/]+)') !~ '(shopee|lazada|shope\.ee|shp\.ee)'
             end
         and jsonb_typeof(coalesce(e -> 'active', 'true')) = 'boolean'
         and jsonb_typeof(coalesce(e -> 'price_vnd', '1')) = 'number' and coalesce(e ->> 'price_vnd', '1') ~ '^[1-9][0-9]{0,8}$'
         and jsonb_typeof(coalesce(e -> 'pack_g', '1')) = 'number' and coalesce(e ->> 'pack_g', '1') ~ '^([1-9][0-9]{0,5}(\.[0-9]+)?|0\.[0-9]*[1-9][0-9]*)$'
         and jsonb_typeof(coalesce(e -> 'priced_on', '"2026-01-01"')) = 'string' and coalesce(e ->> 'priced_on', '2026-01-01') ~ '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$', false)), true)
    from jsonb_array_elements(p_links) e) end
$fn$;

alter table public.affiliate_clicks drop constraint affiliate_clicks_source_check;
alter table public.affiliate_clicks add constraint affiliate_clicks_source_check check (source in ('lab', 'inci', 'ingredient', 'recipe', 'basket', 'other'));

create or replace function public.affiliate_go(p_item text, p_platform text, p_seller text, p_source text default 'other', p_kind text default 'ingredient')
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
            hit ->> 'platform', hit ->> 'seller', case when p_source in ('lab', 'inci', 'ingredient', 'recipe', 'basket') then p_source else 'other' end)
    on conflict (day, item_kind, item_id, platform, seller, source) do update set clicks = c.clicks + 1;
  end if;
  return hit ->> 'url';
end $fn$;
