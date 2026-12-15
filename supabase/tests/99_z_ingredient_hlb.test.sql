-- Kiểm thử dữ liệu HLB: ai cũng đọc được, chỉ quản trị viên sửa, id khớp nguyên liệu đã seed, ràng buộc theo nhóm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ingredient_hlb h where not exists (select 1 from public.ingredients i where i.id = h.ingredient_id))::int, 0, 'mọi id HLB đều là nguyên liệu có thật');
select tests.eq((select count(*) from public.ingredient_hlb where kind = 'oil' and required_hlb is null)::int, 0, 'mọi chất béo đều có HLB cần');
select tests.eq((select count(*) from public.ingredient_hlb where source_url is null)::int, 0, 'mọi dòng đều có nguồn');
select tests.throws($$insert into public.ingredient_hlb (ingredient_id, hlb, kind) values ('ing_x_test', 5, 'oil')$$, 'check', 'chất béo không mang HLB nhũ hoá');
select tests.throws($$insert into public.ingredient_hlb (ingredient_id, kind) values ('ing_x_test', 'nonionic')$$, 'check', 'chất nhũ hoá không ion phải có HLB');
select tests.throws($$insert into public.ingredient_hlb (ingredient_id, kind) values ('Bad', 'oil')$$, 'check', 'id phải theo mẫu ing_');

set role anon;
select tests.eq((select partition_k from public.ingredient_hlb where ingredient_id = 'ing_phenoxyethanol'), 14.5::numeric, 'khách đọc được hệ số phân bố');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$insert into public.ingredient_hlb (ingredient_id, required_hlb, kind) values ('ing_x_test', 8, 'oil')$$, 'row-level security', 'thành viên không thêm được');
update public.ingredient_hlb set required_hlb = 1 where ingredient_id = 'ing_shea';
reset role;
select tests.eq((select required_hlb from public.ingredient_hlb where ingredient_id = 'ing_shea'), 8::numeric, 'thành viên không sửa được');
select set_config('request.jwt.claims', '', false);
\o
