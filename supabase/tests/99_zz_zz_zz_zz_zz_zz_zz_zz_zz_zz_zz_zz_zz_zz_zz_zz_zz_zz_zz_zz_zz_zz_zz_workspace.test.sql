-- Kiểm thử bàn làm việc: hồ sơ chuyên gia, yêu cầu của khách, đề xuất, chọn, bàn giao, và ai thấy được gì.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
create function pg_temp.lead(p_email text, p_more jsonb default '{}') returns uuid language sql as
  $$select public.save_campaign_lead('khoa-phieu-0123456789abcdef0123456789', '{"segment":"spa_brand","answers":{"sp":"kem"},"formula":"kem-duong-am-mong-nhe","name":"Hoa","phone":"0912345678","contact_ok":true,"wording":"Tôi đồng ý lưu thông tin này"}'::jsonb || jsonb_build_object('email', p_email) || p_more)$$;
create function pg_temp.maker(p_more jsonb default '{}') returns text language sql as
  $$select public.save_maker_profile('{"name":"Lab Sen","field":"da-mat","years":"2-5","standard":"lab","intro":"Chuyên công thức kem dưỡng cho da nhạy cảm","link":"","phone":"0987654321"}'::jsonb || p_more)$$;
grant execute on function pg_temp.la(text), pg_temp.lead(text, jsonb), pg_temp.maker(jsonb) to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, m, '{"display_name":"Người thử"}' from (values ('9a01', 'bv-admin@test.vn'), ('9b01', 'bv-khach@test.vn'), ('9c01', 'bv-lab@test.vn'), ('9d01', 'bv-xuong@test.vn'), ('9e01', 'bv-la@test.vn')) v(n, m);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f9a01';
select public.set_email_outbox_key('khoa-phieu-0123456789abcdef0123456789');
delete from public.campaign_leads;
delete from public.maker_profiles;
delete from public.formula_orders;

-- Khách vãng lai không gọi được gì
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws($$select public.workspace()$$, 'permission denied', 'khách vãng lai không mở được bàn làm việc');
select tests.throws($$select public.send_formula_order('Tôi cần một công thức kem dưỡng')$$, 'permission denied', 'khách vãng lai không gửi được yêu cầu');
select tests.throws($$select * from public.formula_orders$$, 'permission denied', 'khách vãng lai không đọc được yêu cầu');
-- Nhóm chuyên gia trong phễu: không có công thức, nhưng phải có số Zalo
select pg_temp.lead('bv-khach@test.vn');
select pg_temp.lead('bv-lab@test.vn', '{"segment":"maker","formula":null}');
select tests.throws($$select pg_temp.lead('bv-la@test.vn', '{"segment":"maker","formula":null,"phone":""}')$$, 'campaign_leads_maker_check', 'chuyên gia phải để lại số Zalo');
select tests.throws($$select pg_temp.lead('bv-la@test.vn', '{"formula":null}')$$, 'campaign_leads_maker_check', 'nhóm khách phải có công thức');

