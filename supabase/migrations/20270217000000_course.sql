-- Tiến độ khoá học miễn phí (lib/course) của người đã đăng nhập, để học tiếp được ở máy khác. Khách học thì tiến độ chỉ nằm trên trình duyệt của họ.
--   * course_progress: mỗi dòng là một bài đã đánh dấu xong. lesson là số cố định của bài (id trong lib/course), tối đa 99 bài mỗi người.
--   * course_stats(): số người học và số người xong từng bài, chỉ quản trị viên xem, không kèm tên ai.
create table public.course_progress (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson  smallint not null check (lesson between 1 and 99),
  done_at timestamptz not null default now(),
  primary key (user_id, lesson)
);
comment on table public.course_progress is 'Bài học trong khoá miễn phí mà người dùng đã đánh dấu xong; chỉ chính họ đọc được';
alter table public.course_progress enable row level security;
create policy course_progress_read on public.course_progress for select to authenticated using (user_id = (select auth.uid()));
create policy course_progress_add on public.course_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy course_progress_del on public.course_progress for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.course_progress from public, anon, authenticated;
grant select, delete on public.course_progress to authenticated;
grant insert (user_id, lesson) on public.course_progress to authenticated;

create function public.course_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return (
    -- Không tính ban quản trị
    with d as (select c.user_id, c.lesson, c.done_at from public.course_progress c join public.profiles p on p.id = c.user_id where p.role not in ('admin', 'moderator'))
    select jsonb_build_object(
      'learners', (select count(distinct user_id) from d),
      'active', (select count(distinct user_id) from d where done_at > now() - interval '7 days'),
      'lessons', (select coalesce(jsonb_object_agg(x.lesson, x.n), '{}') from (select lesson, count(*) as n from d group by lesson) x)));
end $$;
revoke execute on function public.course_stats() from public, anon;
grant execute on function public.course_stats() to authenticated;

notify pgrst, 'reload schema';
