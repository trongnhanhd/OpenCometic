-- Kiểm thử: bắt buộc chọn khu vực và đạt pháp lý trước khi gửi duyệt, đăng; điều hành viên xác nhận phần máy không tự kết luận.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

-- Bộ kiểm thử khác đặt sẵn Việt Nam; ở đây trả về mặc định thật
alter table public.recipes alter column target_regions set default '{}';

\set admin 00000000-0000-0000-0000-0000000000a1
\set mod   00000000-0000-0000-0000-0000000000b1
\set mem   00000000-0000-0000-0000-0000000000e7
insert into auth.users (id, email, raw_user_meta_data) values (:'mem', 'lg@test', '{"display_name":"Tác giả pháp lý"}');
-- Pro để không vướng số lượt gửi duyệt mỗi ngày
update public.profiles set premium_until = now() + interval '30 days' where id = :'mem';
-- Còn hai người trong ban điều hành: không ai tự duyệt bài của mình
update public.profiles set role = 'admin' where id = :'admin';
update public.profiles set role = 'moderator' where id = :'mod';

create function pg_temp.act(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, false) $$;
create function pg_temp.mk(p_id text, p_title text, p_cat text, p_type text, p_regions text[], p_ing text, p_pct numeric, p_author uuid default '00000000-0000-0000-0000-0000000000e7')
returns void language plpgsql as $$
begin
  insert into public.recipes (id, slug, title_vi, category, product_type, contains_water, target_regions, author_id, status)
  values (p_id, replace(p_id, '_', '-'), p_title, p_cat, p_type, false, p_regions, p_author, 'draft');
  insert into public.recipe_phases (recipe_id, code, name_vi, position) values (p_id, 'A', 'Pha A', 1);
  insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
  values (p_id, 'A', 1, 'ing_cct', 100 - p_pct), (p_id, 'A', 2, p_ing, p_pct);
  insert into public.recipe_steps (recipe_id, step_no, text_vi) values (p_id, 1, 'Trộn đều');
end $$;
select set_config('request.jwt.claims', '', false);
select pg_temp.mk('rcp_lg_none',  'Dầu dưỡng LG một', 'body_care', 'leave_on', '{}',      'ing_jojoba', 11);
select pg_temp.mk('rcp_lg_body',  'Dầu dưỡng LG hai', 'body_care', 'leave_on', '{VN}',    'ing_salicylic_acid', 1.5);
select pg_temp.mk('rcp_lg_face',  'Dầu mặt LG ba',    'face_care', 'leave_on', '{VN,EU}', 'ing_salicylic_acid', 1.25);
select pg_temp.mk('rcp_lg_spray', 'Dầu xịt lưng LG bốn', 'body_care', 'leave_on', '{VN}', 'ing_salicylic_acid', 0.5);
select pg_temp.mk('rcp_lg_cn',    'Dầu dưỡng LG năm', 'body_care', 'leave_on', '{VN,CN}', 'ing_jojoba', 23);
select pg_temp.mk('rcp_lg_kr',    'Dầu gội LG sáu',   'hair_care', 'rinse_off', '{VN,KR}', 'ing_sodium_benzoate', 1);
select pg_temp.mk('rcp_lg_lip',   'Son LG bảy',       'lip_care',  'leave_on', '{EU}',    'ing_ipbc', 0.005);
select pg_temp.mk('rcp_lg_sun',   'Kem chống nắng LG tám', 'face_care', 'leave_on', '{VN}', 'ing_zinc_oxide', 20);
-- Đổi dầu nền để không bị coi là trùng với công thức cho mặt
update public.recipe_items set ingredient_id = 'ing_squalane' where recipe_id = 'rcp_lg_spray' and position = 1;

