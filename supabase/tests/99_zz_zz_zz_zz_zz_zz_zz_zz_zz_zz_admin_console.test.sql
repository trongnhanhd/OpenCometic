-- Trang quản trị: ai đọc được kho và doanh thu, nhập nguyên liệu hàng loạt, thống kê tổng quan.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000fa01', 'adm-a@test', '{"display_name":"Quản trị"}'),
  ('00000000-0000-0000-0000-00000000fa02', 'adm-m@test', '{"display_name":"Điều hành"}'),
  ('00000000-0000-0000-0000-00000000fa03', 'adm-u@test', '{"display_name":"Thành viên"}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000fa01';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000fa02';
insert into public.ingredients (id, name_vi, inci_name, functions, status, typical_use_max, price_per_gram, min_pack_gram, stock_gram, affiliate_links) values
  ('ing_adm_a', 'Chất A', 'Adm Alpha', '{humectant}', 'approved', 10, 100, 50, 500, '[{"platform":"shopee","seller":"Shop A","url":"https://shopee.vn/cu","active":false},{"platform":"lazada","seller":"Shop L","url":"https://www.lazada.vn/l"}]'),
  ('ing_adm_b', 'Chất B', 'Adm Beta', '{active}', 'approved', 5, null, null, 0, '[]'),
  ('ing_adm_cam', 'Chất cấm', 'Adm Banned', '{active}', 'approved', 0, null, null, 0, '[]');
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, product_type, max_pct, ref) values
  ('lim_adm_a', 'ing_adm_a', 'EU', 'all', 1, 'Annex III/1'), ('lim_adm_b', 'ing_adm_b', 'EU', 'leave_on', 0.5, 'Annex V/1');
