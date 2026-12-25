-- Đặt làm: công tắc nhận đơn, giá theo độ khó và giá riêng, công thức Pro, công thức tự phối, tiền về, huỷ đơn.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000f7a1', 'lam-admin@test', '{"display_name":"Quản trị đặt làm"}'),
  ('00000000-0000-0000-0000-00000000f7b1', 'lam-a@test', '{"display_name":"Khách đặt A"}'),
  ('00000000-0000-0000-0000-00000000f7b2', 'lam-b@test', '{"display_name":"Khách đặt B"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000f7a1';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max) values
  ('ing_lam_dau', 'Dầu đặt làm', 'Lam Oil', '{emollient}', 'approved', 100),
  ('ing_lam_nhu', 'Nhũ đặt làm', 'Lam Emulsifier', '{emulsifier}', 'approved', 10),
  ('ing_lam_bq', 'Bảo quản đặt làm', 'Lam Preservative', '{preservative}', 'approved', 2),
  ('ing_lam_han', 'Chất có giới hạn đặt làm', 'Lam Limited', '{active}', 'approved', 10),
  ('ing_lam_cam', 'Chất cấm đặt làm', 'Lam Banned', '{active}', 'approved', 0);
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, product_type, max_pct) values ('lim_lam_han', 'ing_lam_han', (select limit_jurisdictions[1] from public.legal_regions where code = 'VN'), 'all', 1);
insert into public.recipes (id, slug, title_vi, category, product_type, difficulty, status, visibility, published_at, license, author_id) values
  ('rcp_lam_de', 'lam-de', 'Dầu dễ đặt làm', 'body_care', 'leave_on', 'beginner', 'published', 'public', now(), 'CC-BY-SA-4.0', null),
  ('rcp_lam_pro', 'lam-pro', 'Kem Pro đặt làm', 'body_care', 'leave_on', 'advanced', 'published', 'premium', now(), 'PREMIUM-MEMBERS', null),
  ('rcp_lam_han', 'lam-han', 'Kem vượt giới hạn', 'body_care', 'leave_on', 'beginner', 'published', 'public', now(), 'CC-BY-SA-4.0', null),
  ('rcp_lam_nhap', 'lam-nhap', 'Kem nháp của B', 'body_care', 'leave_on', 'beginner', 'draft', 'public', null, 'CC-BY-SA-4.0', '00000000-0000-0000-0000-00000000f7b2');
insert into public.recipe_phases (recipe_id, code, name_vi) select r, 'A', 'Pha A' from unnest(array['rcp_lam_de', 'rcp_lam_pro', 'rcp_lam_han', 'rcp_lam_nhap']) r;
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values
  ('rcp_lam_de', 'A', 'ing_lam_dau', 100), ('rcp_lam_pro', 'A', 'ing_lam_dau', 97), ('rcp_lam_pro', 'A', 'ing_lam_nhu', 3),
  ('rcp_lam_han', 'A', 'ing_lam_dau', 95), ('rcp_lam_han', 'A', 'ing_lam_han', 5),
  ('rcp_lam_nhap', 'A', 'ing_aqua', 75), ('rcp_lam_nhap', 'A', 'ing_lam_dau', 20), ('rcp_lam_nhap', 'A', 'ing_lam_nhu', 4), ('rcp_lam_nhap', 'A', 'ing_lam_bq', 1);
update public.kit_settings set ship_fee_vnd = 30000, free_ship_from_vnd = null, max_open_orders = 2, vietqr_ship_discount_vnd = 0;
update public.made_prices set base_vnd = v.b, step_vnd = v.s from (values ('beginner', 100000, 40000), ('intermediate', 200000, 60000), ('advanced', 300000, 90000)) v(d, b, s) where difficulty = v.d;
select tests.ok(not open, 'mặc định chưa nhận đơn') from public.made_settings;

-- Đặt thử: các tham số giao hàng giống nhau
create function pg_temp.dat(p_recipe text, p_formula jsonb, p_gram integer, p_quantity integer, p_total bigint, p_pay text default 'VIETQR', p_level text default null, p_phone text default '+84 912 345 678')
returns public.kit_orders language sql as $$
  select public.create_made_order(p_recipe, p_formula, 'leave_on', 'Công thức của tôi', p_level, p_gram, p_quantity, 'Lan', p_phone, (select code from public.vn_provinces order by code limit 1), '12 Lê Lợi', null, p_pay, p_total) $$;