-- Chuyên gia gửi hồ sơ, chưa xác nhận thì chưa thấy yêu cầu
set local role authenticated;
select pg_temp.la('9b01');
select tests.throws($$select public.send_formula_order('Tôi cần một công thức kem dưỡng')$$, 'trả lời vài câu', 'chưa đăng ký ở phễu thì chưa gửi được yêu cầu');
select public.claim_campaign_leads();
select tests.throws($$select public.send_formula_order('ngắn quá')$$, '20 đến 800', 'mô tả quá ngắn');
select public.send_formula_order('  Tôi cần kem dưỡng cho Spa, bán hũ 50 g  ');
select tests.throws($$select public.send_formula_order('Tôi cần thêm một công thức nữa')$$, 'đang có một yêu cầu', 'mỗi lúc một yêu cầu');
select tests.eq((select note || '|' || segment || '|' || formula from public.formula_orders), 'Tôi cần kem dưỡng cho Spa, bán hũ 50 g|spa_brand|kem-duong-am-mong-nhe', 'yêu cầu lấy nhóm và công thức từ lần đăng ký gần nhất');
select tests.throws($$insert into public.formula_orders (user_id, segment, note) values (auth.uid(), 'learner', 'Ghi thẳng vào bảng không được')$$, 'permission denied', 'không ghi thẳng vào bảng');
select tests.throws($$select public.review_maker(auth.uid(), 'approved')$$, 'Chỉ quản trị viên', 'không tự xác nhận được');
select pg_temp.la('9c01');
select tests.eq(public.workspace() -> 'maker', 'null'::jsonb, 'chưa có hồ sơ');
select tests.throws($$select pg_temp.maker('{"standard":"iso-tu-phong"}')$$, 'maker_profiles_standard_check', 'tiêu chuẩn lạ bị từ chối');
select tests.throws($$select pg_temp.maker('{"link":"javascript:alert(1)"}')$$, 'maker_profiles_link_check', 'liên kết lạ bị từ chối');
select tests.eq(pg_temp.maker(), 'pending', 'hồ sơ mới chờ xác nhận');
select tests.eq(jsonb_array_length(public.workspace() -> 'board'), 0, 'chưa xác nhận thì chưa thấy yêu cầu');
select tests.throws($$select public.send_proposal((select id from public.formula_orders limit 1), 'Tôi làm được công thức này trong một tuần')$$, 'chưa được xác nhận', 'chưa xác nhận thì chưa gửi được đề xuất');
select tests.throws($$update public.maker_profiles set status = 'approved'$$, 'permission denied', 'không tự đổi tình trạng được');

-- Quản trị viên xác nhận
select pg_temp.la('9a01');
select tests.throws($$select public.review_maker('00000000-0000-0000-0000-0000000f9c01', 'declined')$$, 'ghi lý do', 'chưa xác nhận thì phải nói lý do');
select public.review_maker('00000000-0000-0000-0000-0000000f9c01', 'approved');
select tests.eq((select count(*) from public.maker_profiles where status = 'approved'), 1::bigint, 'quản trị viên đọc được hồ sơ');
select pg_temp.la('9d01');
select pg_temp.maker('{"name":"Xưởng Mây","standard":"cgmp","years":"tren-5"}');
select pg_temp.la('9a01');
select public.review_maker('00000000-0000-0000-0000-0000000f9d01', 'approved');

-- Chuyên gia thấy yêu cầu mà không thấy người gửi
select pg_temp.la('9c01');
select tests.eq((select array_agg(k order by k) from jsonb_object_keys(public.workspace() -> 'board' -> 0) k), array['answers', 'created_at', 'formula', 'id', 'note', 'proposals', 'segment'], 'bảng yêu cầu không kèm danh tính');
select tests.eq((select count(*) from public.formula_orders), 0::bigint, 'không đọc thẳng được yêu cầu của người khác');
create temp table bv_ids on commit drop as select (public.workspace() -> 'board' -> 0 ->> 'id')::uuid as o;
grant select on bv_ids to authenticated;
select tests.throws($$select public.send_proposal((select o from bv_ids), 'ngắn')$$, '20 đến 1500', 'đề xuất quá ngắn');
select tests.throws($$select public.send_proposal((select o from bv_ids), 'Tôi làm được công thức này trong một tuần', -1)$$, 'Giá chưa đúng', 'giá âm');
select public.send_proposal((select o from bv_ids), 'Tôi làm được công thức này trong một tuần', 3000000, 7);
select public.send_proposal((select o from bv_ids), 'Tôi làm được công thức này trong hai tuần', 2500000, 14);
select tests.eq(jsonb_build_array(jsonb_array_length(public.workspace() -> 'board'), public.workspace() -> 'sent' -> 0 -> 'price_vnd', public.workspace() -> 'sent' -> 0 -> 'client'), '[0, 2500000, null]'::jsonb, 'gửi lại là sửa đề xuất cũ; chưa được chọn thì chưa thấy khách');
select pg_temp.la('9d01');
select public.send_proposal((select o from bv_ids), 'Xưởng nhận làm công thức và gia công số lượng nhỏ');
select pg_temp.la('9e01');
select tests.eq(public.workspace() -> 'orders', '[]'::jsonb, 'người ngoài không thấy yêu cầu');
select tests.eq((select jsonb_agg(m ->> 'name') from jsonb_array_elements(public.workspace() -> 'makers') m), '["Xưởng Mây", "Lab Sen"]'::jsonb, 'nơi có CGMP đứng trước');
select tests.eq(public.workspace()::text ~ '0987654321', false, 'số Zalo của chuyên gia không lộ ra danh sách');

