-- Kiểm thử phát hiện công thức trùng và giới hạn lượt gửi duyệt mỗi ngày.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
\set c1 '00000000-0000-0000-0000-0000000000c1'
\set c2 '00000000-0000-0000-0000-0000000000c2'

reset role;
select set_config('request.jwt.claims', '', false);
create temp table _d as select id, status, premium_until from (select r.id, r.status, null::timestamptz as premium_until from public.recipes r where r.id = 'rcp_lip_balm') x;
create temp table _ev as select e.id, e.created_at from public.moderation_events e where e.actor_id in (:'c1', :'c2');
update public.moderation_events set created_at = created_at - interval '3 days' where id in (select id from _ev);
update public.profiles set premium_until = null where id in (:'c1', :'c2');
update public.recipes set status = 'published' where id = 'rcp_lip_balm';
-- Ba bản nháp của c1: chép nguyên; đổi tên nhưng cùng thành phần; khác tên và khác thành phần
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status)
select v.id, v.slug, v.title, r.category, r.product_type, :'c1'::uuid, 'draft'
from public.recipes r, (values
  ('rcp_dup_name', 'dup-name', (select upper(title_vi) || '  !' from public.recipes where id = 'rcp_lip_balm')),
  ('rcp_dup_formula', 'dup-formula', 'Tên hoàn toàn khác'), ('rcp_dup_ok1', 'dup-ok1', 'Bản riêng số một'),
  ('rcp_dup_ok2', 'dup-ok2', 'Bản riêng số hai'), ('rcp_dup_ok3', 'dup-ok3', 'Bản riêng số ba'), ('rcp_dup_ok4', 'dup-ok4', 'Bản riêng số bốn')) v(id, slug, title)
where r.id = 'rcp_lip_balm';
insert into public.recipe_phases (recipe_id, code, name_vi, position)
select v.id, p.code, p.name_vi, p.position from public.recipe_phases p, (select id from public.recipes where id like 'rcp_dup_%') v where p.recipe_id = 'rcp_lip_balm';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
select v.id, i.phase_code, i.position, i.ingredient_id, i.percentage from public.recipe_items i, (values ('rcp_dup_name'), ('rcp_dup_formula')) v(id) where i.recipe_id = 'rcp_lip_balm';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
select v.id, (select min(code) from public.recipe_phases where recipe_id = 'rcp_lip_balm'), v.n, v.ing, v.pct from (values
  ('rcp_dup_ok1', 1, 'ing_beeswax', 100), ('rcp_dup_ok2', 1, 'ing_shea', 100),
  ('rcp_dup_ok3', 1, 'ing_shea', 40), ('rcp_dup_ok3', 2, 'ing_beeswax', 60), ('rcp_dup_ok4', 1, 'ing_shea', 10), ('rcp_dup_ok4', 2, 'ing_beeswax', 90)) v(id, n, ing, pct);
delete from public.recipe_phases p where p.recipe_id like 'rcp_dup_%' and not exists (select 1 from public.recipe_items i where i.recipe_id = p.recipe_id and i.phase_code = p.code);
insert into public.recipe_steps (recipe_id, step_no, text_vi) select id, 1, 'Đun chảy và rót khuôn' from public.recipes where id like 'rcp_dup_%';

