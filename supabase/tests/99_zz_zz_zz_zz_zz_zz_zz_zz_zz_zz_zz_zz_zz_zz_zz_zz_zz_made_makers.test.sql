-- Nơi làm của đơn đặt làm: đăng ký, xác nhận, khách chọn, nơi làm chỉ thấy đơn của mình đã trả tiền, trả đơn về, tiền trả nơi làm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f8a1', 'noi-admin@test', '{"display_name":"Quản trị nơi làm"}'),
  ('00000000-0000-0000-0000-00000000f8b1', 'noi-khach@test', '{"display_name":"Khách nơi làm"}'),
  ('00000000-0000-0000-0000-00000000f8c1', 'noi-chuyen-gia@test', '{"display_name":"Dược sĩ Hoa"}'),
  ('00000000-0000-0000-0000-00000000f8c2', 'noi-cua-hang@test', '{"display_name":"Tiệm Kem"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f8a1';
update public.profiles set expert_title = 'Dược sĩ' where id = '00000000-0000-0000-0000-00000000f8c1';
update public.profiles set business_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-00000000f8c2';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max) values ('ing_noi_dau', 'Dầu nơi làm', 'Noi Oil', '{emollient}', 'approved', 100);
insert into public.recipes (id, slug, title_vi, category, product_type, difficulty, status, visibility, published_at, license) values
  ('rcp_noi', 'noi-lam-thu', 'Dầu nơi làm thử', 'body_care', 'leave_on', 'beginner', 'published', 'public', now(), 'CC-BY-SA-4.0');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_noi', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values ('rcp_noi', 'A', 'ing_noi_dau', 100);
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, max_open_orders = 5, vietqr_ship_discount_vnd = 0;
update public.made_prices set base_vnd = 100000, step_vnd = 40000 where difficulty = 'beginner';
update public.made_settings set open = true, allow_cod = true, self = true;

create function pg_temp.la(p text) returns void language sql as $$ select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000f8%s","role":"authenticated"}', p), true) $$;
create function pg_temp.dat(p_maker uuid, p_total bigint, p_pay text default 'VIETQR', p_gram integer default 50, p_quantity integer default 1) returns public.kit_orders language sql as $$
  select public.create_made_order('rcp_noi', null, null, null, null, p_gram, p_quantity, 'Lan', '0912345678', (select code from public.vn_provinces order by code limit 1), '12 Lê Lợi', null, p_pay, p_total, p_maker) $$;

-- ---------------------------------------------------------------- Đăng ký và xác nhận
set role anon;
select tests.throws('select * from public.made_makers', 'permission denied', 'khách không đọc được bảng nơi làm');
select tests.eq(public.made_quote('rcp_noi') -> 'makers', '[]'::jsonb, 'chưa có nơi nào');
set role authenticated;
select pg_temp.la('b1');
select tests.ok(public.my_maker_kind() is null, 'thành viên thường không đăng ký được');
select tests.throws($$select public.apply_made_maker('Xưởng số 1', '0900000000')$$, 'Chỉ cửa hàng gói Business hoặc chuyên gia', 'chặn đăng ký');
select tests.throws($$insert into public.made_makers (kind, name, producer, share_pct, status) values ('shop', 'Tự thêm', 'Xưởng', 100, 'approved')$$, 'row-level security', 'không tự thêm nơi làm được');
select pg_temp.la('c1');
select tests.eq(public.my_maker_kind(), 'expert', 'chuyên gia có danh hiệu');
select tests.throws($$select public.apply_made_maker('abc', '0900000000')$$, 'số giấy chứng nhận', 'phải ghi nơi sản xuất');
select tests.throws($$select public.apply_made_maker('Xưởng số 1, giấy 01/GCN', '')$$, 'Zalo', 'phải ghi liên hệ');
select tests.eq(public.apply_made_maker('Xưởng số 1, giấy 01/GCN', '0900000000', 'Làm mẻ nhỏ', 5), 'pending', 'đăng ký xong thì chờ xác nhận');
select tests.eq((select name || '/' || kind from public.made_makers), 'Dược sĩ Hoa/expert', 'lấy tên hồ sơ');
update public.made_makers set status = 'approved', share_pct = 100;
select tests.eq((select status from public.made_makers), 'pending', 'không tự xác nhận được');
select pg_temp.la('c2');
select tests.eq(public.my_maker_kind(), 'shop', 'gói Business là cửa hàng');
select tests.eq(public.apply_made_maker('Xưởng số 2, giấy 02/GCN', '0911111111'), 'pending', 'cửa hàng đăng ký');
select tests.eq((select count(*) from public.made_makers), 1::bigint, 'không thấy hồ sơ nơi khác');
reset role;
select id as cg from public.made_makers where user_id = '00000000-0000-0000-0000-00000000f8c1' \gset
select id as ch from public.made_makers where user_id = '00000000-0000-0000-0000-00000000f8c2' \gset
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f8a1' and title = 'Dược sĩ Hoa đăng ký nhận đặt làm'), 'quản trị viên được báo có đăng ký');
set role authenticated;
select pg_temp.la('b1');
select tests.throws(format('select pg_temp.dat(%L, 130000)', :'cg'), 'vừa ngừng nhận đơn', 'chưa xác nhận thì chưa đặt được');
select pg_temp.la('a1');
select tests.throws($$update public.made_makers set status = 'approved'$$, 'approved_has_share', 'xác nhận phải kèm phần trả');
update public.made_makers set status = 'approved', share_pct = 80, price_pct = 125 where id = :'cg';
update public.made_makers set status = 'approved', share_pct = 70 where id = :'ch';
reset role;
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f8c1' and title = 'Bạn đã được xác nhận nhận đặt làm'), 'nơi làm được báo');

-- ---------------------------------------------------------------- Khách chọn nơi làm
set role anon;
select tests.eq((select string_agg(concat_ws('/', m ->> 'name', m ->> 'title', m ->> 'price_pct'), ', ' order by m ->> 'name') from jsonb_array_elements(public.made_quote('rcp_noi') -> 'makers') m), 'Dược sĩ Hoa/Dược sĩ/125, Tiệm Kem/100', 'báo giá kèm nơi làm đã xác nhận');
select tests.ok(position('0900000000' in public.made_quote('rcp_noi')::text) = 0 and position('share_pct' in public.made_quote('rcp_noi')::text) = 0, 'không lộ liên hệ và phần tiền của nơi làm');
set role authenticated;
select pg_temp.la('c1');
select tests.eq(jsonb_array_length(public.made_quote('rcp_noi') -> 'makers'), 1, 'nơi làm không thấy chính mình trong ô chọn');
select tests.throws(format('select pg_temp.dat(%L, 155000)', :'cg'), 'của bạn', 'không tự đặt đơn cho mình');
select pg_temp.la('b1');
select tests.throws(format('select pg_temp.dat(%L, 130000)', :'cg'), 'Giá đặt làm vừa thay đổi', 'giá tính theo nơi làm');
select tests.throws(format('select pg_temp.dat(%L, 155000, %L)', :'cg', 'COD'), 'trả trước bằng VietQR', 'nơi làm không nhận COD');
select tests.eq((pg_temp.dat(null, 130000, 'COD')).payment_method, 'COD', 'OpenCosmetic làm thì vẫn COD được');
-- (100.000 + 2 × 40.000) × 125% = 225.000; 2 sản phẩm và 30.000 phí gửi
select (o).* from (select pg_temp.dat(:'cg', 480000, 'VIETQR', 150, 2) as o) x \gset d_
select tests.eq(concat_ws('/', :'d_maker_name', :'d_goods_total_vnd', :'d_total_vnd'), 'Dược sĩ Hoa/450000/480000', 'đơn ghi nơi làm và giá của nơi làm');
select tests.eq((select count(*) from public.made_payouts), 0::bigint, 'người mua không thấy phần tiền nơi làm');
reset role;
select tests.eq(array_agg(public.made_unit_price(b, s, g, p) order by p), array[60000, 126000, 137000]::bigint[], 'làm tròn tới nghìn đồng') from (values (105500, 0, 50, 57), (105500, 0, 50, 119), (109500, 0, 50, 125)) v(b, s, g, p);

-- ---------------------------------------------------------------- Nơi làm chỉ thấy đơn của mình, sau khi khách trả tiền
set role authenticated;
select pg_temp.la('c1');
select tests.eq((select count(*) from public.kit_orders) + (select count(*) from public.made_order_lines), 0::bigint, 'chưa trả tiền thì nơi làm chưa thấy đơn');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'SHIPPING'), 'Không tìm thấy đơn', 'chưa trả tiền thì chưa gửi được');
reset role;
select set_config('request.jwt.claims', '', true);
select tests.eq(public.sepay_apply(jsonb_build_object('id', 'noi-1', 'transferType', 'in', 'transferAmount', 480000, 'content', :'d_payment_code', 'transactionDate', '2026-12-25 10:00:00')), 'applied', 'tiền về');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f8c1' and title = 'Đơn đặt làm ' || :'d_payment_code' || ' cần bạn làm'), 'nơi làm được báo khi tiền về');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f8a1' and title like '%Dược sĩ Hoa làm%'), 'quản trị viên thấy ai làm');
set role authenticated;
select pg_temp.la('c1');
select tests.eq((select recipient || '/' || (select count(*) from public.made_order_lines) from public.kit_orders), 'Lan/1', 'nơi làm thấy nơi giao và công thức');
select tests.eq((select amount_vnd from public.made_payouts), 390000::bigint, '80% tiền hàng cộng phí gửi');
select pg_temp.la('c2');
select tests.eq((select count(*) from public.kit_orders) + (select count(*) from public.made_order_lines) + (select count(*) from public.made_payouts), 0::bigint, 'nơi làm khác không thấy');
select tests.throws(format('select public.set_made_maker(%L, null, %L)', :'d_id', 'thử'), 'Không tìm thấy đơn', 'nơi khác không trả đơn hộ được');
select tests.throws(format('select public.set_kit_tracking(%L, %L)', :'d_id', 'X1'), 'quản trị viên', 'nơi khác không sửa vận đơn được');

