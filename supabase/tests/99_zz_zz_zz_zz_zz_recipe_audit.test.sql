-- Kiểm thử kiểm duyệt hai lớp: validate_recipe_submission, báo cáo quét, lịch sử duyệt, quyền đọc và ghi.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
begin;
\set admin 00000000-0000-0000-0000-0000000000a1
\set mod   00000000-0000-0000-0000-0000000000b1
\set tg    00000000-0000-0000-0000-0000000a0d01
\set khach 00000000-0000-0000-0000-0000000a0d02
select set_config('request.jwt.claims', '', false);
insert into auth.users (id, email, raw_user_meta_data) values (:'tg', 'ra1@test', '{"display_name":"Tác giả quét"}'), (:'khach', 'ra2@test', '{"display_name":"Người khác"}');
update public.profiles set premium_until = now() + interval '30 days' where id = :'tg';
update public.profiles set role = 'admin' where id = :'admin';
update public.profiles set role = 'moderator' where id = :'mod';
create function pg_temp.act(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, false) $$;

insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status, contains_water, ph_min, ph_max, target_regions)
select v.id, replace(v.id, '_', '-'), v.t, 'face_care', 'leave_on', :'tg', 'draft', v.w, 4.5, 5.5, '{VN,ASEAN}' from (values
  ('rcp_ra_dat', 'Nước dưỡng quét một', true), ('rcp_ra_thieu', 'Nước dưỡng quét hai', true), ('rcp_ra_tong', 'Dầu dưỡng quét ba', false)) v(id, t, w);
insert into public.recipe_phases (recipe_id, code, name_vi, position) select id, 'A', 'Pha A', 1 from public.recipes where id like 'rcp_ra_%';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage) select v.id, 'A', v.n, v.ing, v.pct from (values
  ('rcp_ra_dat', 1, 'ing_aqua', 71.3), ('rcp_ra_dat', 2, 'ing_glycerin', 21), ('rcp_ra_dat', 3, 'ing_aleurites_moluccana_seed_oil', 7), ('rcp_ra_dat', 4, 'ing_sodium_benzoate', 0.5), ('rcp_ra_dat', 5, 'ing_potassium_sorbate', 0.2),
  ('rcp_ra_thieu', 1, 'ing_aqua', 91), ('rcp_ra_thieu', 2, 'ing_glycerin', 9),
  ('rcp_ra_tong', 1, 'ing_cct', 60), ('rcp_ra_tong', 2, 'ing_jojoba', 39.99)) v(id, n, ing, pct);
insert into public.recipe_steps (recipe_id, step_no, text_vi) select id, 1, 'Trộn đều' from public.recipes where id like 'rcp_ra_%';

-- ---------------------------------------------------------------- Kiểm tra trước khi gửi
set role authenticated;
select pg_temp.act(:'tg');
select public.validate_recipe_submission('rcp_ra_dat') as v \gset
select tests.ok((:'v'::jsonb ->> 'ok')::boolean, 'công thức đủ điều kiện');
select tests.eq((:'v'::jsonb ->> 'total_pct')::numeric, 100::numeric, 'tổng tỷ lệ');
select tests.eq(:'v'::jsonb -> 'preservatives', '["Potassium Sorbate", "Sodium Benzoate"]'::jsonb, 'liệt kê chất bảo quản');
select tests.ok(:'v'::jsonb -> 'allergens' @> '["tree_nut"]', 'lấy chất gây dị ứng từ bảng nguyên liệu');
select tests.ok(public.validate_recipe_submission('rcp_ra_thieu') -> 'errors' @> '[{"code": "no_preservative"}]', 'có nước mà thiếu bảo quản');
select tests.ok(public.validate_recipe_submission('rcp_ra_tong') -> 'errors' @> '[{"code": "total"}]', '99,99% chưa phải 100%');
select tests.throws($$select public.set_recipe_status('rcp_ra_thieu', 'pending_review')$$, 'chất bảo quản', 'không gửi được khi thiếu bảo quản');
select tests.throws($$select public.set_recipe_status('rcp_ra_tong', 'pending_review')$$, '100%', 'không gửi được khi tổng sai');
select tests.throws($$select public.recipe_safety_audit('rcp_ra_dat')$$, 'permission denied', 'người dùng không gọi thẳng hàm quét');
select tests.throws($$select public.save_recipe_audit('rcp_ra_dat', 'x', '{}')$$, 'permission denied', 'người dùng không ghi được kết quả quét');
select tests.throws($$select public.recipes_for_audit('all')$$, 'permission denied', 'người dùng không đọc được hàng chờ quét');