-- Khách xem đề xuất miễn phí, chọn thì cần gói Pro
select pg_temp.la('9b01');
select tests.eq((select array_agg(p -> 'maker' ->> 'name' || coalesce(p -> 'maker' ->> 'phone', '')) from jsonb_array_elements(public.workspace() -> 'orders' -> 0 -> 'proposals') p), array['Lab Sen', 'Xưởng Mây'], 'khách thấy đủ đề xuất, chưa thấy số Zalo');
create temp table bv_p on commit drop as select (p ->> 'id')::uuid as id, p -> 'maker' ->> 'name' as name from jsonb_array_elements(public.workspace() -> 'orders' -> 0 -> 'proposals') p;
grant select on bv_p to authenticated;
select tests.throws($$select public.answer_proposal((select id from bv_p where name = 'Lab Sen'), true)$$, 'gói Pro', 'gói miễn phí chưa chọn được');
select pg_temp.la('9e01');
select tests.throws($$select public.answer_proposal((select id from bv_p where name = 'Lab Sen'), true)$$, 'Không tìm thấy', 'người khác không trả lời thay được');
select tests.throws($$select public.close_formula_order((select o from bv_ids))$$, 'đã đóng', 'người khác không đóng được');
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set premium_until = now() + interval '1 day' where id = '00000000-0000-0000-0000-0000000f9b01';
set local role authenticated;
select pg_temp.la('9b01');
select tests.throws($$select public.answer_proposal((select id from bv_p where name = 'Lab Sen'), true, '123')$$, '10 chữ số', 'số Zalo sai');
select tests.throws($$select public.deliver_formula((select id from bv_p where name = 'Lab Sen'), 'x')$$, 'chưa chọn', 'khách không tự bàn giao được');
select public.answer_proposal((select id from bv_p where name = 'Lab Sen'), true, '0912345678');
select tests.throws($$select public.answer_proposal((select id from bv_p where name = 'Xưởng Mây'), true)$$, 'không còn chờ', 'đã chọn một thì không chọn thêm');
select tests.eq((select jsonb_agg(jsonb_build_array(p -> 'status', p -> 'maker' -> 'phone') order by p ->> 'status') from jsonb_array_elements(public.workspace() -> 'orders' -> 0 -> 'proposals') p), '[["accepted", "0987654321"], ["declined", null]]'::jsonb, 'chọn rồi mới thấy số Zalo của người được chọn');
select tests.eq(public.workspace() -> 'orders' -> 0 ->> 'status', 'matched', 'yêu cầu đã ghép');

