-- Kiểm thử nguồn nguyên liệu riêng.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.my_ingredient_sources;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.my_ingredient_sources (name, ingredient_id, kind, method, links, cost_vnd, yield_g)
  values ('Dầu ngâm hoa cúc', 'ing_helianthus_annuus_seed_oil', 'infused_oil', 'Ngâm 4 tuần', '{https://example.org/a}', 120000, 450);
insert into public.my_ingredient_sources (name) values ('Trà xanh Thái Nguyên');
select tests.eq((select count(*) from public.my_ingredient_sources where user_id = '00000000-0000-0000-0000-0000000000c1')::int, 2, 'ghi được nguồn của mình');
select tests.eq((select stage from public.my_ingredient_sources where name = 'Trà xanh Thái Nguyên'), 'researching', 'mặc định đang tìm hiểu');
select tests.throws($$insert into public.my_ingredient_sources (name, links) values ('x', '{javascript:alert(1)}')$$, 'http', 'chặn liên kết không phải http');
select tests.throws($$insert into public.my_ingredient_sources (name) values ('   ')$$, 'check', 'tên không được trống');
select tests.throws($$insert into public.my_ingredient_sources (name, ingredient_id) values ('x', 'Bad Id')$$, 'check', 'id nguyên liệu đúng mẫu');
select tests.throws($$insert into public.my_ingredient_sources (user_id, name) values ('00000000-0000-0000-0000-0000000000c2', 'x')$$, 'permission', 'không ghi hộ người khác');
update public.my_ingredient_sources set stage = 'testing' where name = 'Trà xanh Thái Nguyên';
select tests.eq((select stage from public.my_ingredient_sources where name = 'Trà xanh Thái Nguyên'), 'testing', 'sửa được nguồn của mình');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_ingredient_sources)::int, 0, 'người khác không thấy');
update public.my_ingredient_sources set name = 'hack';
delete from public.my_ingredient_sources;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.my_ingredient_sources where name <> 'hack')::int, 2, 'người khác không sửa, không xoá được');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select * from public.my_ingredient_sources$$, 'permission', 'khách không đọc được');

reset role;
delete from public.my_ingredient_sources;
\o
