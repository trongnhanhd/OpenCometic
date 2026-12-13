-- Lô 16: theo dõi lỗi tự quản (không cần dịch vụ ngoài).
--   * error_reports: lỗi phía trình duyệt và phía máy chủ, gộp theo dấu vân tay (loại + thông điệp + đường dẫn đã chuẩn
--     hoá) để đếm số lần thay vì ghi từng dòng. Lỗi đã xử lý mà xuất hiện lại thì tự mở lại.
--   * report_error(): ai cũng gọi được (kể cả khách) nhưng mọi trường bị cắt ngắn; mỗi ngày nhận tối đa 300 dấu vân tay
--     mới để chặn spam làm phình bảng. Không lưu IP.
--   * Chỉ ban quản trị đọc; chỉ ban quản trị đánh dấu đã xử lý (qua resolve_error).

create table public.error_reports (
  id           bigint generated always as identity primary key,
  fingerprint  text not null unique,
  kind         text not null check (kind in ('client', 'server')),
  message      text not null,
  digest       text,
  path         text,
  user_agent   text,
  last_user_id uuid references public.profiles (id) on delete set null,
  count        integer not null default 1,
  status       text not null default 'open' check (status in ('open', 'resolved')),
  resolved_by  uuid references public.profiles (id) on delete set null,
  resolved_at  timestamptz,
  first_seen   timestamptz not null default now(),
  last_seen    timestamptz not null default now()
);
create index error_reports_open_idx on public.error_reports (status, last_seen desc);

create or replace function public.report_error(p_kind text, p_message text, p_path text, p_digest text, p_user_agent text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_kind text := case when p_kind = 'server' then 'server' else 'client' end;
  v_msg  text := left(coalesce(nullif(btrim(p_message), ''), '(không có thông điệp)'), 500);
  -- Bỏ query string và thay đoạn số / uuid bằng ':id' để gộp các trang cùng loại
  v_path text := left(regexp_replace(regexp_replace(split_part(coalesce(p_path, ''), '?', 1),
                   '[0-9a-f]{8}-[0-9a-f-]{27,}', ':id', 'g'), '/[0-9]+(?=/|$)', '/:id', 'g'), 300);
  v_fp   text;
begin
  v_fp := md5(v_kind || '|' || v_msg || '|' || v_path);
  update public.error_reports
     set count = count + 1, last_seen = now(),
         digest = coalesce(left(nullif(btrim(p_digest), ''), 100), digest),
         user_agent = coalesce(left(nullif(btrim(p_user_agent), ''), 300), user_agent),
         last_user_id = coalesce(auth.uid(), last_user_id),
         status = 'open', resolved_by = case when status = 'resolved' then null else resolved_by end,
         resolved_at = case when status = 'resolved' then null else resolved_at end
   where fingerprint = v_fp;
  if found then
    return;
  end if;
  if (select count(*) from public.error_reports where first_seen > now() - interval '1 day') >= 300 then
    return;
  end if;
  insert into public.error_reports (fingerprint, kind, message, digest, path, user_agent, last_user_id)
  values (v_fp, v_kind, v_msg, left(nullif(btrim(p_digest), ''), 100), nullif(v_path, ''), left(nullif(btrim(p_user_agent), ''), 300), auth.uid())
  on conflict (fingerprint) do update set count = public.error_reports.count + 1, last_seen = now();
end $fn$;
revoke execute on function public.report_error(text, text, text, text, text) from public;
grant execute on function public.report_error(text, text, text, text, text) to anon, authenticated;

create or replace function public.resolve_error(p_id bigint, p_resolved boolean)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị được xử lý lỗi';
  end if;
  update public.error_reports
     set status = case when p_resolved then 'resolved' else 'open' end,
         resolved_by = case when p_resolved then auth.uid() end,
         resolved_at = case when p_resolved then now() end
   where id = p_id;
end $fn$;
revoke execute on function public.resolve_error(bigint, boolean) from public, anon;
grant execute on function public.resolve_error(bigint, boolean) to authenticated;

alter table public.error_reports enable row level security;
create policy error_reports_read on public.error_reports for select to authenticated using (public.is_staff());
revoke all on public.error_reports from anon, authenticated;
grant select on public.error_reports to authenticated;
