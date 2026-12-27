-- Kiểm thử số đếm hành vi: ai cũng ghi được nhưng chỉ qua note_ux, không lần ra người dùng, chỉ quản trị viên đọc.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
create function pg_temp.n(p_page text, p_metric text, p_detail text default '') returns bigint language sql as
  $$select coalesce(sum(n), 0) from public.ux_counts where page = p_page and metric = p_metric and detail = p_detail$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, 'ux' || n || '@test', '{}' from unnest(array['7a01','7b01','7c01']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f7a01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000f7b01';
delete from public.ux_counts;

-- Bảng không có cột nào gắn được với một người
select tests.eq((select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'ux_counts'),
  'day,page,device,metric,detail,n', 'chỉ có ngày, trang, loại máy, sự kiện, chi tiết và số đếm');

-- Khách ghi được, gộp dòng trùng, bỏ phần sai định dạng thay vì báo lỗi
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select public.note_ux('m', '[{"p":"/lab","m":"view","d":"","n":1},{"p":"/lab","m":"view","d":"","n":2},{"p":"/lab","m":"off","d":"Nút “Nạp khung”","n":1},
  {"p":"/Lab Bay","m":"view","d":"","n":1},{"p":"/lab","m":"la-gi-do","d":"","n":1},{"p":"/lab","m":"view","d":"x","n":0},{"m":"view"},7,null,{"p":"/lab","m":"dwell","d":"Đầu trang","n":9999}]');
select public.note_ux('m', '[{"p":"/lab","m":"view","n":1}]');
select public.note_ux('x', '[{"p":"/lab","m":"view","n":1}]');
select public.note_ux('d', '{"p":"/lab"}');
select public.note_ux('d', null);
select tests.throws($$select count(*) from public.ux_counts$$, 'permission denied', 'khách không đọc được bảng');
select tests.throws($$insert into public.ux_counts values (current_date, '/', 'm', 'view', '', 1)$$, 'permission denied', 'khách không ghi thẳng vào bảng');
select tests.throws($$select public.ux_stats(current_date, current_date)$$, 'permission denied', 'khách không xem được số liệu');
reset role;
select tests.eq(pg_temp.n('/lab', 'view'), 4::bigint, 'cộng dồn hai lượt gửi');
select tests.eq(pg_temp.n('/lab', 'off', 'Nút “Nạp khung”'), 1::bigint, 'giữ chi tiết');
select tests.eq(pg_temp.n('/lab', 'dwell', 'Đầu trang'), 1800::bigint, 'một lượt gửi không cộng quá 1800');
select tests.eq((select count(*) from public.ux_counts), 3::bigint, 'dòng sai định dạng bị bỏ');

-- Mỗi lượt gửi nhận tối đa 100 dòng; chi tiết dài bị cắt
set local role anon;
select public.note_ux('d', (select jsonb_agg(jsonb_build_object('p', '/nen', 'm', 'tap', 'd', 'Nút ' || i, 'n', 1)) from generate_series(1, 300) i));
select public.note_ux('d', jsonb_build_array(jsonb_build_object('p', '/top', 'm', 'err', 'd', repeat('a', 500), 'n', 1)));
reset role;
select tests.eq((select count(*) from public.ux_counts where page = '/nen'), 100::bigint, 'tối đa 100 dòng mỗi lượt gửi');
select tests.eq((select length(detail) from public.ux_counts where page = '/top'), 120, 'chi tiết dài bị cắt');

-- Quá 6000 dòng trong ngày thì chỉ cộng vào dòng đã có
insert into public.ux_counts select (now() at time zone 'Asia/Ho_Chi_Minh')::date, '/guide', 'd', 'tap', 'Nút ' || i, 1 from generate_series(1, 6000) i;
set local role anon;
select public.note_ux('m', '[{"p":"/lab","m":"view","n":1},{"p":"/blog","m":"view","n":1}]');
reset role;
select tests.eq(pg_temp.n('/lab', 'view'), 5::bigint, 'dòng đã có vẫn cộng');
select tests.eq(pg_temp.n('/blog', 'view'), 0::bigint, 'không nhận dòng mới khi đã đầy');

-- Lượt ghi đầu ngày dọn dữ liệu quá 180 ngày
delete from public.ux_counts;
insert into public.ux_counts select (now() at time zone 'Asia/Ho_Chi_Minh')::date - d, '/lab', 'd', 'view', '', 7 from unnest(array[181, 180, 1]) d;
set local role anon;
select public.note_ux('m', '[{"p":"/lab","m":"view","n":1},{"p":"/lab","m":"enter","d":"Google","n":1}]');
reset role;
select tests.eq((select count(*) from public.ux_counts where day < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 180), 0::bigint, 'xoá dữ liệu quá 180 ngày');
select tests.eq(pg_temp.n('/lab', 'view'), 15::bigint, 'dữ liệu còn hạn được giữ');

-- Chỉ quản trị viên xem số liệu
set local role authenticated;
select pg_temp.la('7c01');
select tests.throws($$select public.ux_stats(current_date, current_date)$$, 'Chỉ quản trị viên', 'thành viên không xem được');
select pg_temp.la('7b01');
select tests.throws($$select public.ux_stats(current_date, current_date)$$, 'Chỉ quản trị viên', 'điều hành viên không xem được');
select pg_temp.la('7a01');
create temp table kq as select public.ux_stats((now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, (now() at time zone 'Asia/Ho_Chi_Minh')::date) j;
select tests.eq((select sum((r ->> 4)::int) from kq, jsonb_array_elements(j -> 'rows') r where r ->> 2 = 'view'), 8::bigint, 'chỉ cộng trong khoảng ngày được hỏi');
select tests.eq((select jsonb_array_length(j -> 'days') from kq), 2, 'mỗi ngày mỗi loại máy một dòng');
select tests.eq((select (j ->> 'first_day')::date from kq), (now() at time zone 'Asia/Ho_Chi_Minh')::date - 180, 'ngày đầu tiên có số liệu');
rollback;
\o
\echo 'ok ux_counts'
