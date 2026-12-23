-- Kiểm thử tự duyệt: chỉ quản trị viên duy nhất, chỉ công thức của mình.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
\set a1 '00000000-0000-0000-0000-0000000000a1'
\set b1 '00000000-0000-0000-0000-0000000000b1'
\set c1 '00000000-0000-0000-0000-0000000000c1'

reset role;
select set_config('request.jwt.claims', '', false);
-- Các kiểm thử trước để lại nhiều quản trị viên: tạm chỉ giữ a1, cuối tệp trả lại vai trò cũ
create temp table _roles as select id, role from public.profiles;
update public.profiles set role = 'moderator' where role = 'admin' and id <> :'a1' or id = :'b1';
select tests.eq((select count(*)::int from public.profiles where role = 'admin'), 1, 'còn một quản trị viên để thử');
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status, contains_water, ph_min, ph_max)
select v.id, replace(v.id, '_', '-'), 'Tự duyệt ' || v.id, 'face_care', 'leave_on', v.a::uuid, 'draft', true, 4.5, 5.5
from (values ('rcp_sa_admin', :'a1'), ('rcp_sa_mod', :'b1'), ('rcp_sa_member', :'c1')) v(id, a);
insert into public.recipe_phases (recipe_id, code, name_vi, position) select id, 'A', 'Pha A', 1 from public.recipes where id like 'rcp_sa_%';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
select r.id, 'A', v.n, v.ing, v.pct from public.recipes r, (values (1, 'ing_aqua', 83), (2, 'ing_glycerin', 16.3), (3, 'ing_sodium_benzoate', 0.5), (4, 'ing_potassium_sorbate', 0.2)) v(n, ing, pct)
where r.id like 'rcp_sa_%';
insert into public.recipe_steps (recipe_id, step_no, text_vi) select id, 1, 'Trộn đều' from public.recipes where id like 'rcp_sa_%';

-- Điều hành viên: vẫn không tự đăng, không tự duyệt cảnh báo của công thức mình
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'b1'), false);
select tests.eq(public.is_sole_admin(), false, 'điều hành viên không phải quản trị viên duy nhất');
select public.set_recipe_status('rcp_sa_mod', 'pending_review');
select tests.eq((select ok from public.moderate_recipes(array['rcp_sa_mod'], 'published', null, true)), false, 'điều hành viên không tự đăng');
insert into public.safety_warnings (scope, target_id, severity, category, text_vi) values ('recipe', 'rcp_sa_admin', 'danger', 'allergy', 'Cảnh báo người khác viết cho công thức của quản trị viên');

-- Có hai quản trị viên: không ai tự đăng
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set role = 'admin' where id = :'b1';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq(public.is_sole_admin(), false, 'có hai quản trị viên');
select public.set_recipe_status('rcp_sa_admin', 'pending_review');
select tests.throws($$select public.review_warning(id, 'approved') from public.safety_warnings where target_id = 'rcp_sa_admin'$$, 'không được tự duyệt', 'hai quản trị viên: không tự duyệt cảnh báo của công thức mình');
select tests.throws($$select public.set_recipe_status('rcp_sa_admin', 'published')$$, 'tự xuất bản', 'hai quản trị viên: không tự đăng');

-- Còn một quản trị viên: tự đăng được, các kiểm tra an toàn vẫn giữ
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set role = 'moderator' where id = :'b1';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq(public.is_sole_admin(), true, 'còn một quản trị viên');
select tests.throws($$select public.set_recipe_status('rcp_sa_admin', 'published')$$, 'cảnh báo nguy hiểm', 'còn cảnh báo chưa duyệt thì vẫn chặn');
select tests.throws($$select public.review_warning(id, 'rejected') from public.safety_warnings where target_id = 'rcp_sa_admin'$$, 'không được tự duyệt', 'không gạt được cảnh báo của công thức mình');
select tests.throws($$select public.review_warning(id, 'needs_changes') from public.safety_warnings where target_id = 'rcp_sa_admin'$$, 'không được tự duyệt', 'không trả về được cảnh báo của công thức mình');
select tests.eq((select ok from public.moderate_recipes(array['rcp_sa_admin'], 'published', null, true)), false, 'duyệt kèm chỉ gồm cảnh báo bảo quản tự sinh');
select public.review_warning(id, 'approved') from public.safety_warnings where target_id = 'rcp_sa_admin' and category = 'allergy';
select tests.eq((select ok from public.moderate_recipes(array['rcp_sa_admin'], 'published', null, true)), true, 'quản trị viên duy nhất tự đăng được');
select tests.eq((select count(*)::int from public.safety_warnings where target_id = 'rcp_sa_admin' and status = 'approved' and reviewed_by = :'a1'), 2, 'ghi người duyệt cảnh báo');
select tests.eq((select actor_id::text from public.moderation_events where entity_id = 'rcp_sa_admin' and to_status = 'published'), :'a1', 'ghi lịch sử người đăng');

-- Cảnh báo tự viết cho nguyên liệu hay công thức người khác: vẫn cần người khác duyệt
insert into public.safety_warnings (scope, target_id, severity, category, text_vi) values
  ('ingredient', 'ing_shea', 'warning', 'allergy', 'Cảnh báo nguyên liệu do quản trị viên viết'),
  ('recipe', 'rcp_sa_member', 'warning', 'allergy', 'Cảnh báo công thức người khác do quản trị viên viết');
select tests.throws($$select public.review_warning(id, 'approved') from public.safety_warnings where created_by = auth.uid() and target_id = 'ing_shea'$$, 'không được tự duyệt', 'cảnh báo nguyên liệu tự viết');
select tests.throws($$select public.review_warning(id, 'approved') from public.safety_warnings where created_by = auth.uid() and target_id = 'rcp_sa_member'$$, 'không được tự duyệt', 'cảnh báo tự viết cho công thức người khác');

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select public.is_sole_admin()$$, 'permission denied', 'khách không gọi được');
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles p set role = o.role from _roles o where o.id = p.id and o.role is distinct from p.role;
drop table _roles;
