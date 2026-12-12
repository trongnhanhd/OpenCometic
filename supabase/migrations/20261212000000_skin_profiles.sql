-- Hồ sơ da của tài khoản.
-- Mỗi thành viên lưu 1 hồ sơ da; thành viên premium (và ban quản trị) lưu tới 10 hồ sơ
-- (ví dụ cho bản thân, người thân, da mặt và da đầu). Hồ sơ là dữ liệu riêng: chỉ chủ tài khoản
-- đọc và sửa được, kể cả ban quản trị cũng không xem. Khi đặt công thức độc quyền, người dùng chọn
-- hồ sơ để điền sẵn, bản sao được lưu vào yêu cầu.

create table public.skin_profiles (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name                 text not null check (char_length(btrim(name)) between 1 and 60),
  skin_type            text not null check (skin_type in ('dry', 'oily', 'combination', 'normal', 'sensitive')),
  sensitivity          text not null default 'low' check (sensitivity in ('low', 'medium', 'high')),
  concerns             text[] not null default '{}'
                         check (concerns <@ array['acne', 'dark_spots', 'aging', 'dehydration', 'redness', 'pores', 'dullness', 'eczema_prone', 'scalp_dandruff', 'other']::text[]),
  preferences          text[] not null default '{}'
                         check (preferences <@ array['vegan', 'fragrance_free', 'essential_oil_free', 'no_nut_oils', 'light_texture', 'rich_texture']::text[]),
  allergies            text check (char_length(allergies) <= 1000),
  current_products     text check (char_length(current_products) <= 1000),
  climate              text check (char_length(climate) <= 200),
  pregnant_or_nursing  boolean not null default false,
  notes                text check (char_length(notes) <= 2000),
  is_default           boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index skin_profiles_user_idx on public.skin_profiles (user_id, created_at);
create unique index skin_profiles_one_default on public.skin_profiles (user_id) where is_default;

alter table public.skin_profiles enable row level security;
create policy skin_profiles_select on public.skin_profiles for select to authenticated
  using (user_id = auth.uid());
create policy skin_profiles_insert on public.skin_profiles for insert to authenticated
  with check (user_id = auth.uid());
create policy skin_profiles_update on public.skin_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skin_profiles_delete on public.skin_profiles for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.skin_profiles from anon, authenticated;
grant select, delete on public.skin_profiles to authenticated;
grant insert (name, skin_type, sensitivity, concerns, preferences, allergies, current_products, climate,
              pregnant_or_nursing, notes, is_default) on public.skin_profiles to authenticated;
grant update (name, skin_type, sensitivity, concerns, preferences, allergies, current_products, climate,
              pregnant_or_nursing, notes, is_default) on public.skin_profiles to authenticated;

-- Số hồ sơ da tối đa của người dùng hiện tại
create or replace function public.skin_profile_limit()
returns integer language sql stable set search_path = '' as $$
  select case when public.is_premium() then 10 else 1 end
$$;
grant execute on function public.skin_profile_limit() to authenticated;

-- Giới hạn số hồ sơ; hồ sơ đầu tiên tự thành mặc định
create or replace function public.skin_profiles_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  n integer;
  lim integer := public.skin_profile_limit();
begin
  -- Khoá theo người dùng để hai lần thêm cùng lúc không vượt giới hạn
  perform pg_advisory_xact_lock(hashtext('skin_profiles:' || new.user_id::text));
  select count(*) into n from public.skin_profiles where user_id = new.user_id;
  if n >= lim then
    if lim = 1 then
      raise exception 'Tài khoản thường lưu được 1 hồ sơ da. Nâng cấp premium để lưu tới 10 hồ sơ.';
    end if;
    raise exception 'Bạn đã lưu tối đa % hồ sơ da.', lim;
  end if;
  new.name := btrim(new.name);
  if n = 0 then
    new.is_default := true;
  elsif new.is_default then
    update public.skin_profiles set is_default = false where user_id = new.user_id and is_default;
  end if;
  return new;
end $$;
create trigger skin_profiles_before_insert before insert on public.skin_profiles
  for each row execute function public.skin_profiles_before_insert();

create or replace function public.skin_profiles_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  new.name := btrim(new.name);
  -- Hồ sơ mặc định chỉ đổi bằng cách chọn hồ sơ khác làm mặc định
  if old.is_default and not new.is_default and pg_trigger_depth() = 1 then
    new.is_default := true;
  end if;
  if new.is_default and not old.is_default then
    update public.skin_profiles set is_default = false where user_id = new.user_id and is_default and id <> new.id;
  end if;
  return new;
end $$;
create trigger skin_profiles_before_update before update on public.skin_profiles
  for each row execute function public.skin_profiles_before_update();

-- Xoá hồ sơ mặc định thì hồ sơ cũ nhất còn lại thành mặc định
create or replace function public.skin_profiles_after_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.is_default then
    update public.skin_profiles set is_default = true
     where id = (select id from public.skin_profiles where user_id = old.user_id order by created_at, id limit 1);
  end if;
  return null;
end $$;
create trigger skin_profiles_after_delete after delete on public.skin_profiles
  for each row execute function public.skin_profiles_after_delete();
