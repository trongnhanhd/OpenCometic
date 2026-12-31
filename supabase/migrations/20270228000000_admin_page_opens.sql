-- Đếm lượt mở từng trang quản trị, làm căn cứ xếp lại thứ tự các mục trong lib/admin-nav.ts khi đã có số liệu thật.
--   * admin_page_opens: chỉ là số lượt mở theo ngày và trang, không ghi ai đã mở. Để riêng với ux_counts vì số liệu ở đó là của người dùng.
--   * note_admin_open(trang): khu quản trị gọi khi mở một trang; chỉ ban quản trị ghi được. Giữ 180 ngày.
-- Xem số liệu: select page, sum(n) from admin_page_opens group by page order by 2 desc;

create table public.admin_page_opens (
  day  date not null,
  page text not null check (page ~ '^/admin(/[a-z0-9-]{1,40})?$'),
  n    integer not null check (n > 0),
  primary key (day, page)
);
comment on table public.admin_page_opens is 'Số lượt mở trang quản trị theo ngày, không gắn với người nào; chỉ ghi qua note_admin_open(), giữ 180 ngày';
alter table public.admin_page_opens enable row level security;
revoke all on public.admin_page_opens from public, anon, authenticated;

create function public.note_admin_open(p_page text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day  date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_have integer;
begin
  if not public.is_staff() then raise exception 'Chỉ ban quản trị'; end if;
  if p_page is null or p_page !~ '^/admin(/[a-z0-9-]{1,40})?$' then return; end if;
  select count(*) into v_have from public.admin_page_opens where day = v_day;
  -- Lượt ghi đầu tiên trong ngày dọn dữ liệu quá hạn
  if v_have = 0 then delete from public.admin_page_opens where day < v_day - 180; end if;
  -- Khu quản trị có chưa tới 30 trang: quá 100 tên trong một ngày là có người gọi thẳng hàm với tên bịa
  if v_have >= 100 and not exists (select 1 from public.admin_page_opens where day = v_day and page = p_page) then return; end if;
  insert into public.admin_page_opens as o (day, page, n) values (v_day, p_page, 1)
  on conflict (day, page) do update set n = least(o.n::bigint + 1, 2000000000)::int;
end $$;
revoke execute on function public.note_admin_open(text) from public, anon;
grant execute on function public.note_admin_open(text) to authenticated;
