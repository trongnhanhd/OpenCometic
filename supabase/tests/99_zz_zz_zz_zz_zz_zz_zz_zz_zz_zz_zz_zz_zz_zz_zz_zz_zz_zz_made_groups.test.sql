-- Đặt làm chung: mở đợt, vào, đổi, rời, khoá đơn, chia giá theo khối lượng, hạn trả tiền, quyền đọc.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f9a1', 'chung-admin@test', '{"display_name":"Quản trị đặt chung"}'),
  ('00000000-0000-0000-0000-00000000f9b1', 'chung-a@test', '{"display_name":"Khách chung A"}'),
  ('00000000-0000-0000-0000-00000000f9b2', 'chung-b@test', '{"display_name":"Khách chung B"}'),
  ('00000000-0000-0000-0000-00000000f9b3', 'chung-c@test', '{"display_name":"Khách chung C"}'),
  ('00000000-0000-0000-0000-00000000f9c1', 'chung-lam@test', '{"display_name":"Tiệm Chung"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f9a1';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max) values ('ing_chung', 'Dầu đặt chung', 'Chung Oil', '{emollient}', 'approved', 100);
insert into public.recipes (id, slug, title_vi, category, product_type, difficulty, status, visibility, published_at, license, author_id) values
  ('rcp_chung', 'dat-chung-thu', 'Dầu đặt chung thử', 'body_care', 'leave_on', 'beginner', 'published', 'public', now(), 'CC-BY-SA-4.0', null),
  ('rcp_chung_nhap', 'dat-chung-nhap', 'Bản nháp của A', 'body_care', 'leave_on', 'beginner', 'draft', 'public', null, 'CC-BY-SA-4.0', '00000000-0000-0000-0000-00000000f9b1');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_chung', 'A', 'Pha A'), ('rcp_chung_nhap', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values ('rcp_chung', 'A', 'ing_chung', 100), ('rcp_chung_nhap', 'A', 'ing_chung', 100);
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, max_open_orders = 5, vietqr_ship_discount_vnd = 0;
update public.made_prices set base_vnd = 150000, step_vnd = 50000 where difficulty = 'beginner';
update public.made_settings set open = true, self = true, groups = true;
select tests.eq(group_hours || '/' || group_pay_hours, '24/24', 'mặc định gom 24 giờ, trả trong 24 giờ') from public.made_settings;
insert into public.made_makers (id, user_id, kind, name, producer, share_pct, price_pct, status)
values ('00000000-0000-0000-0000-0000000f9001', '00000000-0000-0000-0000-00000000f9c1', 'shop', 'Tiệm Chung', 'Xưởng chung, giấy 01', 80, 100, 'approved');

create function pg_temp.la(p text) returns void language sql as $$ select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000f9%s","role":"authenticated"}', p), true) $$;
create function pg_temp.vao(p_gram integer, p_quantity integer default 1, p_maker uuid default '00000000-0000-0000-0000-0000000f9001', p_recipe text default 'rcp_chung', p_phone text default '+84 912 345 678') returns uuid language sql as $$
  select public.join_made_group(p_recipe, p_gram, p_quantity, 'Lan', p_phone, (select code from public.vn_provinces order by code limit 1), '12 Lê Lợi', null, p_maker) $$;

-- ---------------------------------------------------------------- Chia giá
select tests.eq(array[
  public.made_group_share(150000, 50000, 100, 1, 50, 50, 1),
  public.made_group_share(150000, 50000, 100, 1, 200, 50, 4),
  public.made_group_share(150000, 50000, 100, 3, 500, 50, 1),
  public.made_group_share(150000, 50000, 100, 3, 500, 100, 2),
  public.made_group_share(150000, 50000, 110, 3, 500, 50, 1),
  public.made_group_share(50000, 90000, 100, 2, 200, 50, 1)],
  array[150000, 600000, 60000, 240000, 66000, 50000]::bigint[], 'một mình như đặt riêng; đông người chia 600.000 đ theo khối lượng; không cao hơn đặt riêng');