-- ---------------------------------------------------------------- Trả đơn về, giao nơi khác
select pg_temp.la('c1');
select tests.throws(format('select public.set_made_maker(%L)', :'d_id'), 'ghi lý do', 'trả đơn phải có lý do');
select tests.throws(format('select public.set_made_maker(%L, %L, %L)', :'d_id', :'ch', 'thử'), 'ghi lý do', 'nơi làm không tự chuyển cho nơi khác');
select public.set_made_maker(:'d_id', null, 'Hết nguyên liệu');
select tests.eq((select count(*) from public.kit_orders), 0::bigint, 'trả rồi thì không xem được nữa');
select pg_temp.la('a1');
select tests.ok((select maker_id is null and maker_name is null and status = 'PAID' from public.kit_orders where id = :'d_id') and not exists (select 1 from public.made_payouts), 'đơn về OpenCosmetic, không còn khoản phải trả');
select tests.eq(public.set_made_maker(:'d_id', :'ch'), 'Tiệm Kem', 'quản trị viên giao nơi khác');
select tests.eq((select amount_vnd from public.made_payouts), 345000::bigint, '70% tiền hàng cộng phí gửi');
select tests.throws(format('select public.pay_made_maker(%L)', :'d_id'), 'đã hoàn tất', 'chưa giao xong thì chưa trả');
reset role;
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f8b1' and title like '%đổi nơi làm' and body like 'Tiệm Kem%'), 'người mua được báo đổi nơi làm');

