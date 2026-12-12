-- Nhật ký mẻ và chống spam.
--   * recipe_makes thêm pH đo được lúc làm. make_checks: người làm ghi lại mẻ sau 1 / 4 / 12 tuần (hoặc tuần bất kỳ
--     tới 104): tách lớp, đổi mùi, đổi màu, mốc, pH, ghi chú. Ai xem được mẻ thì xem được nhật ký; chỉ chủ mẻ ghi.
--   * recipe_stability: tổng hợp cộng đồng theo công thức – số mẻ được theo dõi, số mẻ theo dõi từ 4 tuần,
--     tỉ lệ mẻ có tách lớp / đổi mùi / đổi màu / mốc (tính trên lần kiểm tra mới nhất của mỗi mẻ).
--   * Giới hạn tần suất: tối đa 30 bình luận mỗi giờ, 20 mẻ làm thử mỗi ngày cho mỗi thành viên.

alter table public.recipe_makes add column ph_measured numeric check (ph_measured between 0 and 14);
grant insert (ph_measured), update (ph_measured) on public.recipe_makes to authenticated;

create table public.make_checks (
  id            bigint generated always as identity primary key,
  make_id       bigint not null references public.recipe_makes (id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  week          smallint not null check (week between 0 and 104),
  separated     boolean not null default false,
  smell_changed boolean not null default false,
  color_changed boolean not null default false,
  mold          boolean not null default false,
  ph            numeric check (ph between 0 and 14),
  note          text check (char_length(btrim(note)) between 1 and 1000),
  checked_on    date not null default current_date,
  created_at    timestamptz not null default now(),
  unique (make_id, week)
);
create index make_checks_make_idx on public.make_checks (make_id, week);

create or replace function public.make_check_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
    if tg_op = 'UPDATE' and new.make_id is distinct from old.make_id then
      raise exception 'Không được chuyển nhật ký sang mẻ khác';
    end if;
  end if;
  if new.checked_on > current_date then
    raise exception 'Ngày kiểm tra không được ở tương lai';
  end if;
  return new;
end $fn$;
create trigger make_checks_before_write before insert or update on public.make_checks
  for each row execute function public.make_check_before_write();

alter table public.make_checks enable row level security;
-- Đọc theo quyền đọc mẻ (truy vấn con chạy theo RLS của recipe_makes)
create policy make_checks_read on public.make_checks for select
  using (exists (select 1 from public.recipe_makes m where m.id = make_id));
create policy make_checks_write on public.make_checks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.recipe_makes m where m.id = make_id and m.user_id = auth.uid()));
revoke all on public.make_checks from anon, authenticated;
grant select on public.make_checks to anon, authenticated;
grant insert (make_id, week, separated, smell_changed, color_changed, mold, ph, note, checked_on) on public.make_checks to authenticated;
grant update (separated, smell_changed, color_changed, mold, ph, note, checked_on) on public.make_checks to authenticated;
grant delete on public.make_checks to authenticated;

create view public.recipe_stability with (security_invoker = true) as
with latest as (
  select distinct on (c.make_id) m.recipe_id, c.make_id, c.week, c.separated, c.smell_changed, c.color_changed, c.mold
  from public.make_checks c
  join public.recipe_makes m on m.id = c.make_id
  order by c.make_id, c.week desc
)
select recipe_id,
       count(*)::int                                   as tracked_makes,
       count(*) filter (where week >= 4)::int          as tracked_4w,
       max(week)::int                                  as max_week,
       count(*) filter (where separated)::int          as separated,
       count(*) filter (where smell_changed)::int      as smell_changed,
       count(*) filter (where color_changed)::int      as color_changed,
       count(*) filter (where mold)::int               as mold
from latest
group by recipe_id;
grant select on public.recipe_stability to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Giới hạn tần suất
-- ---------------------------------------------------------------------------
create or replace function public.comment_rate_limit()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and not public.is_staff()
     and (select count(*) from public.comments c where c.user_id = auth.uid() and c.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Bạn bình luận quá nhanh: tối đa 30 bình luận mỗi giờ, hãy thử lại sau';
  end if;
  return new;
end $fn$;
create trigger comments_rate_limit before insert on public.comments
  for each row execute function public.comment_rate_limit();

create or replace function public.make_rate_limit()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and not public.is_staff()
     and (select count(*) from public.recipe_makes m where m.user_id = auth.uid() and m.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Tối đa 20 mẻ làm thử mỗi ngày, hãy thử lại sau';
  end if;
  return new;
end $fn$;
create trigger recipe_makes_rate_limit before insert on public.recipe_makes
  for each row execute function public.make_rate_limit();

revoke execute on function public.comment_rate_limit(), public.make_rate_limit(), public.make_check_before_write() from public, anon, authenticated;
