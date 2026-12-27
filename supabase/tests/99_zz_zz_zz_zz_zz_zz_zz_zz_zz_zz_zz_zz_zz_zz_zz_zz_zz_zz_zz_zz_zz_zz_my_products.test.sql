-- Kiểm thử Kho mỹ phẩm: quyền riêng tư, ngày nên dùng xong, bớt số lượng và nhắc hạn.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000e%s","role":"authenticated"}', p), true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000e' || n)::uuid, 'kho' || n || '@test', '{}' from unnest(array['8b02','8c02']) n;
insert into public.label_analyses (user_id, month, label_hash, label_text)
select ('00000000-0000-0000-0000-0000000e' || n)::uuid, '2027-01-01', 'kho', 'Aqua, Glycerin' from unnest(array['8b02','8c02']) n;
create temp table t on commit drop as
select (now() at time zone 'Asia/Ho_Chi_Minh')::date as d,
       (select id from public.label_analyses where label_hash = 'kho' and user_id = '00000000-0000-0000-0000-0000000e8b02') as mine,
       (select id from public.label_analyses where label_hash = 'kho' and user_id = '00000000-0000-0000-0000-0000000e8c02') as theirs;
grant select on t to authenticated;

set local role authenticated;
select pg_temp.la('8b02');
insert into public.my_products (name, kind, quantity, low_at, opened_on, pao_months, expires_on, analysis_id)
select '  Serum mở rồi ', 'serum', 3, 1, date '2027-01-31', 1, date '2028-06-30', mine from t;
select tests.eq((select name || ' ' || use_by from public.my_products), 'Serum mở rồi 2027-02-28', 'hạn mở nắp tới trước hạn in trên vỏ, tháng 2 lấy ngày cuối tháng');
insert into public.my_products (name, opened_on, pao_months, expires_on) values ('Kem gần hết hạn', '2027-01-01', 24, '2027-03-01'), ('Chưa ghi hạn', null, 12, null);
select tests.eq((select use_by from public.my_products where name like 'Kem%'), date '2027-03-01', 'hạn in trên vỏ tới trước');
select tests.eq((select use_by from public.my_products where name like 'Chưa%'), null::date, 'chưa mở nắp, không có hạn thì để trống');

select tests.throws($$insert into public.my_products (name) values ('   ')$$, 'my_products_name_check', 'phải có tên');
select tests.throws($$insert into public.my_products (name, quantity) values ('A', -1)$$, 'my_products_quantity_check', 'số lượng không âm');
select tests.throws($$insert into public.my_products (name, kind) values ('A', 'la')$$, 'my_products_kind_check', 'nhóm phải có trong danh sách');
select tests.throws($$insert into public.my_products (name, user_id) values ('A', '00000000-0000-0000-0000-0000000e8c02')$$, 'permission denied', 'không ghi hộ người khác');
select tests.throws($$insert into public.my_products (name, analysis_id) select 'A', theirs from t$$, 'Không tìm thấy nhãn', 'không gắn được nhãn của người khác');

-- Dùng hết một món: món kế tiếp chưa mở nắp
select tests.eq(public.use_product((select id from public.my_products where name like 'Serum%'), -1), 2, 'bớt một');
select tests.eq((select (opened_on is null) || ' ' || use_by from public.my_products where name like 'Serum%'), 'true 2028-06-30', 'bớt một thì bỏ ngày mở nắp');
select tests.eq(public.use_product((select id from public.my_products where name like 'Serum%'), 5), 7, 'nhập thêm');
select tests.eq(public.use_product((select id from public.my_products where name like 'Serum%'), -9999), 0, 'không xuống dưới 0');

select pg_temp.la('8c02');
select tests.eq((select count(*) from public.my_products), 0::bigint, 'không thấy kho của người khác');
insert into public.my_products (name) values ('Của tôi');
create temp table ids on commit drop as select id from public.my_products;
delete from public.my_products where name <> 'Của tôi';
select tests.throws($$select public.product_reminders(auth.uid())$$, 'permission denied', 'không gọi thẳng được hàm nhắc');
select pg_temp.la('8b02');
select tests.eq(public.use_product((select id from ids), -1), null::int, 'không bớt được món của người khác');
select tests.eq((select count(*) from public.my_products), 3::bigint, 'người khác không xoá được');

