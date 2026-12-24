-- Kiểm thử submit_recipe: phải có đủ hai xác nhận của tác giả, gửi không thành công thì không ghi xác nhận.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
begin;
\set mod   00000000-0000-0000-0000-0000000000b1
\set tg    00000000-0000-0000-0000-0000000a0e01
\set khach 00000000-0000-0000-0000-0000000a0e02
select set_config('request.jwt.claims', '', false);
insert into auth.users (id, email, raw_user_meta_data) values (:'tg', 'rc1@test', '{"display_name":"Tác giả gửi"}'), (:'khach', 'rc2@test', '{"display_name":"Người khác"}');
update public.profiles set role = 'moderator' where id = :'mod';
create function pg_temp.act(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, false) $$;
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status, target_regions) values
  ('rcp_rc_a', 'rcp-rc-a', 'Dầu dưỡng xác nhận một', 'body_care', 'leave_on', :'tg', 'draft', '{VN}'),
  ('rcp_rc_b', 'rcp-rc-b', 'Dầu dưỡng xác nhận hai', 'body_care', 'leave_on', :'tg', 'draft', '{VN}');
insert into public.recipe_phases (recipe_id, code, name_vi, position) values ('rcp_rc_a', 'A', 'Pha dầu', 1), ('rcp_rc_b', 'A', 'Pha dầu', 1);
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage) values
  ('rcp_rc_a', 'A', 1, 'ing_cct', 63), ('rcp_rc_a', 'A', 2, 'ing_jojoba', 37), ('rcp_rc_b', 'A', 1, 'ing_cct', 50);
insert into public.recipe_steps (recipe_id, step_no, text_vi) values ('rcp_rc_a', 1, 'Trộn đều'), ('rcp_rc_b', 1, 'Trộn đều');

set role authenticated;
select pg_temp.act(:'tg');
select tests.throws($$select public.submit_recipe('rcp_rc_a', false, true)$$, 'giấy phép', 'thiếu đồng ý giấy phép');
select tests.throws($$select public.submit_recipe('rcp_rc_a', null, true)$$, 'giấy phép', 'bỏ trống cũng là chưa đồng ý');
select tests.throws($$select public.submit_recipe('rcp_rc_a', true, false)$$, 'làm thử', 'thiếu xác nhận làm thử');
select tests.throws($$select public.submit_recipe('rcp_rc_b', true, true)$$, '100%', 'công thức chưa đạt vẫn bị chặn');
select tests.eq((select count(*)::int from public.recipe_consents), 0, 'không gửi được thì không ghi xác nhận');
select public.submit_recipe('rcp_rc_a', true, true);
select tests.eq((select status from public.recipes where id = 'rcp_rc_a'), 'pending_review', 'gửi được');
select tests.eq((select concat_ws('|', user_id = :'tg', license, recipe_version) from public.recipe_consents where recipe_id = 'rcp_rc_a'), 't|CC-BY-SA-4.0|1', 'ghi ai xác nhận, giấy phép và phiên bản');
select public.submit_recipe('rcp_rc_a', true, true);
select tests.eq((select count(*)::int from public.recipe_consents), 1, 'bấm hai lần không ghi thêm');
select tests.throws($$insert into public.recipe_consents (recipe_id, recipe_version, license) values ('rcp_rc_a', 1, 'x')$$, 'permission denied', 'không ghi thẳng vào bảng');

select pg_temp.act(:'khach');
select tests.throws($$select public.submit_recipe('rcp_rc_b', true, true)$$, 'Không tìm thấy', 'không gửi được công thức của người khác');
select tests.eq((select count(*)::int from public.recipe_consents), 0, 'người khác không đọc được xác nhận');
select pg_temp.act(:'mod');
select tests.eq((select count(*)::int from public.recipe_consents where recipe_id = 'rcp_rc_a'), 1, 'người duyệt đọc được');
reset role;
update public.recipe_items set percentage = 100 where recipe_id = 'rcp_rc_b';
set role authenticated;
select public.submit_recipe('rcp_rc_b', false, false);
select tests.eq((select count(*)::int from public.recipe_consents where recipe_id = 'rcp_rc_b'), 0, 'ban điều hành gửi hộ thì không ghi thay tác giả');
set role anon;
select tests.throws($$select public.submit_recipe('rcp_rc_a', true, true)$$, 'permission denied', 'khách không gọi được');
reset role;
rollback;
