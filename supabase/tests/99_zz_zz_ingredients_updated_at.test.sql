-- Ngày sửa của nguyên liệu: chỉ đổi khi nội dung hiện trên trang đổi.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
begin;
select id as ing from public.ingredients where status = 'approved' order by id limit 1 \gset
update public.ingredients set updated_at = '2020-01-01' where id = :'ing';
update public.ingredients set notes = notes, functions = functions, status = status where id = :'ing';
select tests.eq((select updated_at from public.ingredients where id = :'ing'), '2020-01-01'::timestamptz, 'ghi lại nội dung y hệt không đổi ngày');
update public.ingredients set ref_cost_vnd_per_g = 123 where id = :'ing';
select tests.eq((select updated_at from public.ingredients where id = :'ing'), '2020-01-01'::timestamptz, 'đổi giá tham khảo không đổi ngày');
update public.ingredients set notes = 'Ghi chú mới', updated_at = '2030-01-01' where id = :'ing';
select tests.eq((select updated_at from public.ingredients where id = :'ing'), now(), 'đổi ghi chú thì ghi ngày hôm nay, không nhận ngày tự đặt');
insert into public.ingredients (id, name_vi, inci_name, functions, phase_hint, status) values ('ing_thu_ngay', 'Thử ngày', 'Test Date', '{active}', 'water', 'approved');
select tests.eq((select updated_at from public.ingredients where id = 'ing_thu_ngay'), now(), 'nguyên liệu mới có ngày');
rollback;
