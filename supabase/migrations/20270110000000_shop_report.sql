-- Báo cáo theo kênh cho cửa hàng: lượt mở, đơn, doanh thu, hoa hồng mỗi tuần.
--   * kit_requests.source: đơn tới từ trang @ten của người bán, theo kênh khách mở (?k=facebook…). Rỗng là khách tự tìm thấy.
--   * shop_affiliate_visits: lượt mở liên kết tiếp thị theo ngày, không lưu ai mở. shop_affiliates.clicks vẫn giữ tổng.
--   * shop_report(): số liệu của chính người gọi, gộp theo tuần và kênh.

alter table public.kit_requests add column source text
  check (source in ('facebook', 'tiktok', 'youtube', 'instagram', 'zalo', 'khac'));
grant insert (source) on public.kit_requests to authenticated;

create table public.shop_affiliate_visits (
  affiliate_id bigint not null references public.shop_affiliates (id) on delete cascade,
  day          date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  visits       int not null default 1,
  primary key (affiliate_id, day)
);
-- Bảng nội bộ: không có policy, chỉ affiliate_visit ghi và shop_report đọc
alter table public.shop_affiliate_visits enable row level security;
revoke all on public.shop_affiliate_visits from public, anon, authenticated;

create or replace function public.affiliate_visit(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $fn$
declare
  a public.shop_affiliates;
begin
  select x.* into a from public.shop_affiliates x join public.shop_programs g on g.owner_id = x.owner_id and g.enabled
   where x.code = p_code and x.status = 'active' and public.user_has_business(x.owner_id);
  if a.id is null then
    return null;
  end if;
  -- Tự mở liên kết của mình thì không tính lượt
  if a.member_id is distinct from auth.uid() and a.owner_id is distinct from auth.uid() then
    update public.shop_affiliates set clicks = clicks + 1 where id = a.id;
    insert into public.shop_affiliate_visits as v (affiliate_id) values (a.id)
    on conflict (affiliate_id, day) do update set visits = v.visits + 1;
  end if;
  return a.owner_id;
end $fn$;

-- channel: 'tiep-thi' (kèm tên người tiếp thị), kênh của trang @ten, hoặc 'tu-tim'.
-- Đơn tính từ lúc cửa hàng xác nhận; doanh thu là tiền hàng sau giảm giá, không gồm phí gửi.
create or replace function public.shop_report(p_weeks int default 8)
returns table (week date, channel text, affiliate_id bigint, name text, visits int, orders int, revenue_vnd bigint, commission_vnd bigint, returned int)
language sql stable security definer set search_path = '' as $fn$
  with span as (
    select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh')::date - 7 * (least(greatest(p_weeks, 1), 26) - 1) as since
  ), facts as (
    select date_trunc('week', r.created_at at time zone 'Asia/Ho_Chi_Minh')::date as week,
           case when r.affiliate_id is not null then 'tiep-thi' else coalesce(r.source, 'tu-tim') end as channel, r.affiliate_id,
           0 as visits, (r.status <> 'returned')::int as orders,
           case when r.status <> 'returned' then r.unit_price_vnd::bigint * r.quantity - r.discount_vnd else 0 end as revenue,
           case when c.status <> 'void' then c.amount_vnd else 0 end as commission, (r.status = 'returned')::int as returned
    from public.kit_requests r
    join public.recipe_kits k on k.id = r.kit_id
    left join public.shop_commissions c on c.order_id = r.id
    cross join span s
    where k.seller_id = (select auth.uid()) and r.status in ('accepted', 'shipped', 'received', 'returned')
      and r.created_at >= s.since::timestamp at time zone 'Asia/Ho_Chi_Minh'
    union all
    select date_trunc('week', v.day)::date, 'tiep-thi', v.affiliate_id, v.visits, 0, 0, 0, 0
    from public.shop_affiliate_visits v join public.shop_affiliates a on a.id = v.affiliate_id cross join span s
    where a.owner_id = (select auth.uid()) and v.day >= s.since
    union all
    select date_trunc('week', v.day)::date, v.channel, null, v.visits, 0, 0, 0, 0
    from public.member_page_visits v cross join span s
    where v.member_id = (select auth.uid()) and v.day >= s.since
  )
  select f.week, f.channel, f.affiliate_id, max(p.display_name), sum(f.visits)::int, sum(f.orders)::int, sum(f.revenue)::bigint, sum(f.commission)::bigint, sum(f.returned)::int
  from facts f
  left join public.shop_affiliates a on a.id = f.affiliate_id
  left join public.profiles p on p.id = a.member_id
  group by f.week, f.channel, f.affiliate_id
$fn$;
revoke execute on function public.shop_report(int) from public, anon;
grant execute on function public.shop_report(int) to authenticated;

notify pgrst, 'reload schema';
