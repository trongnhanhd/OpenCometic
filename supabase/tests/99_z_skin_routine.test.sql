-- Lịch dùng hoạt chất và nhật ký da: chỉ chủ hồ sơ đọc và ghi, mỗi ngày một dòng nhật ký, tối đa 20 mục đang dùng.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.skin_profiles;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.skin_profiles (name, skin_type, concerns) values ('Da mặt', 'oily', '{acne}');
select (select id from public.skin_profiles)::text as pid \gset

insert into public.skin_routine_items (profile_id, ingredient_id, label, pct, slot, times_per_week)
  values (:'pid', 'ing_salicylic_acid', '  BHA 2%  ', 2, 'evening', 3);
select tests.eq((select label from public.skin_routine_items), 'BHA 2%', 'thêm được mục vào lịch, tên được cắt khoảng trắng');
select tests.throws($$insert into public.skin_routine_items (profile_id, label, slot) values ((select id from public.skin_profiles), 'X', 'trua')$$, 'check', 'buổi ngoài danh sách bị từ chối');
select tests.throws($$insert into public.skin_routine_items (profile_id, label, times_per_week) values ((select id from public.skin_profiles), 'X', 20)$$, 'check', 'số lần mỗi tuần vượt mức bị từ chối');

insert into public.skin_check_ins (profile_id, logged_on, rating, symptoms) values (:'pid', current_date, 4, '{dryness}');
select tests.throws($$insert into public.skin_check_ins (profile_id, logged_on, rating) values ((select id from public.skin_profiles), current_date, 3)$$, 'duplicate key', 'mỗi ngày chỉ một dòng nhật ký');
select tests.throws($$insert into public.skin_check_ins (profile_id, logged_on, rating) values ((select id from public.skin_profiles), current_date - 1, 9)$$, 'check', 'điểm ngoài 1–5 bị từ chối');
select tests.throws($$insert into public.skin_check_ins (profile_id, logged_on, rating, symptoms) values ((select id from public.skin_profiles), current_date - 1, 3, '{khac}')$$, 'check', 'dấu hiệu ngoài danh sách bị từ chối');
update public.skin_check_ins set rating = 5, note = 'da dịu hơn';
select tests.eq((select rating::text || '/' || note from public.skin_check_ins), '5/da dịu hơn', 'sửa được dòng nhật ký của mình');

-- Người khác không thấy và không ghi được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.skin_routine_items)::int, 0, 'người khác không thấy lịch dùng');
select tests.eq((select count(*) from public.skin_check_ins)::int, 0, 'người khác không thấy nhật ký da');
select tests.throws(
  'insert into public.skin_routine_items (profile_id, label) values (' || quote_literal(:'pid'::text) || ', ''Chen vào'')',
  'row-level security', 'người khác không ghi vào hồ sơ không phải của mình');
select tests.throws(
  'insert into public.skin_check_ins (profile_id, rating) values (' || quote_literal(:'pid'::text) || ', 1)',
  'row-level security', 'người khác không ghi nhật ký cho hồ sơ của mình');

reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select count(*) from public.skin_routine_items$$, 'permission denied', 'khách không đọc được lịch dùng');
select tests.throws($$select count(*) from public.skin_check_ins$$, 'permission denied', 'khách không đọc được nhật ký da');

-- Giới hạn 20 mục đang dùng
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.skin_routine_items (profile_id, label)
  select :'pid', 'Mục ' || g from generate_series(2, 20) g;
select tests.throws($$insert into public.skin_routine_items (profile_id, label) values ((select id from public.skin_profiles), 'Mục 21')$$, 'tối đa 20 mục', 'mỗi hồ sơ tối đa 20 mục đang dùng');
update public.skin_routine_items set stopped_on = current_date where label = 'Mục 2';
insert into public.skin_routine_items (profile_id, label) values (:'pid', 'Mục 21');
select tests.eq((select count(*) from public.skin_routine_items where stopped_on is null)::int, 20, 'dừng một mục thì thêm được mục mới');

-- Xoá hồ sơ thì lịch và nhật ký đi theo
delete from public.skin_profiles;
select tests.eq((select count(*) from public.skin_routine_items)::int, 0, 'xoá hồ sơ thì lịch dùng bị xoá theo');
select tests.eq((select count(*) from public.skin_check_ins)::int, 0, 'xoá hồ sơ thì nhật ký bị xoá theo');

reset role;
select set_config('request.jwt.claims', '', false);
