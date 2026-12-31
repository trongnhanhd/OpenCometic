-- Tài khoản tối cao cấp và rút quyền quản trị; quản trị viên khác chỉ cấp được.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data, last_sign_in_at) values
  ('00000000-0000-0000-0000-00000000fb01', 'so-owner@test', '{"display_name":"Tối cao"}', now()),
  ('00000000-0000-0000-0000-00000000fb02', 'so-admin@test', '{"display_name":"Quản trị"}', now()),
  ('00000000-0000-0000-0000-00000000fb03', 'So-User@test', '{"display_name":"Thành viên"}', now()),
  ('00000000-0000-0000-0000-00000000fb04', 'so-new@test', '{"display_name":"Chưa vào"}', null);
create function pg_temp.act(p_who text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000fb0' || p_who)::text, true) $$;
create function pg_temp.role_of(p_who text) returns text language sql as $$ select role from public.profiles where id = ('00000000-0000-0000-0000-00000000fb0' || p_who)::uuid $$;
update public.profiles set role = 'admin' where id in ('00000000-0000-0000-0000-00000000fb01', '00000000-0000-0000-0000-00000000fb02');
delete from public.site_owner;
insert into public.site_owner (user_id) values ('00000000-0000-0000-0000-00000000fb01');

-- Khách và thành viên
set local role anon;
select tests.throws($$select public.grant_admin('so-user@test')$$, 'permission denied', 'khách không cấp được');
select tests.throws($$select public.list_admins()$$, 'permission denied', 'khách không xem được danh sách');
set local role authenticated;
select pg_temp.act('3');
select tests.throws($$select public.grant_admin('so-user@test')$$, 'Chỉ quản trị viên', 'thành viên không tự cấp quyền');
select tests.throws($$select public.revoke_admin('00000000-0000-0000-0000-00000000fb02')$$, 'tài khoản tối cao', 'thành viên không rút được');
select tests.throws($$select public.list_admins()$$, 'Chỉ quản trị viên', 'thành viên không xem được email quản trị viên');
select tests.throws($$select * from public.site_owner$$, 'permission denied', 'không đọc thẳng bảng');

-- Quản trị viên thường: cấp được, không rút được bằng đường nào
select pg_temp.act('2');
select tests.eq(public.is_owner(), false, 'quản trị viên thường không phải tối cao');
select tests.eq(public.grant_admin('  so-user@TEST '), 'Thành viên', 'quản trị viên thường cấp được');
select tests.eq(pg_temp.role_of('3'), 'admin', 'đã thành quản trị viên');
select tests.throws($$select public.grant_admin('so-user@test')$$, 'đã là quản trị viên', 'cấp hai lần thì báo');
select tests.throws($$select public.grant_admin('so-new@test')$$, 'đăng nhập', 'chưa đăng nhập lần nào thì chưa cấp');
select tests.throws($$select public.revoke_admin('00000000-0000-0000-0000-00000000fb03')$$, 'tài khoản tối cao', 'không rút qua hàm');
select tests.throws($$update public.profiles set role = 'member' where id = '00000000-0000-0000-0000-00000000fb03'$$, 'tài khoản tối cao', 'không rút qua API');
select tests.throws($$update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000fb03'$$, 'tài khoản tối cao', 'không hạ xuống điều hành viên');
select tests.throws($$update public.profiles set role = 'member' where id = '00000000-0000-0000-0000-00000000fb01'$$, 'tài khoản tối cao', 'không hạ tài khoản tối cao');
select tests.throws($$update public.profiles set id = '00000000-0000-0000-0000-00000000fb99' where id = '00000000-0000-0000-0000-00000000fb03'$$, 'mã tài khoản', 'không đổi mã tài khoản');
select tests.throws($$update public.site_owner set user_id = auth.uid()$$, 'permission denied', 'không tự nhận làm tối cao');
select tests.throws($$insert into public.site_owner (user_id) values (auth.uid())$$, 'permission denied', 'không ghi được bảng');
select tests.eq((select granted_by from public.list_admins() where email = 'So-User@test'), 'Quản trị', 'danh sách ghi người cấp');
select tests.eq((select is_owner from public.list_admins() limit 1), true, 'tài khoản tối cao đứng đầu');
select tests.eq(public.is_sole_admin(), false, 'quản trị viên thường vẫn cần người khác duyệt việc của mình');
reset role;
select tests.eq((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000fb03' and link = '/admin')::int, 1, 'báo cho người được cấp');

-- Tài khoản tối cao: rút được, không tự hạ, không xoá được
set local role authenticated;
select pg_temp.act('1');
select tests.eq(public.is_sole_admin(), true, 'tài khoản tối cao tự xử lý được việc của mình dù có nhiều quản trị viên');
select tests.eq(public.revoke_admin('00000000-0000-0000-0000-00000000fb03'), 'Thành viên', 'rút được');
select tests.eq(pg_temp.role_of('3'), 'member', 'về thành viên');
select tests.throws($$select public.revoke_admin('00000000-0000-0000-0000-00000000fb03')$$, 'không còn', 'rút hai lần thì báo');
select tests.throws($$select public.revoke_admin(auth.uid())$$, 'Không ai rút', 'không tự rút quyền tối cao');
select tests.throws($$select public.delete_my_account()$$, 'tài khoản tối cao', 'không xoá được tài khoản tối cao');
reset role;
select set_config('request.jwt.claims', '', true);
select tests.throws($$update public.profiles set role = 'member' where id = '00000000-0000-0000-0000-00000000fb01'$$, 'Không ai rút', 'SQL Editor cũng không hạ nhầm được');
select tests.eq((select string_agg(from_status || '>' || to_status, ',' order by id) from public.moderation_events where entity_type = 'profile' and entity_id = '00000000-0000-0000-0000-00000000fb03'), 'member>admin,admin>member', 'ghi đủ lịch sử');
rollback;