-- 1. Kết luận tự động -----------------------------------------------------------------------------------------------------
create function pg_temp.st(p_id text) returns text language sql as $$ select state from public.recipe_legal_states(array[p_id]) $$;
select tests.eq(pg_temp.st('rcp_lg_none'), 'none', 'chưa chọn khu vực');
select tests.eq((select suggest from public.recipe_legal_states(array['rcp_lg_none'])), array['VN', 'ASEAN', 'EU'], 'gợi ý khu vực đang đạt');
select tests.eq(pg_temp.st('rcp_lg_body'), 'fail', 'axit salicylic 1,5% vượt 0,5% của sản phẩm dưỡng thể');
select tests.eq(pg_temp.st('rcp_lg_face'), 'pass', 'cùng chất ở sản phẩm cho mặt thì trong mức 2%');
select tests.eq(pg_temp.st('rcp_lg_spray'), 'review', 'dạng xịt có chất không được hít cần người xác nhận');
select tests.eq(pg_temp.st('rcp_lg_cn'), 'review', 'Trung Quốc chưa có dữ liệu nên cần người xác nhận');
select tests.eq(pg_temp.st('rcp_lg_kr'), 'fail', 'natri benzoat vượt mức Hàn Quốc');
select tests.eq(pg_temp.st('rcp_lg_lip'), 'fail', 'IPBC không được dùng cho sản phẩm môi');
select tests.eq(pg_temp.st('rcp_lg_sun'), 'pass', 'kẽm oxit có dòng giới hạn ASEAN nên Việt Nam tự kết luận được');
select tests.eq((select count(*) from public.recipe_legal_states(array['rcp_lg_none', 'rcp_lg_body', 'rcp_khong_co']))::int, 2, 'kiểm nhiều công thức một lần');
select tests.eq((select count(*) from public.legal_rows(array['rcp_lg_none']) where status = 'label')::int, 0, 'không có chất thơm thì không nhắc ghi nhãn hương liệu');

-- 2. Gửi duyệt ------------------------------------------------------------------------------------------------------------
set role authenticated;
select pg_temp.act(:'mem');
select tests.throws($$select public.set_recipe_status('rcp_lg_none', 'pending_review')$$, 'Chưa chọn khu vực pháp lý', 'chưa chọn khu vực thì không gửi duyệt được');
select tests.throws($$select public.set_recipe_status('rcp_lg_body', 'pending_review')$$, 'với sản phẩm dưỡng thể', 'vượt mức riêng của dưỡng thể thì không gửi duyệt được');
select tests.throws($$select public.set_recipe_status('rcp_lg_kr', 'pending_review')$$, 'chưa đạt quy định Hàn Quốc', 'vượt mức của khu vực đã chọn thì không gửi duyệt được');
select tests.eq((select count(*) from public.recipe_legal_state(array['rcp_lg_none', 'rcp_lg_body']))::int, 2, 'tác giả xem được kết quả của mình');
select tests.throws($$select * from public.fill_recipe_regions(array['rcp_lg_none'])$$, 'Chỉ điều hành viên', 'tác giả không dùng công cụ ghi khu vực hàng loạt');
select tests.throws($$select public.confirm_recipe_legal('rcp_lg_cn')$$, 'Chỉ điều hành viên', 'tác giả không tự xác nhận pháp lý');
select tests.throws($$select * from public.recipe_legal_states(array['rcp_lg_cn'])$$, 'permission denied', 'hàm nội bộ không gọi được từ ngoài');
select tests.throws($$select * from public.recipe_legal_checks$$, 'permission denied', 'bảng kết quả không đọc thẳng được');
select public.set_recipe_status('rcp_lg_cn', 'pending_review');
select public.set_recipe_status('rcp_lg_face', 'pending_review');
select public.set_recipe_status('rcp_lg_spray', 'pending_review');
select tests.ok(true, 'phần cần người xác nhận không chặn việc gửi duyệt');
select pg_temp.act('00000000-0000-0000-0000-0000000000c2');
select tests.eq((select count(*) from public.recipe_legal_state(array['rcp_lg_none', 'rcp_lg_cn']))::int, 0, 'người khác không xem được kết quả của bản chưa đăng');
reset role;
select tests.eq((select state from public.recipe_legal_checks where recipe_id = 'rcp_lg_cn'), 'review', 'kết quả được lưu lại khi gửi duyệt');

