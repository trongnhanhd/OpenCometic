-- Mở rộng hồ sơ da cho phần "Nghiên cứu hồ sơ da"
--   * Thêm độ tuổi, vùng khí hậu và mức tiếp xúc nắng (dùng để chọn kết cấu, nồng độ hoạt chất và nhắc chống nắng).
--   * Thêm 4 vấn đề da: mụn đầu đen, da tiết nhiều dầu, bề mặt da sần, da tổn thương do nắng
--     (áp dụng cho hồ sơ da và yêu cầu công thức độc quyền).
--   * Nối các vấn đề mới với đặc tính da để phần chấm độ phù hợp tính điểm cộng.
-- Danh sách hoạt chất theo vấn đề da và khung công thức gợi ý nằm trong lib/skin-research.ts (dữ liệu mở, có nguồn).

alter table public.skin_profiles
  add column age_group    text check (age_group in ('under_18', '18_29', '30_44', '45_59', '60_plus')),
  add column climate_zone text check (climate_zone in ('hot_humid', 'hot_dry', 'temperate', 'cold_dry', 'air_conditioned')),
  add column sun_exposure text check (sun_exposure in ('low', 'medium', 'high'));

grant insert (age_group, climate_zone, sun_exposure) on public.skin_profiles to authenticated;
grant update (age_group, climate_zone, sun_exposure) on public.skin_profiles to authenticated;

-- Danh sách vấn đề da mới cho cả hồ sơ da và yêu cầu công thức độc quyền
do $$
declare c record;
begin
  for c in
    select con.conrelid::regclass::text as tbl, con.conname
      from pg_constraint con
     where con.contype = 'c'
       and con.conrelid in ('public.skin_profiles'::regclass, 'public.custom_requests'::regclass)
       and pg_get_constraintdef(con.oid) like '%eczema_prone%'
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;

alter table public.skin_profiles add constraint skin_profiles_concerns_check
  check (concerns <@ array['acne', 'blackheads', 'oiliness', 'dark_spots', 'sun_damage', 'aging', 'dehydration', 'redness', 'pores',
                           'dullness', 'uneven_texture', 'eczema_prone', 'scalp_dandruff', 'other']::text[]);
alter table public.custom_requests add constraint custom_requests_concerns_check
  check (concerns <@ array['acne', 'blackheads', 'oiliness', 'dark_spots', 'sun_damage', 'aging', 'dehydration', 'redness', 'pores',
                           'dullness', 'uneven_texture', 'eczema_prone', 'scalp_dandruff', 'other']::text[]);

insert into public.skin_concern_traits (concern, trait) values
  ('blackheads', 'exfoliant_acid'), ('blackheads', 'oil_control'), ('blackheads', 'absorbent'),
  ('oiliness', 'oil_control'), ('oiliness', 'absorbent'),
  ('uneven_texture', 'gentle_exfoliant'), ('uneven_texture', 'exfoliant_acid'),
  ('sun_damage', 'antioxidant'), ('sun_damage', 'brightening'), ('sun_damage', 'soothing')
on conflict do nothing;

notify pgrst, 'reload schema';