-- Bàn giao: chỉ công thức do mình soạn, chép lại nên bản gốc mất thì khách vẫn còn
select pg_temp.la('9c01');
select tests.eq(public.workspace() -> 'sent' -> 0 -> 'client', '{"name": "Người thử", "email": "bv-khach@test.vn", "phone": "0912345678"}'::jsonb, 'được chọn thì thấy cách liên hệ của khách');
select tests.throws($$select public.deliver_formula((select id from bv_p where name = 'Lab Sen'), (select id from public.recipes where author_id is distinct from auth.uid() limit 1))$$, 'do bạn soạn', 'không giao công thức của người khác');
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status) values ('rcp_bv_r1', 'bv-r1', 'Kem Sen cho Spa', 'face_care', 'leave_on', '00000000-0000-0000-0000-0000000f9c01', 'draft');
insert into public.recipe_phases (recipe_id, code, name_vi, position) values ('rcp_bv_r1', 'A', 'Pha nước', 1);
set local role authenticated;
select pg_temp.la('9c01');
select tests.throws($$select public.deliver_formula((select id from bv_p where name = 'Lab Sen'), 'rcp_bv_r1')$$, 'chưa có nguyên liệu', 'công thức trống không giao được');
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage) values ('rcp_bv_r1', 'A', 1, 'ing_aqua', 100);
insert into public.recipe_steps (recipe_id, step_no, text_vi) values ('rcp_bv_r1', 1, 'Khuấy đều');
set local role authenticated;
select pg_temp.la('9c01');
select public.deliver_formula((select id from bv_p where name = 'Lab Sen'), 'rcp_bv_r1');
select pg_temp.la('9b01');
select tests.eq((select ((p -> 'delivery') - 'items'::text) || jsonb_build_object('n', jsonb_array_length(p -> 'delivery' -> 'items'), 'phase', p -> 'delivery' -> 'items' -> 0 -> 'phase') from jsonb_array_elements(public.workspace() -> 'orders' -> 0 -> 'proposals') p where p ->> 'status' = 'accepted'),
  '{"title": "Kem Sen cho Spa", "by": "Lab Sen", "type": "leave_on", "steps": ["Khuấy đều"], "n": 1, "phase": "Pha nước"}'::jsonb, 'khách nhận đủ công thức');

reset role;
select set_config('request.jwt.claims', '', true);
select tests.eq((select array_agg(template order by template) from public.email_outbox where user_id in ('00000000-0000-0000-0000-0000000f9b01', '00000000-0000-0000-0000-0000000f9c01')), array['formula_delivered', 'proposal_accepted', 'proposal_new', 'proposal_new'], 'mỗi việc một thư, sửa đề xuất thì không gửi lại');
select tests.eq((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-0000000f9a01' and link like '/admin/chien-dich#%'), 3::bigint, 'quản trị viên được báo hai hồ sơ và một yêu cầu');
delete from public.recipes where id = 'rcp_bv_r1';
delete from auth.users where id = '00000000-0000-0000-0000-0000000f9c01';
set local role authenticated;
select pg_temp.la('9b01');
select tests.eq((select jsonb_agg(jsonb_build_array(p -> 'maker', p -> 'delivery' -> 'by')) from jsonb_array_elements(public.workspace() -> 'orders' -> 0 -> 'proposals') p where p ->> 'status' = 'accepted'), '[[null, "Lab Sen"]]'::jsonb, 'chuyên gia xoá tài khoản thì khách vẫn giữ công thức');

-- Hồ sơ: đổi điều đã đối chiếu thì xem lại, đổi lời giới thiệu thì không; tạm dừng thì không tự mở lại
select pg_temp.la('9d01');
select tests.eq(pg_temp.maker('{"name":"Xưởng Mây","standard":"cgmp","years":"tren-5","intro":"Nhận gia công kem và sữa rửa mặt số lượng nhỏ"}'), 'approved', 'đổi lời giới thiệu vẫn còn hiệu lực');
select tests.eq(pg_temp.maker('{"name":"Xưởng Mây Mới","standard":"cgmp","years":"tren-5"}'), 'pending', 'đổi tên thì chờ xác nhận lại');
select pg_temp.la('9a01');
select public.review_maker('00000000-0000-0000-0000-0000000f9d01', 'paused', 'Chờ giấy chứng nhận mới');
select pg_temp.la('9d01');
select tests.eq(pg_temp.maker(), 'paused', 'đang tạm dừng thì không tự mở lại được');
-- Khách xoá tài khoản là mất yêu cầu và đề xuất
reset role;
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = '00000000-0000-0000-0000-0000000f9b01';
select tests.eq((select count(*) from public.formula_orders) + (select count(*) from public.order_proposals), 0::bigint, 'xoá tài khoản là xoá yêu cầu');
rollback;
\o
\echo 'ok workspace'