-- ---------------------------------------------------------------- Gửi hàng, hoàn tất, trả tiền
set role authenticated;
select pg_temp.la('c2');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'CANCELLED'), 'không huỷ được', 'nơi làm không huỷ được đơn');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'COMPLETED'), 'Chỉ quản trị viên', 'nơi làm không tự hoàn tất');
select tests.throws('select public.delete_my_account()', 'còn đơn đặt làm', 'còn đơn thì chưa xoá tài khoản được');
select tests.eq((select concat_ws('/', status, tracking_code, carrier) from public.update_kit_order(:'d_id', 'SHIPPING', 'GHN9', 'GHN')), 'SHIPPING/GHN9/GHN', 'nơi làm báo đã gửi kèm vận đơn');
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'COMPLETED'), 'Chỉ quản trị viên', 'đang giao thì chỉ người mua hoặc quản trị viên hoàn tất');
select tests.throws(format('select public.set_made_maker(%L, null, %L)', :'d_id', 'thử'), 'đã gửi', 'gửi rồi không trả đơn được');
select public.set_kit_tracking(:'d_id', 'GHN10', 'GHN');
select tests.throws(format('select public.pay_made_maker(%L)', :'d_id'), 'Chỉ quản trị viên', 'nơi làm không tự ghi đã nhận tiền');
select pg_temp.la('b1');
select tests.eq((public.update_kit_order(:'d_id', 'COMPLETED')).tracking_code, 'GHN10', 'người mua báo đã nhận');
select pg_temp.la('a1');
select tests.eq(public.pay_made_maker(:'d_id'), 345000::bigint, 'ghi đã trả nơi làm');
select tests.throws(format('select public.pay_made_maker(%L)', :'d_id'), 'đã trả', 'không ghi hai lần');
set role anon;
select tests.eq((select m ->> 'done' from jsonb_array_elements(public.made_quote('rcp_noi') -> 'makers') m where m ->> 'name' = 'Tiệm Kem'), '1', 'số đơn đã xong hiện cho khách');