-- 3. Đăng ----------------------------------------------------------------------------------------------------------------------
set role authenticated;
select pg_temp.act(:'mod');
select tests.eq((select ok from public.moderate_recipes(array['rcp_lg_face'], 'published')), true, 'đạt thì đăng được ngay');
select tests.ok((select not ok and message like '%Trung Quốc%' from public.moderate_recipes(array['rcp_lg_cn'], 'published')), 'chưa xác nhận thì không đăng được, có nêu khu vực');
reset role;
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_lg_cn'$$, 'cần điều hành viên xác nhận', 'đổi thẳng trạng thái cũng bị chặn');
set role authenticated;
select public.confirm_recipe_legal('rcp_lg_cn');
select tests.ok((select confirmed_at is not null from public.recipe_legal_state(array['rcp_lg_cn'])), 'ghi nhận lời xác nhận');
reset role;
update public.recipe_items set percentage = case position when 1 then 78 else 22 end where recipe_id = 'rcp_lg_cn';
set role authenticated;
select tests.ok((select confirmed_at is null from public.recipe_legal_state(array['rcp_lg_cn'])), 'đổi tỷ lệ thì lời xác nhận cũ hết hiệu lực');
select tests.ok((select not ok from public.moderate_recipes(array['rcp_lg_cn'], 'published')), 'đổi tỷ lệ thì phải xác nhận lại mới đăng được');
select tests.eq((select ok from public.moderate_recipes(array['rcp_lg_cn'], 'published', null, false, true)), true, 'xác nhận kèm lúc đăng');
select tests.throws($$select public.confirm_recipe_legal('rcp_lg_kr')$$, 'vượt giới hạn', 'vượt giới hạn thì không xác nhận cho qua được');
select tests.throws($$select public.confirm_recipe_legal('rcp_lg_none')$$, 'Chưa chọn khu vực', 'chưa có khu vực thì không xác nhận được');
select tests.ok((select not ok and message like '%Chưa chọn khu vực%' from public.moderate_recipes(array['rcp_lg_none'], 'published', null, true, true)), 'điều hành viên cũng không đăng được bản chưa có khu vực');

-- 4. Ghi khu vực ---------------------------------------------------------------------------------------------------------------
select tests.eq((select message from public.fill_recipe_regions(array['rcp_lg_none'])), 'VN, ASEAN, EU', 'ghi đúng khu vực đang đạt');
select tests.ok((select not ok from public.fill_recipe_regions(array['rcp_lg_none'])), 'không ghi đè khu vực đã chọn');
select tests.eq((select ok from public.moderate_recipes(array['rcp_lg_none'], 'published')), true, 'có khu vực rồi thì đăng được');
select tests.throws($$select public.save_recipe_regions('rcp_lg_none', '{}')$$, 'ít nhất một khu vực', 'bản đang đăng không được bỏ trống khu vực');
select tests.throws($$select public.save_recipe_regions('rcp_lg_none', '{VN,KR}')$$, 'Gỡ xuống', 'bản đang đăng không thêm khu vực chưa được xác nhận');
select public.save_recipe_regions('rcp_lg_none', '{VN}');
-- Gỡ xuống luôn làm được, kể cả khi bản cũ chưa có khu vực
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipes set target_regions = '{}' where id = 'rcp_lg_none';
set role authenticated;
select pg_temp.act(:'mod');
select tests.eq((select ok from public.moderate_recipes(array['rcp_lg_none'], 'pending_review')), true, 'bản cũ chưa có khu vực vẫn gỡ xuống được');
select tests.ok((select not ok from public.moderate_recipes(array['rcp_lg_none'], 'published')), 'đăng lại thì phải có khu vực');
reset role;

-- 5. Không tự xác nhận cho công thức của mình ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '', false);
select pg_temp.mk('rcp_lg_mod', 'Dầu dưỡng LG chín', 'body_care', 'leave_on', '{CN}', 'ing_jojoba', 37, :'mod');
set role authenticated;
select pg_temp.act(:'mod');
select tests.throws($$select public.confirm_recipe_legal('rcp_lg_mod')$$, 'chính mình', 'điều hành viên không tự xác nhận công thức của mình');
reset role;
\o
\echo 'TẤT CẢ KIỂM THỬ (CỔNG PHÁP LÝ TRƯỚC KHI ĐĂNG) ĐẠT'