-- ---------------------------------------------------------------- Gửi duyệt: máy quét ghi báo cáo ngay
select public.set_recipe_status('rcp_ra_dat', 'pending_review', 'Nhờ xem giúp');
select safety_audit_log as l from public.recipes where id = 'rcp_ra_dat' \gset
select tests.eq(:'l'::jsonb ->> 'level', 'green', 'không có cảnh báo');
select tests.eq(:'l'::jsonb -> 'compliant_regions', '["VN", "ASEAN", "EU"]'::jsonb, 'khu vực đạt');
select tests.eq((select concat_ws('|', from_status, to_status, actor_role, notes, safety_audit_log ->> 'level') from public.recipe_reviews_history where recipe_id = 'rcp_ra_dat'),
  'draft|pending_review|author|Nhờ xem giúp|green', 'tác giả xem được lịch sử, có bản chụp kết quả quét');
select tests.ok((select warnings_checked @> '[{"category": "preservation", "status": "pending_review"}]' from public.recipe_reviews_history where recipe_id = 'rcp_ra_dat'), 'ghi các cảnh báo lúc đó');
select tests.eq((select reviewer_notes from public.recipes where id = 'rcp_ra_dat'), null, 'lời nhắn của tác giả không phải ghi chú người duyệt');

-- ---------------------------------------------------------------- Quyền
select tests.throws($$select public.set_recipe_status('rcp_ra_dat', 'published')$$, 'không có quyền', 'tác giả không tự duyệt');
select tests.throws($$select public.set_recipe_status('rcp_ra_dat', 'rejected')$$, 'không có quyền', 'tác giả không tự từ chối');
select tests.throws($$update public.recipes set safety_audit_log = '{}' where id = 'rcp_ra_dat'$$, 'permission denied', 'tác giả không sửa thẳng được bảng');
select tests.throws($$insert into public.recipe_reviews_history (recipe_id, recipe_version, to_status, actor_role) values ('rcp_ra_dat', 1, 'published', 'admin')$$, 'permission denied', 'không tự thêm lịch sử');
select pg_temp.act(:'khach');
select tests.eq((select count(*)::int from public.recipes where id like 'rcp_ra_%'), 0, 'người khác không thấy nháp và bài chờ duyệt');
select tests.eq((select count(*)::int from public.recipe_reviews_history where recipe_id like 'rcp_ra_%'), 0, 'người khác không thấy lịch sử');
select tests.throws($$select public.validate_recipe_submission('rcp_ra_dat')$$, 'Không tìm thấy', 'người khác không kiểm tra được');
select tests.throws($$select public.set_recipe_status('rcp_ra_dat', 'published')$$, 'không có quyền', 'người khác không duyệt được');
select pg_temp.act(:'admin');
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_ra_dat'$$, 'permission denied', 'quản trị viên cũng phải đi qua hàm duyệt');
select tests.throws($$update public.recipe_reviews_history set notes = 'x'$$, 'permission denied', 'quản trị viên không sửa được lịch sử');
select tests.throws($$delete from public.recipe_reviews_history$$, 'permission denied', 'quản trị viên không xoá được lịch sử');

