-- Kiểm thử mua chung nguyên liệu.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.group_buys;
delete from public.notifications where kind = 'group_buy';
insert into public.suppliers (name, url, status) values ('Shop mua chung', 'https://shop-mua-chung.vn', 'visible');
insert into public.suppliers (name, url, status) values ('Shop chờ duyệt', 'https://shop-cho-duyet.vn', 'pending');
select (select id from public.suppliers where name = 'Shop mua chung')::text as sid \gset
select (select id from public.suppliers where name = 'Shop chờ duyệt')::text as pid \gset

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$insert into public.group_buys (ingredient_id, supplier_id, pack_g, pack_price_vnd, province, deadline) values ('ing_glycerin', %s, 500, 100000, 'ha-noi', current_date + 7)$$, :pid), 'chưa được duyệt', 'cửa hàng phải đã duyệt');
select tests.throws($$insert into public.group_buys (ingredient_id, pack_g, pack_price_vnd, province, deadline) values ('ing_glycerin', 500, 100000, 'ha-noi', current_date - 1)$$, 'hạn chốt', 'hạn chốt không ở quá khứ');
select tests.throws($$insert into public.group_buys (ingredient_id, pack_g, pack_price_vnd, organizer_g, province, deadline) values ('ing_glycerin', 500, 100000, 500, 'ha-noi', current_date + 7)$$, 'check', 'người tổ chức không giữ cả gói');
insert into public.group_buys (ingredient_id, supplier_id, pack_g, pack_price_vnd, shipping_vnd, organizer_g, min_join_g, province, deadline, note)
  values ('ing_glycerin', :sid, 500, 120000, 30000, 100, 50, 'ha-noi', current_date + 7, '  Chai 500 g, chia ở Cầu Giấy ');
select (select id from public.group_buys)::text as gid \gset
select tests.eq((select status || '|' || note from public.group_buys), 'open|Chai 500 g, chia ở Cầu Giấy', 'mở đợt mua chung');
select tests.throws($$update public.group_buys set pack_price_vnd = 1000$$, 'permission', 'không đổi giá sau khi đăng');
select tests.throws($$update public.group_buys set status = 'full'$$, 'Không chuyển', 'người tổ chức không tự đặt đủ gói');
select tests.throws($$update public.group_buys set status = 'done'$$, 'Không chuyển', 'chưa đặt hàng thì chưa xong');
select tests.throws(format($$insert into public.group_buy_joins (group_buy_id, amount_g) values (%s, 50)$$, :gid), 'người tổ chức', 'người tổ chức không tự tham gia');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws(format($$insert into public.group_buy_joins (group_buy_id, amount_g) values (%s, 20)$$, :gid), 'tối thiểu 50', 'phần tối thiểu');
select tests.throws(format($$insert into public.group_buy_joins (group_buy_id, amount_g) values (%s, 450)$$, :gid), 'còn 400', 'không vượt phần còn lại');
insert into public.group_buy_joins (group_buy_id, amount_g, contact) values (:gid, 150, 'Zalo 09xx');
update public.group_buy_joins set paid = true;
select tests.eq((select paid from public.group_buy_joins), false, 'người tham gia không tự đánh dấu đã trả');
select tests.eq((select joined_g from public.group_buy_totals)::numeric, 250::numeric, 'tổng gồm phần người tổ chức');
update public.group_buys set status = 'cancelled';
select tests.eq((select status from public.group_buys), 'open', 'người tham gia không đổi trạng thái');

reset role;
select tests.eq((select count(*) from public.notifications where kind = 'group_buy' and user_id = '00000000-0000-0000-0000-0000000000c1')::int, 1, 'báo người tổ chức có người tham gia');
set role authenticated;

-- Đủ gói thì tự chuyển "đủ"
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
update public.group_buy_joins set amount_g = 400;
select tests.eq((select status from public.group_buys), 'full', 'đủ gói tự chuyển trạng thái');
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'group_buy' and user_id = '00000000-0000-0000-0000-0000000000c1')::int, 2, 'báo người tổ chức khi đủ gói');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
update public.group_buy_joins set amount_g = 200;
select tests.eq((select status from public.group_buys), 'open', 'bớt phần thì mở lại');
update public.group_buy_joins set amount_g = 400;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select contact from public.group_buy_joins), 'Zalo 09xx', 'người tổ chức thấy cách liên hệ');
update public.group_buy_joins set paid = true, amount_g = 50;
select tests.eq((select paid::text || '|' || amount_g from public.group_buy_joins), 'true|400.00', 'người tổ chức chỉ đánh dấu đã trả');
update public.group_buys set status = 'ordered';
select tests.eq((select status from public.group_buys), 'ordered', 'đặt hàng');
reset role;
select tests.eq((select count(*) from public.notifications where kind = 'group_buy' and user_id = '00000000-0000-0000-0000-0000000000c2')::int, 1, 'báo người tham gia khi đặt hàng (không tự báo chính mình)');
set role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$delete from public.group_buy_joins$$, 'không rút', 'đã đặt hàng thì không rút');
select tests.throws($$update public.group_buy_joins set amount_g = 300$$, 'không đổi phần', 'đã đặt hàng thì không đổi phần');

set role anon;
select set_config('request.jwt.claims', '', false);
select tests.throws($$select count(*) from public.group_buy_joins$$, 'permission', 'khách không thấy danh sách tham gia');
select tests.eq((select members from public.group_buy_totals), 1, 'đếm người tham gia công khai');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.throws($$update public.group_buys set status = 'hidden'$$, 'lý do', 'ẩn cần lý do');
update public.group_buys set status = 'hidden', hidden_reason = 'Giá không đúng';
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.group_buys)::int, 0, 'đợt bị ẩn không hiện công khai');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.group_buys;
delete from public.suppliers where name in ('Shop mua chung', 'Shop chờ duyệt');
delete from public.notifications where kind = 'group_buy' or link like '/group-buys/%';
