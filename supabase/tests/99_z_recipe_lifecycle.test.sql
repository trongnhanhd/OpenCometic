-- Kiểm thử vòng đời công thức: mốc xuất bản / lưu trữ và ghi chú thay đổi.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
-- Chuỗi phiên bản do 20_review_fixes tạo: v1 đã lưu trữ, v2 đang xuất bản
select id as v1 from public.recipes where title_vi = 'Xịt khoáng thử' and status = 'archived' and is_new_version = false limit 1 \gset
select superseded_by as v2 from public.recipes where id = :'v1' \gset
select tests.ok((select published_at is not null and archived_at is not null from public.recipes where id = :'v1'), 'bản cũ có mốc xuất bản và lưu trữ');
select tests.ok((select published_at is not null and archived_at is null from public.recipes where id = :'v2'), 'bản mới có mốc xuất bản, chưa lưu trữ');
select tests.ok((select published_at >= (select published_at from public.recipes where id = :'v1') from public.recipes where id = :'v2'), 'bản mới xuất bản sau bản cũ');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.fork_recipe(:'v2') ->> 'id' as v3 \gset
select tests.ok((select published_at is null and archived_at is null from public.recipes where id = :'v3'), 'bản nháp chưa có mốc');
select public.set_recipe_change_note(:'v3', '  Giảm glycerin cho bớt dính  ');
select tests.eq((select change_note from public.recipes where id = :'v3'), 'Giảm glycerin cho bớt dính', 'tác giả ghi chú thay đổi cho bản nháp');
select tests.throws(format($$select public.set_recipe_change_note(%L, 'x')$$, :'v2'), 'chưa xuất bản', 'không sửa ghi chú của bản đã xuất bản');
select tests.throws(format($$update public.recipes set published_at = now() - interval '1 year' where id = %L$$, :'v3'), 'permission', 'không tự sửa mốc');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$select public.set_recipe_change_note(%L, 'x')$$, :'v3'), 'tác giả', 'người khác không sửa ghi chú');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.set_recipe_change_note(:'v2', 'Ghi chú do điều hành viên bổ sung');
select tests.eq((select change_note from public.recipes where id = :'v2'), 'Ghi chú do điều hành viên bổ sung', 'điều hành viên sửa được ghi chú');
select public.set_recipe_change_note(:'v3', '');
reset role;
select tests.eq((select change_note from public.recipes where id = :'v3'), null, 'ghi chú rỗng thành null');
select tests.ok((select published_at is not null from public.recipes where id = :'v2'), 'sửa ghi chú không xoá mốc xuất bản');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws(format($$select public.set_recipe_change_note(%L, 'x')$$, :'v2'), 'permission', 'khách không gọi được');
select tests.eq((select change_note from public.recipes where id = :'v2'), 'Ghi chú do điều hành viên bổ sung', 'khách đọc được ghi chú');

reset role;
delete from public.recipes where id = :'v3';
\o