-- ---------------------------------------------------------------- Quyền và công tắc
set role anon;
select tests.eq(public.made_quote('rcp_lam_de') ->> 'base_vnd', '100000', 'khách xem được giá của công thức đã đăng');
select tests.throws($$select public.made_quote(null, '[{"id":"ing_lam_dau","pct":100}]')$$, 'đăng nhập', 'khách không báo giá được công thức tự phối');
select tests.throws($$select public.made_quote('rcp_lam_nhap')$$, 'Không tìm thấy', 'khách không xem được bản nháp');
select tests.throws('select * from public.made_order_lines', 'permission denied', 'khách không đọc được công thức của đơn');
select tests.throws('select * from public.made_recipe_prices', 'permission denied', 'khách không đọc được bảng giá riêng');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true);
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 1, 130000)$$, 'chưa nhận đơn', 'chưa mở thì khách không đặt được');
select tests.throws($$select * from public.made_source('rcp_lam_de', null, null, null, null)$$, 'permission denied', 'hàm bên trong không gọi được từ ngoài');
update public.made_settings set open = true;
update public.made_prices set base_vnd = 1000;
select tests.ok(not (select open from public.made_settings) and (select min(base_vnd) from public.made_prices) = 100000, 'thành viên không sửa được giá và công tắc');
select tests.throws($$insert into public.made_recipe_prices (recipe_id, off) values ('rcp_lam_de', true)$$, 'row-level security', 'thành viên không đặt được giá riêng');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7a1","role":"authenticated"}', true);
select tests.eq((pg_temp.dat('rcp_lam_de', null, 50, 1, 130000)).status, 'PENDING_PAYMENT', 'quản trị viên đặt thử được khi chưa mở');
update public.made_settings set open = true;
select tests.ok((select open from public.made_settings), 'quản trị viên mở nhận đơn');

-- ---------------------------------------------------------------- Giá theo độ khó và giá riêng
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true);
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 150, 2, 1000)$$, 'Giá đặt làm vừa thay đổi', 'tổng tiền không khớp');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 75, 1, 130000)$$, 'theo bậc 50 g', 'khối lượng lẻ');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 550, 1, 130000)$$, 'đến 500 g', 'khối lượng quá mức');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 21, 130000)$$, 'từ 1 đến 20', 'số lượng quá mức');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 1, 130000, 'COD')$$, 'trả trước bằng VietQR', 'chưa cho COD');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 1, 130000, 'VIETQR', null, '12345')$$, 'Số điện thoại', 'số điện thoại sai');
select (o).* from (select pg_temp.dat('rcp_lam_de', null, 150, 2, 390000) as o) x \gset d_
select tests.eq(concat_ws('/', :'d_kind', :'d_difficulty', :'d_goods_total_vnd', :'d_total_vnd', :'d_phone'), 'made/beginner/360000/390000/0912345678', '(100.000 + 2 × 40.000) × 2 + phí gửi');
select tests.ok(:'d_payment_code' ~ '^OCLAM[0-9]{6}$', 'mã chuyển khoản riêng');
select tests.eq((select count(*) from public.made_order_lines), 0::bigint, 'người mua không đọc được tỷ lệ chốt trong đơn');

-- Công thức Pro: đặt được mà không cần gói, báo giá không kèm tỷ lệ
select tests.eq(public.made_quote('rcp_lam_pro') ->> 'base_vnd', '300000', 'công thức Pro theo mức nâng cao');
select tests.ok(not public.made_quote('rcp_lam_pro') ? 'items', 'báo giá không lộ thành phần');
select tests.eq((pg_temp.dat('rcp_lam_pro', null, 50, 1, 330000)).difficulty, 'advanced', 'đặt công thức Pro không cần gói');
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 1, 130000)$$, 'đang có 2 đơn chờ', 'không giữ quá nhiều đơn chưa trả');

-- Giá riêng và ngừng nhận
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7a1","role":"authenticated"}', true);
select tests.eq((select string_agg(name_vi || ' ' || trim_scale(percentage), ', ' order by l.position) from public.made_order_lines l join public.kit_orders k on k.id = l.order_id where k.recipe_id = 'rcp_lam_pro'), 'Dầu đặt làm 97, Nhũ đặt làm 3', 'người làm thấy công thức để cân');
insert into public.made_recipe_prices (recipe_id, base_vnd, step_vnd) values ('rcp_lam_de', 50000, 10000);
select tests.throws($$insert into public.made_recipe_prices (recipe_id) values ('rcp_lam_pro')$$, 'check constraint', 'giá riêng phải đủ hai số');
set role anon;
select tests.eq((public.made_quote('rcp_lam_de') ->> 'base_vnd') || '/' || (public.made_quote('rcp_lam_de') ->> 'step_vnd'), '50000/10000', 'giá riêng thay giá theo độ khó');
set role authenticated;
update public.made_recipe_prices set off = true where recipe_id = 'rcp_lam_de';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b2","role":"authenticated"}', true);
select tests.throws($$select pg_temp.dat('rcp_lam_de', null, 50, 1, 80000)$$, 'chưa nhận đặt làm', 'công thức đã ngừng nhận');

