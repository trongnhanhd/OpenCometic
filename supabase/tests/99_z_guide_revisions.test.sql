-- Kiểm thử lịch sử sửa hướng dẫn nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.guide_revisions;
create temp table _g15 as select * from public.ingredient_guides where ingredient_id = 'ing_phenoxyethanol';
grant select on _g15 to authenticated;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
update public.ingredient_guides set notes_vi = 'Ghi chú mới' where ingredient_id = 'ing_phenoxyethanol';
select tests.eq((select count(*) from public.guide_revisions where op = 'update')::int, 1, 'sửa hướng dẫn được ghi lịch sử');
select tests.eq((select new_row ->> 'notes_vi' from public.guide_revisions where op = 'update'), 'Ghi chú mới', 'lưu giá trị mới');
select tests.eq((select actor_id::text from public.guide_revisions where op = 'update'), '00000000-0000-0000-0000-0000000000a1', 'lưu người sửa');
update public.ingredient_guides set notes_vi = 'Ghi chú mới' where ingredient_id = 'ing_phenoxyethanol';
select tests.eq((select count(*) from public.guide_revisions)::int, 1, 'không ghi khi không đổi gì');
insert into public.ingredient_effect_ranges (id, ingredient_id, effect_vi, min_pct, max_pct) values ('er_test_15', 'ing_phenoxyethanol', 'Bảo quản', 0.5, 1);
delete from public.ingredient_effect_ranges where id = 'er_test_15';
select tests.eq((select count(*) from public.guide_revisions where table_name = 'ingredient_effect_ranges')::int, 2, 'thêm và xoá khoảng tác dụng được ghi');
select tests.eq((select old_row ->> 'effect_vi' from public.guide_revisions where op = 'delete'), 'Bảo quản', 'xoá lưu giá trị cũ');
select tests.throws($$delete from public.guide_revisions$$, 'permission', 'không xoá được lịch sử');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.guide_revisions)::int, 3, 'điều hành viên đọc được lịch sử');
update public.ingredient_guides set notes_vi = 'Điều hành viên sửa' where ingredient_id = 'ing_phenoxyethanol';
select tests.eq((select notes_vi from public.ingredient_guides where ingredient_id = 'ing_phenoxyethanol'), 'Ghi chú mới', 'điều hành viên không sửa được hướng dẫn');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.guide_revisions)::int, 0, 'thành viên không đọc được lịch sử');

reset role;
update public.ingredient_guides g set notes_vi = s.notes_vi from _g15 s where s.ingredient_id = g.ingredient_id;
delete from public.guide_revisions;