-- ---------------------------------------------------------------- Đơn huỷ, tạm nghỉ, sửa hồ sơ
set role authenticated;
select pg_temp.la('b1');
select id as h from pg_temp.dat(:'ch', 130000) \gset
select public.update_kit_order(:'h', 'CANCELLED');
reset role;
select tests.ok(not exists (select 1 from public.made_payouts where order_id = :'h'), 'đơn huỷ thì không còn khoản phải trả');
set role authenticated;
select pg_temp.la('c2');
select tests.ok(not public.set_made_accepting(false), 'nơi làm tạm nghỉ');
select pg_temp.la('c1');
select tests.eq(public.apply_made_maker('Xưởng số 1, giấy 01/GCN', '0900000009', 'Lời mới', 6), 'approved', 'sửa lời giới thiệu thì không phải chờ');
select tests.eq(public.apply_made_maker('Xưởng số 9, giấy 09/GCN', '0900000009'), 'pending', 'đổi nơi sản xuất thì chờ xác nhận lại');
select pg_temp.la('a1');
update public.made_settings set self = false;
select tests.eq(public.made_quote('rcp_noi') ->> 'blocker', 'Hiện chưa có nơi nào nhận làm', 'OpenCosmetic không làm mà cũng không có nơi nào');
update public.made_makers set status = 'approved' where id = :'cg';
select pg_temp.la('b1');
select tests.ok(public.made_quote('rcp_noi') ->> 'blocker' is null, 'có nơi làm thì đặt được');
select tests.throws('select pg_temp.dat(null, 130000)', 'Hãy chọn cửa hàng', 'phải chọn nơi làm');

-- Nơi làm xoá tài khoản: đơn cũ còn tên, tiền đã trả còn trong sổ
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000f8c2';
select tests.eq((select concat_ws('/', maker_name, maker_id, (select paid_at is not null from public.made_payouts where order_id = o.id)) from public.kit_orders o where id = :'d_id'), 'Tiệm Kem/t', 'đơn cũ còn tên nơi làm');
rollback;
\o
\echo 'Nơi làm: đạt'
