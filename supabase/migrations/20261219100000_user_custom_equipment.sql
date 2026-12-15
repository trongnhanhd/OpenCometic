-- Bộ dụng cụ: thành viên tự thêm dụng cụ chưa có trong danh mục (gõ tên, nhiều tên một lúc).
-- Danh sách riêng tư như user_equipment; không ảnh hưởng gợi ý "làm được ngay" (công thức chỉ ghi dụng cụ trong danh mục).

create table public.user_custom_equipment (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 2 and 120),
  created_at  timestamptz not null default now()
);
create unique index user_custom_equipment_name_idx on public.user_custom_equipment (user_id, lower(btrim(name)));

create or replace function public.user_custom_equipment_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.user_id := auth.uid();
  new.name := regexp_replace(btrim(new.name), '\s+', ' ', 'g');
  if (select count(*) from public.user_custom_equipment where user_id = auth.uid()) >= 200 then
    raise exception 'Tối đa 200 dụng cụ tự thêm';
  end if;
  return new;
end $fn$;
create trigger user_custom_equipment_guard before insert on public.user_custom_equipment
  for each row execute function public.user_custom_equipment_guard();
revoke execute on function public.user_custom_equipment_guard() from public, anon, authenticated;

alter table public.user_custom_equipment enable row level security;
create policy user_custom_equipment_own on public.user_custom_equipment for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.user_custom_equipment from anon, authenticated;
grant select, delete on public.user_custom_equipment to authenticated;
grant insert (name) on public.user_custom_equipment to authenticated;
