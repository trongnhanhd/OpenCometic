-- Khoá máy tự động: quản trị viên đóng mở ở /admin/khoa-may, proxy.ts đọc bằng quyền khách (lib/bot-lock.ts).
-- Mặc định đang đóng: công cụ tự động và bot cào dữ liệu không mở được trang.
create table public.bot_lock (
  id         boolean primary key default true check (id),
  open       boolean not null default false,
  /* lần đóng hoặc mở gần nhất; trống là chưa đổi lần nào */
  changed_at timestamptz
);
insert into public.bot_lock default values;
alter table public.bot_lock enable row level security;
revoke all on public.bot_lock from anon, authenticated;
grant select on public.bot_lock to anon, authenticated;
grant update (open, changed_at) on public.bot_lock to authenticated;
create policy bot_lock_read on public.bot_lock for select to anon, authenticated using (true);
create policy bot_lock_update on public.bot_lock for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

notify pgrst, 'reload schema';
