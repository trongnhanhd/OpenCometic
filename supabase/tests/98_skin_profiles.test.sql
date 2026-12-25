-- Kiểm thử hồ sơ da: chỉ chủ tài khoản thấy, tài khoản thường 1 hồ sơ, premium tối đa 10, hồ sơ mặc định.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c2';
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c1';

set role authenticated;
-- c2: tài khoản thường
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq(public.skin_profile_limit(), 3, 'tài khoản thường lưu 3 hồ sơ da');
select tests.throws($$insert into public.skin_profiles (name, skin_type, concerns) values ('X', 'dry', '{tan_nang}')$$, 'check', 'vấn đề da ngoài danh sách bị từ chối');
insert into public.skin_profiles (name, skin_type, concerns) values ('  Da mặt  ', 'oily', '{acne,pores}');
select tests.eq((select name || '/' || is_default from public.skin_profiles), 'Da mặt/true', 'hồ sơ đầu tiên tự thành mặc định, tên được cắt khoảng trắng');
insert into public.skin_profiles (name, skin_type) values ('Da đầu', 'dry'), ('Của mẹ', 'dry');
select tests.throws($$insert into public.skin_profiles (name, skin_type) values ('Của bố', 'dry')$$, '3 hồ sơ da. Nâng cấp gói Pro', 'tài khoản thường không lưu hồ sơ thứ tư');
delete from public.skin_profiles where name in ('Da đầu', 'Của mẹ');
update public.skin_profiles set skin_type = 'combination', is_default = false;
select tests.eq((select skin_type || '/' || is_default from public.skin_profiles), 'combination/true', 'sửa được hồ sơ, không bỏ được mặc định');
select tests.throws($$update public.skin_profiles set user_id = '00000000-0000-0000-0000-0000000000c1'$$, 'permission', 'không chuyển hồ sơ sang tài khoản khác');
select tests.throws($$insert into public.skin_profiles (user_id, name, skin_type) values ('00000000-0000-0000-0000-0000000000c1', 'Giả', 'dry')$$, 'permission', 'không tạo hồ sơ cho người khác');

-- c1: premium
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq(public.skin_profile_limit(), 10, 'premium lưu tới 10 hồ sơ da');
select tests.eq((select count(*) from public.skin_profiles)::int, 0, 'không thấy hồ sơ da của người khác');
update public.skin_profiles set name = 'Bị sửa';
delete from public.skin_profiles;
insert into public.skin_profiles (name, skin_type) select 'Hồ sơ ' || g, 'normal' from generate_series(1, 10) g;
select tests.eq((select count(*) from public.skin_profiles)::int, 10, 'premium lưu được 10 hồ sơ');
select tests.eq((select count(*) filter (where is_default) from public.skin_profiles)::int, 1, 'chỉ một hồ sơ mặc định');
select tests.throws($$insert into public.skin_profiles (name, skin_type) values ('Hồ sơ 11', 'dry')$$, 'tối đa 10', 'premium không vượt 10 hồ sơ');
update public.skin_profiles set is_default = true where name = 'Hồ sơ 5';
select tests.eq((select string_agg(name, ',') from public.skin_profiles where is_default), 'Hồ sơ 5', 'đổi hồ sơ mặc định');
delete from public.skin_profiles where name = 'Hồ sơ 5';
select tests.eq((select count(*) from public.skin_profiles where is_default)::int, 1, 'xoá hồ sơ mặc định thì một hồ sơ khác thành mặc định');
delete from public.skin_profiles where name not in ('Hồ sơ 1', 'Hồ sơ 2', 'Hồ sơ 3', 'Hồ sơ 4');

-- Hết hạn premium: giữ hồ sơ cũ nhưng không thêm được
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000000c1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.skin_profiles)::int, 4, 'hết hạn premium vẫn giữ hồ sơ đã lưu');
select tests.eq((select count(*) from public.skin_profiles where is_default)::int, 1, 'vẫn còn đúng một hồ sơ mặc định');
select tests.throws($$insert into public.skin_profiles (name, skin_type) values ('Mới', 'dry')$$, 'Nâng cấp gói Pro', 'hết hạn premium không thêm hồ sơ mới');

-- c2 vẫn còn hồ sơ của mình (c1 không sửa, xoá được)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select name from public.skin_profiles), 'Da mặt', 'hồ sơ của c2 không bị người khác sửa hay xoá');

-- Khách không đọc được
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.skin_profiles$$, 'permission', 'khách không đọc được hồ sơ da');

-- Ban quản trị cũng không xem hồ sơ da của thành viên
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.skin_profiles)::int, 0, 'admin không xem hồ sơ da của thành viên');
select tests.eq(public.skin_profile_limit(), 10, 'ban quản trị lưu tới 10 hồ sơ');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c1';
delete from public.skin_profiles;
