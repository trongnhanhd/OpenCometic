-- Kiểm thử bản dịch tiếng Anh.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
create temp table _r18 as select id, status, author_id, title_en from public.recipes where id = 'rcp_sugar_scrub';
grant select on _r18 to authenticated;
update public.recipes set status = 'published', author_id = '00000000-0000-0000-0000-0000000000c1' where id = 'rcp_sugar_scrub';
select (select id from public.safety_warnings where status = 'approved' limit 1) as wid \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$select public.save_recipe_translation('rcp_sugar_scrub', 'Sugar scrub', null, null)$$, 'không dịch được', 'người khác không dịch được');
select tests.throws($$update public.recipes set description_en = 'x' where id = 'rcp_sugar_scrub'$$, 'permission', 'không sửa trực tiếp cột tiếng Anh');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws($$select public.save_recipe_translation('rcp_sugar_scrub', 'ab', null, null)$$, '3 đến 200', 'tiêu đề quá ngắn');
select public.save_recipe_translation('rcp_sugar_scrub', ' Brown sugar scrub ', 'Gentle body scrub.', '[{"step_no": 1, "text_en": "Weigh the sugar."}, {"step_no": 99, "text_en": "x"}]');
select tests.eq((select title_en from public.recipes where id = 'rcp_sugar_scrub'), 'Brown sugar scrub', 'tác giả dịch được công thức đã xuất bản');
select tests.eq((select status from public.recipes where id = 'rcp_sugar_scrub'), 'published', 'dịch không đổi trạng thái');
select tests.eq((select text_en from public.recipe_steps where recipe_id = 'rcp_sugar_scrub' and step_no = 1), 'Weigh the sugar.', 'lưu bản dịch bước');
select tests.throws(format($$select public.translate_warning('%s', 'Patch test first.')$$, :'wid'), 'ban quản trị', 'thành viên không dịch cảnh báo');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.translate_warning(:'wid', 'Patch test first.');
select tests.eq((select text_en from public.safety_warnings where id = :'wid'), 'Patch test first.', 'điều hành viên dịch cảnh báo');
select tests.eq((select status from public.safety_warnings where id = :'wid'), 'approved', 'dịch cảnh báo không đưa về chờ duyệt');
select public.save_recipe_translation('rcp_sugar_scrub', '', '', '[{"step_no": 1, "text_en": ""}]');
select tests.ok((select title_en is null and description_en is null from public.recipes where id = 'rcp_sugar_scrub'), 'xoá bản dịch bằng chuỗi rỗng');

reset role;
update public.safety_warnings set text_en = null where id = :'wid';
update public.recipe_steps set text_en = null where recipe_id = 'rcp_sugar_scrub';
update public.recipes r set status = s.status, author_id = s.author_id, title_en = s.title_en, description_en = null from _r18 s where s.id = r.id;