-- ---------------------------------------------------------------- Trả về, gửi lại, đăng
select pg_temp.act(:'mod');
select public.set_recipe_status('rcp_ra_dat', 'rejected', 'Ghi rõ bước khuấy');
select pg_temp.act(:'tg');
select tests.eq((select reviewer_notes from public.recipes where id = 'rcp_ra_dat'), 'Ghi rõ bước khuấy', 'tác giả đọc được lý do');
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipes set status = 'draft' where id = 'rcp_ra_dat';
set role authenticated;
select pg_temp.act(:'tg');
select public.set_recipe_status('rcp_ra_dat', 'pending_review');
select tests.eq((select reviewer_notes from public.recipes where id = 'rcp_ra_dat'), 'Ghi rõ bước khuấy', 'người duyệt sau vẫn thấy yêu cầu cũ');

-- Python ghi báo cáo kỹ hơn
reset role;
select set_config('request.jwt.claims', '', false);
select public.recipes_for_audit('new') as q \gset
select tests.eq((select count(*)::int from jsonb_array_elements(:'q'::jsonb) e where e ->> 'id' = 'rcp_ra_dat'), 1, 'có trong hàng chờ quét');
select e ->> 'fingerprint' as fp from jsonb_array_elements(:'q'::jsonb) e where e ->> 'id' = 'rcp_ra_dat' \gset
select tests.ok(not public.save_recipe_audit('rcp_ra_dat', 'cũ', '{"level": "green", "findings": [], "compliant_regions": []}'), 'công thức đã đổi thì bỏ kết quả');
select tests.throws($$select public.save_recipe_audit('rcp_ra_dat', 'x', '{"level": "xanh"}')$$, 'không đúng dạng', 'báo cáo sai dạng');
select tests.ok(public.save_recipe_audit('rcp_ra_dat', :'fp', '{"level": "yellow", "findings": [{"level": "yellow", "code": "benzene", "message": "Xem lại"}], "compliant_regions": ["VN"]}'), 'ghi được');
select tests.eq((select count(*)::int from jsonb_array_elements(public.recipes_for_audit('new')) e where e ->> 'id' = 'rcp_ra_dat'), 0, 'quét rồi thì ra khỏi hàng chờ');

set role authenticated;
select pg_temp.act(:'mod');
select tests.eq((select m.message from public.moderate_recipes(array['rcp_ra_dat'], 'published', null, true) m), null, 'điều hành viên đăng');
select tests.eq((select concat_ws('|', status, reviewer_notes, safety_audit_log ->> 'engine', safety_audit_log ->> 'level') from public.recipes where id = 'rcp_ra_dat'), 'published|python|yellow', 'đăng thì xoá ghi chú, giữ bản quét kỹ hơn');
select tests.eq((select concat_ws('|', actor_id = :'mod', actor_role, safety_audit_log ->> 'level', warnings_checked @> '[{"status": "approved"}]') from public.recipe_reviews_history where recipe_id = 'rcp_ra_dat' order by id desc limit 1),
  't|moderator|yellow|t', 'lịch sử ghi ai duyệt, kết quả quét và cảnh báo đã duyệt');
select tests.eq((select string_agg(to_status, ',' order by id) from public.recipe_reviews_history where recipe_id = 'rcp_ra_dat'), 'pending_review,rejected,pending_review,published', 'đủ các lần đổi trạng thái');

-- Bản đang đăng chuyển sang đỏ: báo ban điều hành một lần
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.notifications;
select public.save_recipe_audit('rcp_ra_dat', :'fp', '{"level": "red", "findings": [{"level": "red", "code": "over_limit", "message": "Vượt giới hạn"}], "compliant_regions": []}') from generate_series(1, 2);
select tests.eq((select count(*)::int from public.notifications where title like 'Quét an toàn%'), (select count(*)::int from public.profiles where role in ('admin', 'moderator')), 'mỗi người trong ban điều hành một thông báo');
select tests.eq((select status from public.recipes where id = 'rcp_ra_dat'), 'published', 'không tự gỡ');
set role anon;
select tests.eq((select count(*)::int from public.recipes where id = 'rcp_ra_dat'), 1, 'khách đọc được bản đã đăng');
select tests.throws($$select 1 from public.recipe_reviews_history$$, 'permission denied', 'khách không đọc được lịch sử');
reset role;
rollback;
