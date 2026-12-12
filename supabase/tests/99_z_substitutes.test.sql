-- Kiểm thử gợi ý nguyên liệu thay thế: chờ duyệt, trùng cặp, duyệt / ẩn, thông báo.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.ingredient_substitutes;
delete from public.notifications;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.ingredient_substitutes (ingredient_id, substitute_id, note)
  values ('ing_almond', 'ing_aloe', 'Thay 1:1, kết cấu nhẹ hơn một chút');
select tests.eq((select status from public.ingredient_substitutes), 'pending', 'gợi ý mới chờ duyệt');
select tests.throws($$insert into public.ingredient_substitutes (ingredient_id, substitute_id, note) values ('ing_aloe', 'ing_almond', 'Chiều ngược lại vẫn là cùng cặp')$$, 'đã có người gợi ý', 'không gợi ý trùng cặp theo chiều ngược');
select tests.throws($$insert into public.ingredient_substitutes (ingredient_id, substitute_id, note) values ('ing_aloe', 'ing_aloe', 'Chính nó thay chính nó')$$, 'nguyên liệu khác', 'không gợi ý chính nó');
select tests.throws($$insert into public.ingredient_substitutes (ingredient_id, substitute_id, note) values ('ing_aloe', 'ing_adenosine', 'ngắn')$$, 'check', 'ghi chú tối thiểu 10 ký tự');
select tests.throws($$insert into public.ingredient_substitutes (ingredient_id, substitute_id, note, status) values ('ing_aloe', 'ing_adenosine', 'Tự duyệt gợi ý của mình', 'visible')$$, 'permission denied', 'không tự duyệt gợi ý');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.ingredient_substitutes)::int, 0, 'người khác không thấy gợi ý chờ duyệt');
select tests.throws($$select public.moderate_substitute((select id from public.ingredient_substitutes limit 1), 'visible')$$, 'Chỉ điều hành viên', 'thành viên không duyệt gợi ý');
reset role;
select (select id from public.ingredient_substitutes)::text as sid \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws(format($$select public.moderate_substitute(%s, 'hidden')$$, :sid), 'lý do', 'ẩn cần ghi lý do');
select public.moderate_substitute(:sid, 'visible');
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.ingredient_substitutes)::int, 1, 'khách thấy gợi ý đã duyệt');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(exists (select 1 from public.notifications where link = '/ingredients/ing_almond#thay-the' and title like '%đã được hiện'), 'người gợi ý nhận thông báo');
select tests.eq((select count(*) from public.ingredient_substitutes where id = :sid and status = 'visible')::int, 1, 'gợi ý đã hiện');
delete from public.ingredient_substitutes where id = :sid;
select tests.eq((select count(*) from public.ingredient_substitutes)::int, 1, 'không tự xoá gợi ý đã duyệt');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.ingredient_substitutes;
delete from public.notifications;
