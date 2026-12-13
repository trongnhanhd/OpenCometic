-- Lô 34: bộ dụng cụ của tôi.
--   Thành viên đánh dấu dụng cụ mình đang có; trang công thức và chế độ làm từng bước dùng danh sách này
--   để báo còn thiếu dụng cụ nào và gợi ý công thức làm được ngay với dụng cụ sẵn có.
--   Danh sách là riêng tư.

create table public.user_equipment (
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  equipment_id  text not null references public.equipment (id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, equipment_id)
);

create or replace function public.user_equipment_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.user_id := auth.uid();
  return new;
end $fn$;
create trigger user_equipment_guard before insert on public.user_equipment
  for each row execute function public.user_equipment_guard();

alter table public.user_equipment enable row level security;
create policy user_equipment_own on public.user_equipment for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.user_equipment from anon, authenticated;
grant select, delete on public.user_equipment to authenticated;
grant insert (equipment_id) on public.user_equipment to authenticated;