set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c1'), false);
select tests.eq((select same_name from public.recipe_duplicates('rcp_dup_name') where id = 'rcp_lip_balm'), true, 'cùng tên dù khác hoa thường và dấu câu');
select tests.eq((select match_pct from public.recipe_duplicates('rcp_dup_formula') where id = 'rcp_lip_balm'), 100, 'cùng thành phần: giống 100%');
select tests.eq((select same_name from public.recipe_duplicates('rcp_dup_formula') where id = 'rcp_lip_balm'), false, 'khác tên');
select tests.eq((select count(*)::int from public.recipe_duplicates('rcp_dup_ok1')), 0, 'công thức riêng: không báo trùng');
select tests.throws($$select public.set_recipe_status('rcp_dup_name', 'pending_review')$$, 'Đã có công thức tên', 'chặn gửi duyệt khi trùng tên');
select tests.throws($$select public.set_recipe_status('rcp_dup_formula', 'pending_review')$$, 'Thành phần trùng', 'chặn gửi duyệt khi trùng thành phần');
select tests.eq((select max_per_day from public.my_review_quota()), 1, 'tài khoản thường: 1 lần');
select tests.eq((select used from public.my_review_quota()), 0, 'lần gửi bị chặn không tính lượt');
select tests.eq((public.set_recipe_status('rcp_dup_ok1', 'pending_review')).status, 'pending_review', 'gửi lần đầu được');
select public.set_recipe_status('rcp_dup_ok1', 'pending_review');
select tests.eq((select used from public.my_review_quota()), 1, 'bấm gửi hai lần chỉ tính một lượt');
select tests.throws($$select public.set_recipe_status('rcp_dup_ok2', 'pending_review')$$, 'đã gửi duyệt 1/1 lần', 'tài khoản thường hết lượt');
select public.set_recipe_status('rcp_dup_ok1', 'draft');
select tests.throws($$select public.set_recipe_status('rcp_dup_ok1', 'pending_review')$$, 'đã gửi duyệt 1/1 lần', 'rút về rồi gửi lại cũng tính lượt');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '1 day' where id = :'c1';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c1'), false);
select tests.eq((select max_per_day from public.my_review_quota()), 3, 'Pro: 3 lần');
select public.set_recipe_status('rcp_dup_ok2', 'pending_review');
select public.set_recipe_status('rcp_dup_ok3', 'pending_review');
select tests.throws($$select public.set_recipe_status('rcp_dup_ok4', 'pending_review')$$, 'đã gửi duyệt 3/3 lần', 'Pro hết lượt sau 3 lần');
reset role;
select set_config('request.jwt.claims', '', false);
update public.moderation_events set created_at = created_at - interval '1 day' where actor_id = :'c1' and entity_id like 'rcp_dup_%';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c1'), false);
select tests.eq((select used from public.my_review_quota()), 0, 'sang ngày mới: đủ lượt');

-- Người khác: không dò được công thức không phải của mình, không thấy bảng của điều hành viên
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.eq((select count(*)::int from public.recipe_duplicates('rcp_dup_name')), 0, 'không xem trùng của công thức người khác');
select tests.eq((select count(*)::int from public.recipe_duplicates_all()), 0, 'thành viên không gọi được bảng kiểm duyệt');
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipes set status = 'pending_review' where id = 'rcp_dup_name';
create temp table _role as select role from public.profiles where id = :'c2';
update public.profiles set role = 'moderator' where id = :'c2';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.eq((select max_per_day from public.my_review_quota()) is null, true, 'điều hành viên không giới hạn');
select tests.eq(exists (select 1 from public.recipe_duplicates_all() where recipe_id = 'rcp_dup_name' and id = 'rcp_lip_balm' and same_name and match_pct = 100), true, 'điều hành viên thấy bản chờ duyệt bị trùng');
select tests.eq(exists (select 1 from public.recipe_duplicates_all() where recipe_id = 'rcp_lip_balm' and id = 'rcp_dup_name'), true, 'thấy cả từ phía công thức đã xuất bản');
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipes set is_new_version = true, forked_from = 'rcp_lip_balm' where id = 'rcp_dup_name';
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c2'), false);
select tests.eq((select count(*)::int from public.recipe_duplicates('rcp_dup_name') where id = 'rcp_lip_balm'), 0, 'phiên bản mới không bị coi là trùng với bản cũ');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.recipe_duplicates('rcp_lip_balm')$$, 'permission denied', 'khách không gọi được');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set role = (select role from _role), premium_until = null where id = :'c2';
update public.profiles set premium_until = null where id = :'c1';
delete from public.safety_warnings where target_id like 'rcp_dup_%';
delete from public.moderation_events where entity_id like 'rcp_dup_%';
delete from public.recipes where id like 'rcp_dup_%';
update public.recipes set status = (select status from _d) where id = 'rcp_lip_balm';
update public.moderation_events e set created_at = v.created_at from _ev v where e.id = v.id;
drop table _d, _ev, _role;
\o
