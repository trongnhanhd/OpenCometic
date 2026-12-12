-- Kiểm thử phần mở rộng hồ sơ da: độ tuổi, khí hậu, mức nắng và vấn đề da mới.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.skin_profiles where user_id = '00000000-0000-0000-0000-0000000000c2';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.skin_profiles (name, skin_type, concerns, age_group, climate_zone, sun_exposure)
values ('Da mặt', 'oily', '{blackheads,oiliness,uneven_texture,sun_damage}', '18_29', 'hot_humid', 'high');
select tests.eq((select age_group || '/' || climate_zone || '/' || sun_exposure from public.skin_profiles), '18_29/hot_humid/high',
                'lưu được độ tuổi, vùng khí hậu, mức nắng');
select tests.eq((select cardinality(concerns) from public.skin_profiles)::int, 4, 'lưu được 4 vấn đề da mới');
select tests.throws($$update public.skin_profiles set climate_zone = 'sa_mac'$$, 'check', 'vùng khí hậu ngoài danh sách bị từ chối');
select tests.throws($$update public.skin_profiles set concerns = '{tan_nang}'$$, 'check', 'vấn đề da ngoài danh sách vẫn bị từ chối');
update public.skin_profiles set age_group = null, climate_zone = null, sun_exposure = null;
select tests.eq((select count(*) from public.skin_profiles where age_group is null and climate_zone is null)::int, 1, 'các trường mới không bắt buộc');

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.skin_concern_traits where concern in ('blackheads', 'oiliness', 'uneven_texture', 'sun_damage'))::int, 10,
                'vấn đề da mới được nối với đặc tính da');
delete from public.skin_profiles where user_id = '00000000-0000-0000-0000-0000000000c2';
