-- Kiểm thử thử ổn định nhanh: chỉ chủ mẻ đọc và ghi bộ mẫu, lọ, lần kiểm tra.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipe_makes where note = 'stab-test';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_makes (recipe_id, batch_g, note) select id, 100, 'stab-test' from public.recipes where status = 'published' order by id limit 1;
insert into public.stability_plans (make_id) select id from public.recipe_makes where note = 'stab-test';
insert into public.stability_samples (plan_id, code, initial_weight_g) select p.id, c, 30 from public.stability_plans p, unnest(array['R', 'H', 'F']) c;
insert into public.stability_checks (sample_id, day, separated, ph) select id, 3, code = 'H', 5.5 from public.stability_samples;
select tests.eq((select count(*) from public.stability_checks)::int, 3, 'chủ mẻ ghi được 3 lọ');
select tests.throws($$insert into public.stability_samples (plan_id, code) select id, 'X' from public.stability_plans$$, 'check', 'mã lọ phải là R, C, H, F, L');
select tests.throws($$insert into public.stability_checks (sample_id, day) select id, 3 from public.stability_samples where code = 'R'$$, 'duplicate', 'mỗi lọ một lần ghi mỗi mốc ngày');
select tests.throws($$insert into public.stability_checks (sample_id, day, checked_on) select id, 7, current_date + 1 from public.stability_samples where code = 'R'$$, 'tương lai', 'không ghi ngày ở tương lai');
update public.stability_checks set mold = true where day = 3 and separated;
select tests.eq((select count(*) from public.stability_checks where mold)::int, 1, 'sửa được lần kiểm tra của mình');

-- Người khác: không thấy, không ghi vào mẻ của c1, không tạo bộ mẫu cho mẻ của c1
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.stability_plans)::int, 0, 'người khác không thấy bộ mẫu');
select tests.eq((select count(*) from public.stability_checks)::int, 0, 'người khác không thấy lần kiểm tra');
-- Lấy mã bằng quyền quản trị: người khác có thể không thấy mẻ, khi đó câu select rỗng và không thử được quyền ghi
reset role;
select id as mid from public.recipe_makes where note = 'stab-test' \gset
set role authenticated;
select tests.throws('insert into public.stability_plans (make_id) values (' || quote_literal(:'mid') || ')', 'row-level security', 'không tạo bộ mẫu cho mẻ người khác');
reset role;
select min(id) as sid from public.stability_samples \gset
set role authenticated;
select tests.throws('insert into public.stability_checks (sample_id, day) values (' || :sid || ', 7)', 'row-level security', 'không ghi vào lọ của người khác');
delete from public.stability_checks;

-- Khách
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.stability_plans$$, 'permission', 'khách không đọc được');

-- Xoá mẻ thì xoá cả bộ mẫu
reset role;
select tests.eq((select count(*) from public.stability_checks)::int, 3, 'người khác xoá không ảnh hưởng');
delete from public.recipe_makes where note = 'stab-test';
select tests.eq((select count(*) from public.stability_samples)::int, 0, 'xoá mẻ thì xoá cả lọ');
\o
