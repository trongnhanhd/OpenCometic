-- Đăng ký nhận bản tin. Có dòng trong bảng nghĩa là đã tự bấm đồng ý ở trang Tài khoản; created_at là lúc đồng ý.
-- Mặc định không ai nhận. Email không chép vào đây mà đọc từ auth.users khi soạn danh sách gửi (xem docs/EMAIL.md).
create table public.newsletter_subscriptions (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.newsletter_subscriptions enable row level security;
create policy newsletter_subscriptions_read on public.newsletter_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy newsletter_subscriptions_insert on public.newsletter_subscriptions for insert to authenticated with check (user_id = (select auth.uid()));
create policy newsletter_subscriptions_delete on public.newsletter_subscriptions for delete to authenticated using (user_id = (select auth.uid()));
-- Chỉ được ghi user_id: thời điểm đồng ý do cơ sở dữ liệu đặt
revoke all on public.newsletter_subscriptions from public, anon, authenticated;
grant select, insert (user_id), delete on public.newsletter_subscriptions to authenticated;

notify pgrst, 'reload schema';