-- Nhắc hạn: mỗi tuần một lần, gộp nhiều món
delete from public.my_products;
insert into public.my_products (name, expires_on) select 'Kem ' || i, d + i from t, unnest(array[-70, -3, 5, 20, 29, 31]) i;
insert into public.my_products (name, quantity, expires_on) select 'Đã hết', 0, d + 2 from t;
select public.unread_notifications();
select tests.eq((select count(*) from public.notifications where kind = 'reminder' and link = '/my/kho-my-pham'), 0::bigint, 'món vừa nhập thì chưa nhắc');
reset role;
update public.my_products set created_at = now() - interval '1 day' where user_id = '00000000-0000-0000-0000-0000000e8b02';
set local role authenticated;
select public.unread_notifications();
select public.unread_notifications();
select tests.eq((select count(*) from public.notifications where kind = 'reminder' and link = '/my/kho-my-pham'), 1::bigint, 'mỗi tuần chỉ nhắc một lần');
select tests.eq((select title || ' | ' || body from public.notifications where kind = 'reminder' and link = '/my/kho-my-pham'),
  (select format('Có mỹ phẩm quá hạn | Kem -3 (hết hạn %s), Kem 5 (dùng trước %s), Kem 20 (dùng trước %s) và 1 món nữa.', to_char(d - 3, 'DD/MM'), to_char(d + 5, 'DD/MM'), to_char(d + 20, 'DD/MM')) from t),
  'bỏ qua món quá hạn đã lâu, còn hơn 30 ngày hoặc đã dùng hết');

-- Thư nhắc: chỉ gửi khi tự bật
reset role;
select tests.eq((select count(*) from jsonb_array_elements(public.claim_reminder_emails(90)) m where m ->> 'email' = 'kho8b02@test'), 0::bigint, 'chưa bật thì không có thư');
set local role authenticated;
select pg_temp.la('8b02');
insert into public.product_mail_optins default values;
reset role;
create temp table mail on commit drop as select m from jsonb_array_elements(public.claim_reminder_emails(90)) m where m ->> 'email' = 'kho8b02@test';
select tests.eq((select m -> 'items' -> 0 ->> 'title' from mail), 'Có mỹ phẩm quá hạn', 'bật rồi thì có thư');
select public.finish_reminder_emails(array[(select (m ->> 'mail')::uuid from mail)], '{}');
select tests.eq((select count(*) from jsonb_array_elements(public.claim_reminder_emails(90)) m where m ->> 'email' = 'kho8b02@test'), 0::bigint, 'cùng một tuần không gửi lại');
select tests.eq((select count(*) from public.product_reminders('00000000-0000-0000-0000-0000000e8c02')), 0::bigint, 'kho không có hạn thì không nhắc');

-- Xoá nhãn thì món vẫn còn, xoá tài khoản thì mất hết
set local role authenticated;
select pg_temp.la('8b02');
insert into public.my_products (name, analysis_id) select 'Có nhãn', mine from t;
delete from public.label_analyses where id = (select mine from t);
select tests.eq((select analysis_id is null from public.my_products where name = 'Có nhãn'), true, 'xoá nhãn thì món trong kho vẫn còn');
insert into public.my_products (name) select 'Thêm ' || i from generate_series(1, 492) i;
select tests.throws($$insert into public.my_products (name) values ('Quá số')$$, 'Kho đã đủ 500 món', 'tối đa 500 món mỗi người');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws($$select * from public.my_products$$, 'permission denied', 'khách không đọc được');
select tests.throws($$select public.use_product(1, 1)$$, 'permission denied', 'khách không sửa được');
reset role;
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = '00000000-0000-0000-0000-0000000e8b02';
select tests.eq((select count(*) from public.my_products where user_id = '00000000-0000-0000-0000-0000000e8b02'), 0::bigint, 'xoá tài khoản là xoá kho');
rollback;
\o
\echo 'ok my_products'
