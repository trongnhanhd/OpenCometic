-- Lịch dùng hoạt chất và nhật ký theo dõi của từng hồ sơ da.
-- Dữ liệu riêng của người dùng: chỉ chủ tài khoản đọc và sửa, ban quản trị cũng không xem.
-- skin_routine_items: hoạt chất (hoặc sản phẩm) đang dùng cho một hồ sơ, buổi nào, mấy lần một tuần, từ ngày nào.
-- skin_check_ins: mỗi ngày ghi một dòng về tình trạng da để nhìn được thay đổi khi thêm hoặc bỏ hoạt chất.

create table public.skin_routine_items (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  profile_id     uuid not null references public.skin_profiles (id) on delete cascade,
  ingredient_id  text references public.ingredients (id) on delete set null,
  label          text not null check (char_length(btrim(label)) between 1 and 80),
  pct            numeric(6,3) check (pct > 0 and pct <= 100),
  slot           text not null default 'evening' check (slot in ('morning', 'evening', 'both')),
  times_per_week smallint not null default 7 check (times_per_week between 1 and 14),
  started_on     date not null default current_date,
  stopped_on     date check (stopped_on >= started_on),
  note           text check (char_length(note) <= 500),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index skin_routine_items_profile_idx on public.skin_routine_items (profile_id, started_on);

create table public.skin_check_ins (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  profile_id uuid not null references public.skin_profiles (id) on delete cascade,
  logged_on  date not null default current_date,
  -- 1 rất tệ, 5 rất tốt
  rating     smallint not null check (rating between 1 and 5),
  symptoms   text[] not null default '{}'
               check (symptoms <@ array['dryness', 'stinging', 'redness', 'breakout', 'peeling', 'oiliness', 'itch']::text[]),
  note       text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (profile_id, logged_on)
);
create index skin_check_ins_profile_idx on public.skin_check_ins (profile_id, logged_on desc);

alter table public.skin_routine_items enable row level security;
create policy skin_routine_items_select on public.skin_routine_items for select to authenticated
  using (user_id = auth.uid());
create policy skin_routine_items_insert on public.skin_routine_items for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.skin_profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy skin_routine_items_update on public.skin_routine_items for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skin_routine_items_delete on public.skin_routine_items for delete to authenticated
  using (user_id = auth.uid());

alter table public.skin_check_ins enable row level security;
create policy skin_check_ins_select on public.skin_check_ins for select to authenticated
  using (user_id = auth.uid());
create policy skin_check_ins_insert on public.skin_check_ins for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.skin_profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy skin_check_ins_update on public.skin_check_ins for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skin_check_ins_delete on public.skin_check_ins for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.skin_routine_items from anon, authenticated;
grant select, delete on public.skin_routine_items to authenticated;
grant insert (profile_id, ingredient_id, label, pct, slot, times_per_week, started_on, note) on public.skin_routine_items to authenticated;
grant update (ingredient_id, label, pct, slot, times_per_week, started_on, stopped_on, note) on public.skin_routine_items to authenticated;

revoke all on public.skin_check_ins from anon, authenticated;
grant select, delete on public.skin_check_ins to authenticated;
grant insert (profile_id, logged_on, rating, symptoms, note) on public.skin_check_ins to authenticated;
grant update (rating, symptoms, note) on public.skin_check_ins to authenticated;

-- Mỗi hồ sơ giữ tối đa 20 mục đang dùng để bảng lịch còn đọc được
create or replace function public.skin_routine_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtext('skin_routine:' || new.profile_id::text));
  select count(*) into n from public.skin_routine_items where profile_id = new.profile_id and stopped_on is null;
  if n >= 20 then
    raise exception 'Mỗi hồ sơ theo dõi tối đa 20 mục đang dùng. Hãy dừng bớt mục cũ.';
  end if;
  new.label := btrim(new.label);
  return new;
end $$;
create trigger skin_routine_before_insert before insert on public.skin_routine_items
  for each row execute function public.skin_routine_before_insert();

create or replace function public.skin_routine_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.label := btrim(new.label);
  return new;
end $$;
create trigger skin_routine_before_update before update on public.skin_routine_items
  for each row execute function public.skin_routine_before_update();

revoke execute on function public.skin_routine_before_insert(), public.skin_routine_before_update() from public, anon, authenticated;