-- ---------------------------------------------------------------- Mở đợt và vào đợt
set role anon;
select tests.throws('select * from public.made_groups', 'permission denied', 'khách không đọc thẳng bảng đợt');
select tests.eq(public.made_group_cards(), '[]'::jsonb, 'chưa có đợt nào');
select tests.eq(public.made_quote('rcp_chung') ->> 'group_hours', '24', 'báo giá cho biết đặt chung được');
select tests.throws($$select pg_temp.vao(50)$$, 'permission denied', 'khách không vào đợt được');
set role authenticated;
select pg_temp.la('b1');
select tests.ok(public.made_quote('rcp_chung_nhap') -> 'group_hours' = 'null', 'bản nháp không đặt chung được');
select tests.throws($$select pg_temp.vao(50, 1, null, 'rcp_chung_nhap')$$, 'Chỉ công thức đã đăng', 'chặn bản nháp');
select tests.throws($$select pg_temp.vao(75)$$, 'theo bậc 50 g', 'khối lượng lẻ');
select tests.throws($$select pg_temp.vao(50, 6)$$, 'từ 1 đến 5', 'số lượng quá mức');
select tests.throws($$select pg_temp.vao(50, 1, null, 'rcp_chung', '123')$$, 'Số điện thoại', 'số điện thoại sai');
select pg_temp.vao(50) as g \gset
select pg_temp.la('b2');
select tests.eq(pg_temp.vao(150), :'g', 'người thứ hai vào cùng đợt');
select tests.eq((select count(*) from public.made_group_joins), 1::bigint, 'chỉ thấy phần của mình');
select tests.eq(pg_temp.vao(100, 2), :'g', 'gọi lại là đổi phần của mình');
select pg_temp.la('b3');
select tests.eq(pg_temp.vao(250), :'g', 'người thứ ba');
select tests.ok(pg_temp.vao(50, 1, null) <> :'g', 'nơi làm khác là đợt khác');
select tests.eq((select string_agg(concat_ws('/', x -> 'maker' ->> 'name', x ->> 'people', x ->> 'total_gram', x -> 'mine' ->> 'gram'), ', ' order by (x ->> 'people')::int desc) from jsonb_array_elements(public.made_group_cards('rcp_chung')) x),
  'Tiệm Chung/3/500/250, 1/50/50', 'thẻ đợt: nơi làm, số người, khối lượng, phần của tôi');
set role anon;
select tests.ok(jsonb_array_length(public.made_group_cards()) = 2 and position('12 Lê Lợi' in public.made_group_cards()::text) = 0 and position('00000000f9b' in public.made_group_cards()::text) = 0, 'khách thấy đợt mà không thấy ai tham gia');
set role authenticated;
select pg_temp.la('c1');
select tests.throws($$select pg_temp.vao(50)$$, 'của bạn', 'nơi làm không vào đợt của mình');
select tests.eq(jsonb_array_length(public.made_group_cards(null, '00000000-0000-0000-0000-0000000f9001')), 1, 'nơi làm xem các đợt đang gom ở chỗ mình');
select tests.eq((select count(*) from public.made_group_joins), 0::bigint, 'nơi làm chưa thấy địa chỉ khách');

-- ---------------------------------------------------------------- Rời đợt
select pg_temp.la('b3');
select public.leave_made_group((select group_id from public.made_group_joins where gram = 50));
select tests.eq(jsonb_array_length(public.made_group_cards()), 1, 'người cuối cùng rời thì đợt mất');
select tests.throws(format('select public.leave_made_group(%L)', gen_random_uuid()), 'đã khoá', 'đợt không có thật');
reset role;
select tests.eq((select closes_at from public.made_groups where id = :'g'), now() + interval '24 hours', 'khoá sau 24 giờ kể từ người đầu tiên');
select tests.eq(public.run_made_groups(), 0, 'chưa tới giờ thì không khoá');

-- ---------------------------------------------------------------- Khoá đơn
update public.made_prices set base_vnd = 900000;
update public.made_groups set closes_at = now() where id = :'g';
set role authenticated;
select pg_temp.la('b1');
select tests.throws(format('select public.leave_made_group(%L)', :'g'), 'đã khoá', 'tới giờ thì không rời được');
select tests.eq(public.run_made_groups(), 1, 'người đang xem gọi khoá được');
select tests.eq((select concat_ws('/', goods_total_vnd, total_vnd, status, payment_method, maker_name, hold_until = now() + interval '24 hours') from public.kit_orders), '60000/90000/PENDING_PAYMENT/VIETQR/Tiệm Chung/t', 'A đặt 50 g trên 500 g: 600.000 đ × 1/10, giá giữ như lúc mở đợt');
reset role;
select tests.eq((select string_agg(concat_ws('/', batch_size_gram::int, quantity, goods_total_vnd), ', ' order by goods_total_vnd) from public.kit_orders where group_id = :'g'), '50/1/60000, 100/2/240000, 250/1/300000', 'giá cả mẻ chia theo khối lượng');
select tests.eq((select concat_ws('/', status, people, total_gram) from public.made_groups where id = :'g'), 'locked/3/500', 'chốt số người và khối lượng');
select tests.eq((select count(*) from public.made_group_joins), 0::bigint, 'xoá địa chỉ khỏi đợt sau khi khoá');
select tests.eq((select sum(amount_vnd) from public.made_payouts), 570000::numeric, 'phần nơi làm: 80% của 600.000 đ và ba phí gửi');
select tests.eq((select count(*) from public.notifications where title like 'Đợt đặt chung đã khoá, bạn trả%' and body like '%3 người đặt cùng, tổng 500 g%'), 3::bigint, 'cả ba người được báo, kể cả người vừa gọi khoá');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f9c1' and title like '%đã khoá: 3 người, 500 g'), 'nơi làm được báo');
select tests.eq(public.run_made_groups(), 0, 'chạy lại không tạo đơn lần nữa');
select tests.eq((select count(*) from public.made_order_lines l join public.kit_orders o on o.id = l.order_id where o.group_id = :'g'), 3::bigint, 'mỗi đơn có công thức để cân');

