-- Kiểm thử nhật ký mẻ, tổng hợp độ ổn định và giới hạn tần suất.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
create temp table _st4 as select id, status from public.recipes where id = 'rcp_sugar_scrub';
grant select on _st4 to authenticated;
update public.recipes set status = 'published' where id = 'rcp_sugar_scrub';
delete from public.recipe_makes where recipe_id = 'rcp_sugar_scrub';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.recipe_makes (recipe_id, batch_g, ph_measured) values ('rcp_sugar_scrub', 100, 5.5);
select (select id from public.recipe_makes where recipe_id = 'rcp_sugar_scrub')::text as mid \gset
select tests.throws($$insert into public.recipe_makes (recipe_id, ph_measured) values ('rcp_sugar_scrub', 15)$$, 'check', 'pH từ 0 đến 14');
insert into public.make_checks (make_id, week, ph, note) values (:mid, 1, 5.4, 'Ổn định, không đổi mùi');
insert into public.make_checks (make_id, week, separated, smell_changed) values (:mid, 4, true, true);
select tests.throws(format($$insert into public.make_checks (make_id, week) values (%s, 4)$$, :mid), 'duplicate key', 'mỗi tuần một lần ghi cho mỗi mẻ');
select tests.throws(format($$insert into public.make_checks (make_id, week, checked_on) values (%s, 12, current_date + 3)$$, :mid), 'tương lai', 'không ghi ngày ở tương lai');
select tests.eq((select tracked_makes from public.recipe_stability where recipe_id = 'rcp_sugar_scrub'), 1, 'một mẻ được theo dõi');
select tests.eq((select tracked_4w from public.recipe_stability where recipe_id = 'rcp_sugar_scrub'), 1, 'theo dõi từ 4 tuần');
select tests.eq((select separated from public.recipe_stability where recipe_id = 'rcp_sugar_scrub'), 1, 'tính lần kiểm tra mới nhất: tách lớp');
select tests.eq((select mold from public.recipe_stability where recipe_id = 'rcp_sugar_scrub'), 0, 'không có mốc');

-- Người khác: đọc được, không ghi vào mẻ của người khác
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.make_checks where make_id = :mid)::int, 2, 'người khác đọc được nhật ký mẻ');
select tests.throws(format($$insert into public.make_checks (make_id, week) values (%s, 12)$$, :mid), 'row-level security', 'không ghi nhật ký vào mẻ của người khác');
update public.make_checks set mold = true where make_id = :mid;
reset role;
select tests.eq((select count(*) from public.make_checks where make_id = :mid and mold)::int, 0, 'không sửa nhật ký của người khác');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select tracked_makes from public.recipe_stability where recipe_id = 'rcp_sugar_scrub'), 1, 'khách xem được tổng hợp độ ổn định');
select tests.throws(format($$insert into public.make_checks (make_id, week) values (%s, 12)$$, :mid), 'permission denied', 'khách không ghi được');

-- Giới hạn tần suất bình luận: 30 mỗi giờ
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.comments (recipe_id, body) select 'rcp_sugar_scrub', 'bình luận ' || g from generate_series(1, 30) g;
select tests.throws($$insert into public.comments (recipe_id, body) values ('rcp_sugar_scrub', 'thêm')$$, 'quá nhanh', 'tối đa 30 bình luận mỗi giờ');
-- Giới hạn mẻ: 20 mỗi ngày
insert into public.recipe_makes (recipe_id) select 'rcp_sugar_scrub' from generate_series(1, 20);
select tests.throws($$insert into public.recipe_makes (recipe_id) values ('rcp_sugar_scrub')$$, '20 mẻ', 'tối đa 20 mẻ mỗi ngày');
-- Điều hành viên không bị giới hạn
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
insert into public.comments (recipe_id, body) select 'rcp_sugar_scrub', 'mod ' || g from generate_series(1, 31) g;
select tests.eq((select count(*) from public.comments where body like 'mod %')::int, 31, 'điều hành viên không bị giới hạn');

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.notifications;
delete from public.comments where recipe_id = 'rcp_sugar_scrub';
delete from public.recipe_makes where recipe_id = 'rcp_sugar_scrub';
update public.recipes r set status = s.status from _st4 s where s.id = r.id;
