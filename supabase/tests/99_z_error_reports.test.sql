-- Kiểm thử theo dõi lỗi.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.error_reports;

set role anon;
select public.report_error('client', 'TypeError: x is undefined', '/recipes/abc?ref=1', null, 'Mozilla');
select public.report_error('client', 'TypeError: x is undefined', '/recipes/abc?ref=2', null, 'Mozilla');
select public.report_error('client', 'Lỗi khác', '/community/123', null, null);
select public.report_error('client', 'Lỗi khác', '/community/456', null, null);
select tests.throws($$select count(*) from public.error_reports$$, 'permission', 'khách không đọc được lỗi');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.report_error('server', repeat('a', 900), '/x', 'digest1', null);
select tests.eq((select count(*) from public.error_reports)::int, 0, 'thành viên không đọc được lỗi');
select tests.throws($$select public.resolve_error(1, true)$$, 'ban quản trị', 'thành viên không xử lý được lỗi');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.error_reports)::int, 3, 'gộp lỗi trùng (bỏ query string, chuẩn hoá mã số)');
select tests.eq((select count from public.error_reports where message = 'TypeError: x is undefined'), 2, 'đếm số lần lặp lại');
select tests.eq((select path from public.error_reports where message = 'Lỗi khác'), '/community/:id', 'thay mã số trong đường dẫn');
select tests.eq((select char_length(message) from public.error_reports where kind = 'server'), 500, 'cắt thông điệp dài');
select tests.eq((select last_user_id::text from public.error_reports where kind = 'server'), '00000000-0000-0000-0000-0000000000c1', 'ghi người gặp lỗi');
select public.resolve_error((select id from public.error_reports where message = 'Lỗi khác'), true);
select tests.eq((select status from public.error_reports where message = 'Lỗi khác'), 'resolved', 'điều hành viên đánh dấu đã xử lý');
select public.report_error('client', 'Lỗi khác', '/community/789', null, null);
select tests.eq((select status from public.error_reports where message = 'Lỗi khác'), 'open', 'lỗi xuất hiện lại thì mở lại');
select tests.throws($$delete from public.error_reports$$, 'permission', 'không xoá trực tiếp');

-- Giới hạn 300 dấu vân tay mới mỗi ngày
reset role;
select public.report_error('client', 'spam ' || g, '/', null, null) from generate_series(1, 320) g;
select tests.eq((select count(*) from public.error_reports)::int, 300, 'tối đa 300 lỗi mới mỗi ngày');

delete from public.error_reports;
