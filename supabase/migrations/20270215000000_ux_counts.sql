-- Đo hành vi trên trang để biết người dùng dừng ở đâu, vướng chỗ nào, làm căn cứ sửa thiết kế.
--   * ux_counts: chỉ là các con số cộng dồn theo ngày, trang, loại máy và loại sự kiện. Không có mã người dùng, mã phiên,
--     địa chỉ IP, giờ cụ thể hay chữ người dùng gõ, nên không lần ngược ra được ai đã làm gì.
--   * note_ux(loại máy, danh sách): trang web gọi khi người dùng rời trang; ai cũng gọi được nên mọi trường bị kiểm và cắt ngắn,
--     mỗi ngày nhận tối đa 6000 dòng mới để không ai làm phình bảng.
--   * ux_stats(từ ngày, tới ngày): số liệu đã cộng cho trang quản trị, chỉ quản trị viên xem.
-- Danh sách sự kiện và ý nghĩa: lib/ux-events.ts (scripts/check-ux.mts so hai nơi). Giữ 180 ngày.

create table public.ux_counts (
  day    date not null,
  page   text not null check (page ~ '^/[a-z0-9/:_-]{0,80}$'),
  device text not null check (device in ('m', 'd')),
  metric text not null check (metric in (
    'view', 'enter', 'stay', 'next', 'back', 'time', 'scroll', 'sec', 'dwell', 'tap',
    'dead', 'rage', 'slow', 'off', 'form', 'sent', 'quit', 'invalid', 'err', 'empty', 'zoom', 'trouble',
    'wall', 'pro', 'goal', 'lcp', 'inp')),
  detail text not null default '' check (length(detail) <= 120),
  n      integer not null check (n > 0),
  primary key (day, page, device, metric, detail)
);
comment on table public.ux_counts is 'Số đếm hành vi theo ngày và trang, không gắn với người nào; chỉ ghi qua note_ux(), giữ 180 ngày';
alter table public.ux_counts enable row level security;
revoke all on public.ux_counts from anon, authenticated;

create function public.note_ux(p_device text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day  date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_have integer;
begin
  if p_device is null or p_device not in ('m', 'd') or jsonb_typeof(p_items) is distinct from 'array' then return; end if;
  -- Lượt ghi đầu tiên trong ngày dọn dữ liệu quá hạn
  select count(*) into v_have from public.ux_counts where day = v_day;
  if v_have = 0 then delete from public.ux_counts where day < v_day - 180; end if;
  -- Gộp rồi ghi theo một thứ tự cố định, để hai lượt ghi cùng lúc không khoá nhau
  insert into public.ux_counts as c (day, page, device, metric, detail, n)
  select v_day, x.page, p_device, x.metric, x.detail, least(sum(x.n), 5000)::int
    from (
      select e ->> 'p' as page, e ->> 'm' as metric, left(btrim(coalesce(e ->> 'd', '')), 120) as detail,
             case when e ->> 'n' ~ '^[0-9]{1,4}$' then least((e ->> 'n')::int, 1800) else 1 end as n
        from jsonb_array_elements(p_items) with ordinality t(e, i)
       where i <= 100 and jsonb_typeof(e) = 'object'
    ) x
   where x.n > 0 and x.page ~ '^/[a-z0-9/:_-]{0,80}$'
     and x.metric in (
       'view', 'enter', 'stay', 'next', 'back', 'time', 'scroll', 'sec', 'dwell', 'tap',
       'dead', 'rage', 'slow', 'off', 'form', 'sent', 'quit', 'invalid', 'err', 'empty', 'zoom', 'trouble',
       'wall', 'pro', 'goal', 'lcp', 'inp')
     and (v_have < 6000 or exists (
       select 1 from public.ux_counts u
        where u.day = v_day and u.page = x.page and u.device = p_device and u.metric = x.metric and u.detail = x.detail))
   group by x.page, x.metric, x.detail
   order by x.page, x.metric, x.detail
  on conflict (day, page, device, metric, detail) do update set n = least(c.n::bigint + excluded.n, 2000000000)::int;
end $$;
revoke execute on function public.note_ux(text, jsonb) from public;
grant execute on function public.note_ux(text, jsonb) to anon, authenticated;

create function public.ux_stats(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return jsonb_build_object(
    'first_day', (select min(day) from public.ux_counts),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'device', d.device, 'visits', d.visits, 'views', d.views) order by d.day, d.device), '[]')
               from (select c.day, c.device, coalesce(sum(c.n) filter (where c.metric = 'enter'), 0) as visits, coalesce(sum(c.n) filter (where c.metric = 'view'), 0) as views
                       from public.ux_counts c where c.day between p_from and p_to and c.metric in ('enter', 'view') group by c.day, c.device) d),
    -- Mỗi trang chỉ giữ 40 giá trị lớn nhất của một loại sự kiện: đủ để tìm chỗ vướng mà trang quản trị vẫn nhẹ
    'rows', (select coalesce(jsonb_agg(jsonb_build_array(r.page, r.device, r.metric, r.detail, r.n)), '[]')
               from (select s.*, row_number() over (partition by s.page, s.device, s.metric order by s.n desc, s.detail) as k
                       from (select c.page, c.device, c.metric, c.detail, sum(c.n) as n
                               from public.ux_counts c where c.day between p_from and p_to group by 1, 2, 3, 4) s) r
              where r.k <= 40)
  );
end $$;
revoke execute on function public.ux_stats(date, date) from public, anon;
grant execute on function public.ux_stats(date, date) to authenticated;