-- ---------------------------------------------------------------- Bản nháp và công thức tự phối
select tests.eq((pg_temp.dat('rcp_lam_nhap', null, 50, 1, 230000)).difficulty, 'intermediate', 'bản nháp của mình: nhũ hoá dầu với nước tính mức trung bình dù ghi là dễ');
select tests.throws($$select pg_temp.dat('rcp_lam_han', null, 50, 1, 130000)$$, 'vượt giới hạn ở Việt Nam', 'công thức vượt giới hạn');
select tests.throws($$select pg_temp.dat(null, '[{"id":"ing_lam_dau","pct":95},{"id":"ing_lam_cam","pct":5}]', 50, 1, 130000)$$, 'Chất cấm đặt làm', 'nêu tên chất cấm');
select tests.throws($$select pg_temp.dat(null, '[{"id":"ing_lam_dau","pct":95},{"id":"ing_lam_han","pct":5}]', 50, 1, 130000)$$, 'Vượt giới hạn ở Việt Nam: Chất có giới hạn', 'nêu tên chất vượt mức');
select tests.throws($$select pg_temp.dat(null, '[{"id":"ing_lam_dau","pct":80}]', 50, 1, 130000)$$, '100%', 'tổng tỷ lệ chưa đủ');
select tests.throws($$select pg_temp.dat(null, '[{"id":"ing_aqua","pct":60},{"id":"ing_lam_dau","pct":40}]', 50, 1, 130000)$$, 'chất bảo quản', 'có nước mà thiếu bảo quản');
select tests.eq((select concat_ws('/', o.recipe_title, o.recipe_id, o.difficulty, o.total_vnd) from pg_temp.dat(null, '[{"id":"ing_lam_dau","pct":100}]', 100, 1, 420000, 'VIETQR', 'advanced') o), 'Công thức của tôi/advanced/420000', 'mẫu ghi mức cao thì theo mức cao');
select tests.throws($$select public.made_quote('rcp_lam_nhap', null) from (select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true)) x$$, 'Không tìm thấy', 'không đặt được bản nháp của người khác');

-- ---------------------------------------------------------------- Tiền về, trạng thái, huỷ
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true);
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'PAID'), 'Chỉ quản trị viên', 'người mua không tự báo đã trả');
select tests.eq((select count(*) from public.kit_orders where user_id = '00000000-0000-0000-0000-00000000f7b2'), 0::bigint, 'không thấy đơn của người khác');
reset role;
-- SePay gọi bằng khoá dịch vụ, không phải người đang đăng nhập
select set_config('request.jwt.claims', '', true);
select tests.eq(public.sepay_apply(jsonb_build_object('id', 'lam-1', 'transferType', 'in', 'transferAmount', 390000, 'content', 'CT DEN OC LAM ' || right(:'d_payment_code', 6) || ' GD 1', 'transactionDate', '2026-12-25 10:00:00')), 'applied', 'SePay nhận ra mã đặt làm');
select tests.eq((select status from public.kit_orders where id = :'d_id'), 'PAID', 'đơn đã trả tiền');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f7b1' and title = 'Đã nhận thanh toán đơn đặt làm ' || :'d_payment_code'), 'người mua được báo đúng loại đơn');
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f7a1' and title = 'Đơn đặt làm ' || :'d_payment_code' || ' đã thanh toán, cần làm hàng' and link like '/admin/don-hang?loai=dat-lam&tt=PAID%'), 'quản trị viên được báo cần làm hàng');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true);
select tests.throws(format('select public.update_kit_order(%L, %L)', :'d_id', 'CANCELLED'), 'không huỷ được', 'đã trả tiền thì người mua không tự huỷ');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7a1","role":"authenticated"}', true);
select tests.eq((public.update_kit_order(:'d_id', 'SHIPPING', 'GHN1', 'GHN')).status, 'SHIPPING', 'quản trị viên báo đã gửi');
reset role;
select tests.ok(exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000f7b1' and title ilike '%đơn đặt làm%gửi%'), 'lời báo gửi hàng ghi đơn đặt làm');
set role authenticated;
select id as pro from public.kit_orders where recipe_id = 'rcp_lam_pro' \gset
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000f7b1","role":"authenticated"}', true);
select tests.eq((public.update_kit_order(:'pro', 'CANCELLED')).status, 'CANCELLED', 'người mua huỷ đơn chưa trả tiền');
reset role;
select tests.throws($$insert into public.kit_orders (recipe_title, batch_size_gram, goods_total_vnd, ship_fee_vnd, payment_method, kind) values ('x', 100, 1, 0, 'COD', 'made')$$, 'made_has_difficulty', 'đơn đặt làm luôn có độ khó');
rollback;
\o
\echo 'Đặt làm: đạt'
