-- Bảng điều khiển: cộng trừ kho, mã vận đơn, số cũ cho bảng xem trước, lọc món sắp hết, tổng lượt bấm.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000fb01', 'dash-a@test', '{"display_name":"Quản trị"}'),
  ('00000000-0000-0000-0000-00000000fb02', 'dash-m@test', '{"display_name":"Điều hành"}'),
  ('00000000-0000-0000-0000-00000000fb03', 'dash-u@test', '{"display_name":"Người mua"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000fb01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000fb02';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram) values
  ('ing_dash_it', 'Dash còn ít', 'Dash Low', '{humectant}', 'approved', 10, 100, 50, 199.5),
  ('ing_dash_du', 'Dash còn đủ', 'Dash Enough', '{humectant}', 'approved', 10, 100, 50, 200),
  ('ing_dash_chua', 'Dash chưa bán', 'Dash Unpriced', '{active}', 'approved', 5, null, null, 0);
set session_replication_role = replica;
insert into public.kit_orders (id, user_id, recipe_title, batch_size_gram, goods_total_vnd, ship_fee_vnd, payment_method, status, recipient, phone, address, province)
  select x.id::uuid, '00000000-0000-0000-0000-00000000fb03', 'Kem thử', 100, 50000, 0, 'COD', x.status, 'Người mua', '0900000000', 'Số 1 đường thử, phường thử', (select min(code) from public.vn_provinces)
  from (values ('00000000-0000-0000-0000-0000000fb0e1', 'SHIPPING'), ('00000000-0000-0000-0000-0000000fb0e2', 'PENDING_PAYMENT')) x(id, status);
set session_replication_role = origin;
create function pg_temp.act(p_who text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000fb0' || p_who)::text, true) $$;
create function pg_temp.vd() returns text language sql security definer as $$ select tracking_code from public.kit_orders where id = '00000000-0000-0000-0000-0000000fb0e1' $$;

-- ---------------------------------------------------------------- Quyền
set role anon;
select tests.throws($$select public.adjust_ingredient_stock('ing_dash_it', 1)$$, 'permission denied', 'khách không gọi được hàm cộng kho');
select tests.throws($$select public.ingredient_prices(array['Dash Low'])$$, 'permission denied', 'khách không gọi được hàm xem giá vốn');
reset role;
set role authenticated;
select pg_temp.act('2');
select tests.throws($$select public.adjust_ingredient_stock('ing_dash_it', 1)$$, 'Chỉ quản trị viên', 'điều hành viên không cộng kho được');
select tests.throws($$select public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', 'VD1')$$, 'Chỉ quản trị viên', 'điều hành viên không sửa mã vận đơn được');
select pg_temp.act('3');
select tests.throws($$select public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', 'VD1')$$, 'Chỉ quản trị viên', 'người mua không sửa mã vận đơn của mình được');
select tests.throws($$select public.ingredient_prices(array['Dash Low'])$$, 'Chỉ quản trị viên', 'thành viên không xem được giá vốn');

-- ---------------------------------------------------------------- Kho
select pg_temp.act('1');
select tests.eq((select count(*) from public.kit_catalog('ingredient', 'sap-het', 'dash', 100, 0))::int, 1, 'lọc sắp hết: có giá và còn dưới 200 g, đúng 200 g thì chưa báo');
select tests.eq(public.adjust_ingredient_stock('ing_dash_it', 500), 699.5, 'nhập thêm trả số tồn mới');
select tests.eq(public.adjust_ingredient_stock('ing_dash_it', -699.5), 0::numeric, 'trừ về đúng 0');
select tests.throws($$select public.adjust_ingredient_stock('ing_dash_it', -0.01)$$, 'Kho không đủ', 'không trừ quá số đang có');
select tests.throws($$select public.adjust_ingredient_stock('ing_aqua', 10)$$, 'Không tìm thấy', 'nước không quản lý kho');
select tests.throws($$select public.adjust_ingredient_stock('ing_dash_it', null)$$, 'tối đa', 'bỏ trống số gram thì báo lỗi');
select tests.throws($$select public.adjust_ingredient_stock('ing_dash_it', 'NaN')$$, 'tối đa', 'NaN bị chặn');
select tests.eq((select jsonb_agg(x ->> 'inci' order by x ->> 'inci') from jsonb_array_elements(public.ingredient_prices(array[' dash LOW ', 'Dash Unpriced', 'Dash New'])) x)::text, '["dash low", "dash unpriced"]', 'chỉ trả INCI đã có, không phân biệt hoa thường');

-- ---------------------------------------------------------------- Mã vận đơn
select tests.eq(public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', '  GHN   123 '), 'GHN 123', 'mã vận đơn được bỏ khoảng trắng thừa');
select tests.eq(pg_temp.vd(), 'GHN 123', 'mã vận đơn đã lưu vào đơn');
select public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', 'GHN 123');
select tests.throws($$select public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e2', 'GHN 9')$$, 'đang giao', 'đơn chưa gửi thì chưa sửa mã ở đây');
select tests.throws($$select public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', repeat('a', 81))$$, '80 ký tự', 'mã quá dài bị chặn');
select tests.eq(public.set_kit_tracking('00000000-0000-0000-0000-0000000fb0e1', ' '), null::text, 'để trống là xoá mã');
reset role;
select tests.eq((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000fb03' and body like '%GHN 123%')::int, 1, 'người mua được báo đúng một lần, lưu lại mã cũ không báo thêm');

-- ---------------------------------------------------------------- Lượt bấm
create temp table t as select sum(clicks)::bigint as total from public.affiliate_clicks;
insert into public.affiliate_clicks (item_kind, item_id, platform, seller, source, day, clicks) values
  ('ingredient', 'ing_dash_it', 'shopee', 'Shop', 'lab', (now() at time zone 'Asia/Ho_Chi_Minh')::date, 7),
  ('ingredient', 'ing_dash_it', 'shopee', 'Shop', 'lab', ((now() at time zone 'Asia/Ho_Chi_Minh') - interval '40 days')::date, 5);
select pg_temp.act('1');
create temp table s as select public.get_admin_dashboard_stats() as v;
select tests.eq((select (v -> 'clicks' ->> 'total')::bigint from s) - (select coalesce(total, 0) from t), 12::bigint, 'tổng lượt bấm gồm mọi ngày');
select tests.ok((select (v -> 'clicks' ->> 'month')::bigint from s) >= 7 and (select (v -> 'clicks' ->> 'total')::bigint - (v -> 'clicks' ->> 'month')::bigint from s) >= 5, 'lượt bấm tháng này không gồm tháng trước');
rollback;
\o
\echo 'admin_dashboard: ok'