create function pg_temp.act(p_who text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000fa0' || p_who)::text, true) $$;

-- ---------------------------------------------------------------- Quyền
select tests.eq((select count(*) from information_schema.columns c where c.table_schema = 'public' and c.table_name in ('ingredients', 'equipment')
                    and not has_column_privilege('anon', format('public.%I', c.table_name), c.column_name, 'select'))::int, 5, 'khách chỉ bị giấu đúng 5 cột giá và kho, cột khác vẫn đọc được');
select tests.eq((select count(*) from unnest(array['recipes', 'kit_orders', 'affiliate_clicks']) t cross join unnest(array['insert', 'update']) p
                  where has_table_privilege('authenticated', 'public.' || t, p) or has_table_privilege('anon', 'public.' || t, p))::int, 0, 'không vai trò nào ghi thẳng công thức, đơn kit, lượt bấm');
insert into public.premium_orders (id, member_id, plan_id, months, price_vnd, status, paid_at)
  select '00000000-0000-0000-0000-0000000fa0e1', '00000000-0000-0000-0000-00000000fa03', id, months, 77000, 'pending', null from public.premium_plans order by id limit 1;
insert into public.bank_transactions (provider_id, amount_vnd, result, raw) values ('adm-1', 77000, 'review', '{}');
set role authenticated;
select pg_temp.act('3');
select tests.throws('select stock_gram from public.ingredients', 'permission denied', 'thành viên không đọc được tồn kho nguyên liệu');
select tests.throws('select price_vnd from public.equipment', 'permission denied', 'thành viên không đọc được giá dụng cụ');
select tests.throws('select public.bulk_upsert_ingredients(''[{"inci_name":"Adm Alpha"}]'')', 'Chỉ quản trị viên', 'thành viên không nhập hàng loạt được');
select tests.throws('select public.get_admin_dashboard_stats()', 'Chỉ quản trị viên', 'thành viên không xem được thống kê');
select tests.throws('select public.export_ingredient_catalog()', 'Chỉ quản trị viên', 'thành viên không tải được bảng giá');
select tests.eq((select count(*) from public.premium_orders where id = '00000000-0000-0000-0000-0000000fa0e1')::int, 1, 'thành viên vẫn thấy đơn gói của mình');
select tests.ok(public.kit_shop_open(), 'ai cũng biết được đã mở bán bộ kit hay chưa');
with u as (update public.ingredients set name_vi = 'x' where id = 'ing_adm_a' returning id) select tests.eq((select count(*) from u)::int, 0, 'thành viên không sửa được nguyên liệu');
select pg_temp.act('2');
select tests.eq((select count(*) from public.premium_orders)::int + (select count(*) from public.bank_transactions)::int, 0, 'điều hành viên không thấy đơn gói và sao kê');
select tests.throws('select public.update_premium_order(''00000000-0000-0000-0000-0000000fa0e1'', ''confirm_paid'')', 'Không tìm thấy đơn', 'điều hành viên không xác nhận tiền được');
select tests.throws('select public.get_admin_dashboard_stats()', 'Chỉ quản trị viên', 'điều hành viên không xem được doanh thu');
reset role;
set role anon;
select set_config('request.jwt.claims', '', true);
select tests.throws('select public.bulk_upsert_ingredients(''[]'')', 'permission denied', 'khách không gọi được hàm nhập');
select tests.throws('select price_per_gram from public.ingredients', 'permission denied', 'khách không đọc được giá vốn');
select tests.ok((select count(*) from public.ingredients where id = 'ing_adm_a') = 1, 'khách vẫn đọc được thư viện');
reset role;

-- ---------------------------------------------------------------- Nhập hàng loạt
set role authenticated;
select pg_temp.act('1');
create temp table t(k text primary key, v jsonb);
\set tep '[{"row":2,"inci_name":" adm  ALPHA ","name_vi":"Tên khác","price_per_gram":350,"stock_gram":800,"limits":[{"jurisdiction":"EU","max_pct":2},{"jurisdiction":"VN","max_pct":1.5}],"affiliate_links":[{"platform":"shopee","seller":"shop a","url":"https://shopee.vn/moi"}]},{"row":3,"inci_name":"Adm Gamma","name_vi":"Chất G","functions":["humectant"],"typical_use_max":5,"price_per_gram":200,"min_pack_gram":10,"stock_gram":100},{"row":4,"inci_name":"Adm-Gamma"},{"row":5,"inci_name":"Adm Beta"}]'
insert into t values ('xem', public.bulk_upsert_ingredients(:'tep', true));
reset role;
select tests.eq((select price_per_gram from public.ingredients where id = 'ing_adm_a'), 100.00, 'xem trước không ghi gì');
select tests.eq((select count(*) from public.ingredients where inci_name like 'Adm%Gamma')::int, 0, 'xem trước không thêm nguyên liệu');
set role authenticated;
insert into t values ('ghi', public.bulk_upsert_ingredients(:'tep'));
select tests.eq((select v - 'dry_run' from t where k = 'xem'), (select v - 'dry_run' from t where k = 'ghi'), 'số liệu xem trước đúng bằng số liệu khi ghi');
select tests.eq((select format('%s|%s|%s|%s', v ->> 'inserted', v ->> 'updated', v ->> 'unchanged', v ->> 'limits_changed') from t where k = 'ghi'), '2|1|1|2', 'đếm thêm, sửa, không đổi, giới hạn');
select tests.eq((select v -> 'limits_loosened' -> 0 ->> 'to' from t where k = 'ghi'), '2', 'báo giới hạn bị nới');
select tests.eq((select v -> 'price_jumps' -> 0 ->> 'row' from t where k = 'ghi'), '2', 'báo giá lệch từ 3 lần');
select tests.eq((select v #>> '{pending,0,row}' from t where k = 'ghi'), '4', 'nguyên liệu thiếu mô tả nằm chờ');
select tests.eq((select v from t where k = 'ghi') -> 'stock_seen' ->> '2', '500.00', 'trả số tồn đã thấy để gửi lại khi ghi');
reset role;
select tests.eq((select format('%s|%s|%s|%s', name_vi, price_per_gram, min_pack_gram, stock_gram) from public.ingredients where id = 'ing_adm_a'), 'Chất A|350.00|50.00|800.00', 'cập nhật giá, tồn kho; cỡ gói để trống thì giữ; không đổi tên nguyên liệu đã duyệt');
select tests.eq((select affiliate_links #>> '{0,url}' || '|' || (affiliate_links #>> '{0,active}') || '|' || jsonb_array_length(affiliate_links) from public.ingredients where id = 'ing_adm_a'), 'https://shopee.vn/moi|false|2', 'thay link cùng nhà bán, giữ trạng thái tắt và link khác');
select tests.eq((select string_agg(jurisdiction || max_pct || coalesce(ref, ''), ',' order by jurisdiction) from public.regulatory_limits where ingredient_id = 'ing_adm_a'), 'EU2Annex III/1,VN1.5', 'sửa giới hạn EU, thêm giới hạn VN');
select tests.eq((select string_agg(status, ',' order by id) from public.ingredients where inci_name in ('Adm Gamma', 'Adm-Gamma')), 'approved,pending_review', 'đủ mô tả thì duyệt, thiếu thì chờ');
select tests.eq((select count(distinct id) from public.ingredients where inci_name in ('Adm Gamma', 'Adm-Gamma') and id like 'ing\_adm\_gamma%')::int, 2, 'hai INCI ra cùng mã thì mã sau có đuôi riêng');
select tests.eq((select note from public.moderation_events where entity_id = 'nhap-hang-loat' order by id desc limit 1), 'Thêm 2, cập nhật 1, đổi 2 giới hạn pháp lý (nới 1)', 'có ghi lịch sử');
select tests.throws($$insert into public.ingredients (id, name_vi, inci_name, status) values ('ing_adm_trung', 'x', 'ADM ALPHA', 'approved')$$, 'ingredients_inci_key', 'thư viện không nhận hai dòng cùng INCI');
insert into public.ingredients (id, name_vi, inci_name, status) values ('ing_adm_nhap', 'x', 'Adm Alpha', 'draft');

set role authenticated;
select tests.eq((select format('%s|%s', r ->> 'updated', r ->> 'unchanged') from public.bulk_upsert_ingredients(:'tep') r), '0|4', 'nhập lại tệp cũ thì không đổi gì');
select public.bulk_upsert_ingredients('[{"inci_name":"Adm-Gamma","name_vi":"Gam ma","functions":["active"],"typical_use_max":1}]');
select tests.eq((select name_vi || status from public.ingredients where inci_name = 'Adm-Gamma'), 'Gam maapproved', 'bổ sung mô tả thì hiện ra thư viện');

-- Tồn kho đổi giữa lúc xem và lúc ghi
reset role;
update public.ingredients set stock_gram = 750 where id = 'ing_adm_a';
set role authenticated;
select tests.ok(public.bulk_upsert_ingredients('[{"inci_name":"Adm Alpha","stock_gram":900,"stock_seen":800}]') #>> '{errors,0,message}' like 'Tồn kho đã đổi thành 750 g%', 'vừa có đơn lấy hàng thì không ghi đè tồn kho');
select public.bulk_upsert_ingredients('[{"inci_name":"Adm Alpha","stock_gram":800,"stock_seen":800,"price_per_gram":360}]');
reset role;
select tests.eq((select stock_gram || '|' || price_per_gram from public.ingredients where id = 'ing_adm_a'), '750.00|360.00', 'không sửa ô tồn kho thì giữ số mới nhất, giá vẫn cập nhật');

-- Tệp có lỗi: không ghi dòng nào, báo đủ lỗi
set role authenticated;
create function pg_temp.loi(p jsonb) returns text language sql as $$
  select string_agg((e ->> 'row') || ':' || (e ->> 'message'), ' / ' order by (e ->> 'row')::int, e ->> 'message') from jsonb_array_elements(public.bulk_upsert_ingredients(p) -> 'errors') e $$;
select tests.eq(pg_temp.loi('[{"inci_name":"Adm Alpha","price_per_gram":999},{"inci_name":"x"},{"inci_name":"Adm Beta","price_per_gram":"abc"},{"inci_name":"adm alpha"}]'),
  '1:INCI này lặp lại ở các dòng 1, 4 / 2:Tên INCI phải dài từ 2 đến 200 ký tự / 3:price_per_gram phải là số', 'lỗi dạng dữ liệu, kèm số dòng');
select tests.eq(pg_temp.loi('[{"inci_name":"Adm Alpha","price_per_gram":999},{"inci_name":"Adm Beta","price_per_gram":100},{"inci_name":"Adm Banned","price_per_gram":100,"min_pack_gram":10},{"inci_name":"Aqua","stock_gram":5},{"inci_name":"Adm Moi","stock_gram":-1,"functions":["la"]}]'),
  '2:Cần có cả giá mỗi gram và cỡ gói / 3:Chất bị cấm hoặc không được tự pha nên không gắn link mua, không bán / 4:Nước tính sẵn trong bộ kit, không đặt giá hay tồn kho / 5:Nhóm chức năng không hợp lệ: la / 5:Tồn kho phải từ 0 đến 1.000.000.000 g', 'lỗi giá trị');
select tests.eq(pg_temp.loi('[{"inci_name":"Adm Beta","limits":[{"jurisdiction":"EU","max_pct":5}]},{"inci_name":"Adm Alpha","limits":[{"jurisdiction":"US","max_pct":0}],"affiliate_links":[{"platform":"shopee","seller":"Shop X","url":"https://evil.vn/a"}]}]'),
  '1:Giới hạn EU đang tách riêng cho sản phẩm lưu trên da và rửa trôi, hãy nhập theo từng loại / 2:Giới hạn phải lớn hơn 0 và không quá 100% / 2:Khu vực của giới hạn phải là VN, ASEAN hoặc EU / 2:Link mua phải là https của Shopee hoặc Lazada Việt Nam, có tên nhà bán, tối đa 6 link mỗi món', 'lỗi giới hạn và link');
select tests.throws('select public.bulk_upsert_ingredients(''{}'')', 'từ 1 đến 5000', 'phải là danh sách');
select tests.throws('select public.bulk_upsert_ingredients(''[]'')', 'từ 1 đến 5000', 'danh sách trống');
reset role;
select tests.eq((select price_per_gram from public.ingredients where id = 'ing_adm_a'), 360.00, 'có một dòng sai thì dòng đúng cũng không ghi');

-- Tải bảng ra rồi nhập lại nguyên vẹn
set role authenticated;
select tests.eq((select format('%s|%s|%s', r ->> 'ok', r ->> 'inserted', r ->> 'updated') from public.bulk_upsert_ingredients(public.export_ingredient_catalog(), true) r), 'true|0|0', 'bảng tải ra nhập lại thì không đổi gì');

-- ---------------------------------------------------------------- Thống kê
insert into t values ('truoc', public.get_admin_dashboard_stats());
reset role;
create temp table moc as select date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as dau;
update public.premium_orders set status = 'paid', paid_at = now(), created_at = (select dau from moc) where id = '00000000-0000-0000-0000-0000000fa0e1';
insert into public.premium_orders (member_id, plan_id, months, price_vnd, status, paid_at, created_at)
  select '00000000-0000-0000-0000-00000000fa03', p.id, p.months, x.gia, x.st, x.tra, x.tao from (select * from public.premium_plans order by id limit 1) p, moc,
    lateral (values (5000, 'paid', dau - interval '1 second', dau - interval '1 second'), (9000, 'cancelled', null, now()), (3000, 'pending', null, now())) x(gia, st, tra, tao);
set session_replication_role = replica;
insert into public.kit_orders (user_id, recipe_title, batch_size_gram, goods_total_vnd, ship_fee_vnd, payment_method, status, paid_at, created_at, recipient, phone, address, province)
  select '00000000-0000-0000-0000-00000000fa03', 'Kit', 100, x.gia, 0, x.cach, x.st, x.tra, now(), 'Người mua', '0900000000', 'Số 1 đường thử, phường thử', (select min(code) from public.vn_provinces)
    from (values (20000, 'VIETQR', 'PAID', now()), (40000, 'VIETQR', 'CANCELLED', now()), (80000, 'COD', 'SHIPPING', null::timestamptz), (160000, 'COD', 'COMPLETED', now())) x(gia, cach, st, tra);
set session_replication_role = origin;
insert into public.affiliate_clicks (day, item_kind, item_id, platform, seller, source, clicks) values
  ((now() at time zone 'Asia/Ho_Chi_Minh')::date, 'ingredient', 'ing_adm_b', 'shopee', 'S', 'lab', 900000), ('2020-01-01', 'ingredient', 'ing_adm_a', 'shopee', 'S', 'inci', 1000000),
  ('2020-01-01', 'ingredient', 'ing_adm_b', 'lazada', 'S', 'inci', 200000), ('2020-01-01', 'equipment', 'eq_x', 'shopee', 'S', 'other', 9000000);
update public.ingredients set price_per_gram = 100, min_pack_gram = 10, stock_gram = 0 where id = 'ing_adm_b';
set role authenticated;
insert into t values ('sau', public.get_admin_dashboard_stats());
create function pg_temp.tang(p text[]) returns bigint language sql as $$ select ((select v from t where k = 'sau') #>> p)::bigint - ((select v from t where k = 'truoc') #>> p)::bigint $$;
select tests.eq(format('%s|%s|%s', pg_temp.tang('{revenue,month_plan_vnd}'), pg_temp.tang('{revenue,month_kit_vnd}'), pg_temp.tang('{revenue,month_vnd}')), '77000|180000|257000', 'doanh thu tháng: bỏ đơn chờ, đơn huỷ, COD chưa giao và đơn trả tiền trước 0 giờ ngày 1');
select tests.eq(pg_temp.tang('{revenue,total_vnd}'), 262000::bigint, 'tổng doanh thu có cả tháng trước');
select tests.eq(format('%s|%s', pg_temp.tang('{orders_month,kit}'), pg_temp.tang('{orders_month,kit_cancelled}')), '3|1', 'đơn kit trong tháng');
select tests.eq(pg_temp.tang('{orders_month,plan_paid}'), 1::bigint, 'đơn gói đã trả tiền trong tháng');
select tests.eq((select v #>> '{low_stock,items,0,id}' from t where k = 'sau'), 'ing_adm_b', 'món đang bán hết hàng đứng đầu');
select tests.ok((select bool_and((i ->> 'stock_gram')::numeric < 200) and count(*) <= 5 from t, jsonb_array_elements(v #> '{low_stock,items}') i where k = 'sau'), 'chỉ liệt kê món dưới 200 g, tối đa 5');
select tests.eq((select format('%s %s %s, %s %s', v #>> '{top_clicks,0,name_vi}', v #>> '{top_clicks,0,clicks}', v #>> '{top_clicks,0,clicks_month}', v #>> '{top_clicks,1,name_vi}', v #>> '{top_clicks,1,clicks}') from t where k = 'sau'),
  'Chất B 1100000 900000, Chất A 1000000', 'xếp lượt bấm theo tổng, không tính dụng cụ');
reset role;
rollback;
