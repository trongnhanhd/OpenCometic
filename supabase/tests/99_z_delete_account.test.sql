-- Kiểm thử tự xoá tài khoản.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000de1', 'del@test',   '{"display_name":"Sắp xoá"}'),
  ('00000000-0000-0000-0000-000000000de2', 'keep@test',  '{"display_name":"Ở lại"}'),
  ('00000000-0000-0000-0000-000000000de3', 'admin2@test', '{"display_name":"Admin 2"}');
insert into public.recipes (id, slug, title_vi, category, product_type, status, author_id) values
  ('rcp_zz_del_pub', 'zz-del-pub', 'Đã xuất bản của người xoá', 'skin_care', 'leave_on', 'published', '00000000-0000-0000-0000-000000000de1'),
  ('rcp_zz_del_draft', 'zz-del-draft', 'Nháp của người xoá', 'skin_care', 'leave_on', 'draft', '00000000-0000-0000-0000-000000000de1'),
  ('rcp_zz_del_rej', 'zz-del-rej', 'Bị trả về của người xoá', 'skin_care', 'leave_on', 'rejected', '00000000-0000-0000-0000-000000000de1');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de1","role":"authenticated"}', false);
insert into public.user_equipment (equipment_id) values ('eq_scale');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de2","role":"authenticated"}', false);
insert into public.user_equipment (equipment_id) values ('eq_scale');
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.notifications (user_id, kind, title) values ('00000000-0000-0000-0000-000000000de1', 'comment', 'Thử');

-- Khách không gọi được
set role anon;
select tests.throws($$select public.delete_my_account()$$, 'permission', 'khách không gọi được');

-- Còn yêu cầu độc quyền đang làm → chặn
reset role;
insert into public.custom_requests (member_id, category, product_form, skin_type, goals, status)
  values ('00000000-0000-0000-0000-000000000de1', 'face_care', 'Serum', 'oily', 'Giảm dầu nhờn', 'in_progress')
  returning id as req \gset
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de1","role":"authenticated"}', false);
select tests.throws($$select public.delete_my_account()$$, 'độc quyền', 'chặn khi còn yêu cầu độc quyền đang làm');
reset role;
update public.custom_requests set status = 'delivered' where id = :'req';

-- Quản trị viên cuối cùng → chặn
select set_config('request.jwt.claims', '', false);
create temp table _admins as select id from public.profiles where role = 'admin';
update public.profiles set role = 'member' where role = 'admin';
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-000000000de3';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de3","role":"authenticated"}', false);
select tests.throws($$select public.delete_my_account()$$, 'quản trị viên cuối cùng', 'chặn quản trị viên cuối cùng');
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set role = 'admin' where id in (select id from _admins);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de3","role":"authenticated"}', false);
set role authenticated;
select public.delete_my_account();
reset role;
select tests.eq((select count(*) from auth.users where id = '00000000-0000-0000-0000-000000000de3')::int, 0, 'quản trị viên xoá được khi còn quản trị viên khác');

-- Xoá thành công
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000de1","role":"authenticated"}', false);
select public.delete_my_account();
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from auth.users where id = '00000000-0000-0000-0000-000000000de1')::int, 0, 'xoá tài khoản đăng nhập');
select tests.eq((select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000de1')::int, 0, 'xoá hồ sơ');
select tests.eq((select author_id::text from public.recipes where id = 'rcp_zz_del_pub'), null::text, 'giữ công thức đã xuất bản, bỏ tên tác giả');
select tests.eq((select count(*) from public.recipes where id in ('rcp_zz_del_draft', 'rcp_zz_del_rej'))::int, 0, 'xoá nháp và công thức bị trả về');
select tests.eq((select count(*) from public.user_equipment where user_id = '00000000-0000-0000-0000-000000000de1')::int, 0, 'xoá dữ liệu riêng');
select tests.eq((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000de1')::int, 0, 'xoá thông báo');
select tests.eq((select count(*) from public.custom_requests where id = :'req')::int, 0, 'xoá yêu cầu độc quyền đã giao');
select tests.eq((select count(*) from public.user_equipment where user_id = '00000000-0000-0000-0000-000000000de2')::int, 1, 'không đụng tới người khác');

delete from public.recipes where id = 'rcp_zz_del_pub';
delete from public.user_equipment;
delete from auth.users where id = '00000000-0000-0000-0000-000000000de2';
\o