-- Trả tiền, quá hạn
select payment_code as ma from public.kit_orders where user_id = '00000000-0000-0000-0000-00000000f9b1' \gset
select set_config('request.jwt.claims', '', true);
select tests.eq(public.sepay_apply(jsonb_build_object('id', 'chung-1', 'transferType', 'in', 'transferAmount', 90000, 'content', :'ma', 'transactionDate', '2026-12-25 10:00:00')), 'applied', 'trả tiền như đơn thường');
update public.kit_orders set hold_until = now() - interval '30 minutes' where group_id = :'g' and status = 'PENDING_PAYMENT';
select tests.eq(public.run_made_groups(), 0, 'chờ thêm một giờ cho giao dịch về chậm');
update public.kit_orders set hold_until = now() - interval '2 hours' where group_id = :'g' and status = 'PENDING_PAYMENT';
insert into public.payment_receipts (payment_code, kit_order_id, user_id, amount_vnd, photo) select payment_code, id, user_id, total_vnd, user_id || '/a.jpg' from public.kit_orders where user_id = '00000000-0000-0000-0000-00000000f9b3';
select tests.eq(public.run_made_groups(), 1, 'quá hạn thì huỷ, trừ đơn đang chờ duyệt biên lai');
select tests.eq((select string_agg(status, ',' order by user_id) from public.kit_orders where group_id = :'g'), 'PAID,CANCELLED,PENDING_PAYMENT', 'đơn đã trả giữ nguyên giá');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f9b2' and title like '%quá hạn trả tiền'), 'người quá hạn được báo');
select tests.eq((select count(*) from public.made_payouts), 2::bigint, 'đơn huỷ không còn khoản phải trả');
set role authenticated;
select pg_temp.la('c1');
select tests.eq((select count(*) from public.kit_orders), 1::bigint, 'nơi làm chỉ thấy đơn đã trả tiền');

-- Bỏ hai lần thì tạm chỉ đặt riêng
reset role;
insert into public.kit_orders (kind, user_id, recipe_title, difficulty, batch_size_gram, recipient, phone, province, address, goods_total_vnd, ship_fee_vnd, payment_method, status, group_id)
select 'made', user_id, 'x', 'beginner', 50, recipient, phone, province, address, 1000, 0, 'VIETQR', 'CANCELLED', group_id from public.kit_orders where user_id = '00000000-0000-0000-0000-00000000f9b2';
set role authenticated;
select pg_temp.la('b2');
select tests.throws($$select pg_temp.vao(50)$$, 'đã bỏ hai đơn', 'bỏ ngang hai lần');

-- ---------------------------------------------------------------- Một mình, nơi làm ngừng, công thức bị gỡ, tắt đặt chung
select pg_temp.la('b1');
select pg_temp.vao(50, 2) as h \gset
reset role;
update public.made_groups set closes_at = now() where id = :'h';
update public.made_makers set status = 'paused' where id = '00000000-0000-0000-0000-0000000f9001';
select tests.eq(public.run_made_groups(), 1, 'khoá đợt một người');
select tests.eq((select concat_ws('/', goods_total_vnd, coalesce(maker_name, 'OpenCosmetic')) from public.kit_orders where group_id = :'h'), '1800000/OpenCosmetic', 'một mình thì như đặt riêng; nơi làm đã dừng thì OpenCosmetic làm');
set role authenticated;
select pg_temp.la('b1');
select tests.throws($$select pg_temp.vao(50)$$, 'vừa ngừng nhận', 'không mở đợt mới ở nơi đã dừng');
select pg_temp.vao(50, 1, null) as k \gset
reset role;
insert into public.made_recipe_prices (recipe_id, off) values ('rcp_chung', true);
update public.made_groups set closes_at = now() where id = :'k';
select tests.eq(public.run_made_groups(), 1, 'công thức vừa ngừng nhận làm');
select tests.eq((select status from public.made_groups where id = :'k') || (select count(*) from public.kit_orders where group_id = :'k'), 'cancelled0', 'đợt huỷ, không ai phải trả');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f9b1' and title like 'Đợt đặt chung đã huỷ%'), 'người tham gia được báo');
delete from public.made_recipe_prices where recipe_id = 'rcp_chung';
update public.made_settings set groups = false;
set role authenticated;
select pg_temp.la('b1');
select tests.ok(public.made_quote('rcp_chung') -> 'group_hours' = 'null', 'tắt đặt chung thì trang không hiện');
select tests.throws($$select pg_temp.vao(50, 1, null)$$, 'chưa nhận đơn đặt chung', 'tắt thì không vào được');
rollback;
\o
\echo 'Đặt chung: đạt'
