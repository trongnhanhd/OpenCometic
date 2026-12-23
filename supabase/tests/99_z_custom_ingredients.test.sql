-- Kiểm thử gõ tên nguyên liệu tự do (nguyên liệu tự nhập).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.my_pantry;

set role anon;
select tests.throws($$select * from public.resolve_ingredient_names(array['Glycerin'])$$, 'permission denied', 'khách không thêm được nguyên liệu');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
create temp table _r1 as select * from public.resolve_ingredient_names(array['glycerin', 'MELALEUCA ALTERNIFOLIA LEAF OIL', '  Dầu   gấc nhà ép ', '', 'Glycerin (Glycerin)']);
select tests.eq((select count(*) from _r1)::int, 4, 'bỏ qua dòng trống');
select tests.eq((select ingredient_id from _r1 where name = 'glycerin'), 'ing_glycerin', 'khớp tên tiếng Việt không phân biệt hoa thường');
select tests.eq((select ingredient_id from _r1 where name = 'MELALEUCA ALTERNIFOLIA LEAF OIL'), 'ing_tea_tree_oil', 'khớp tên INCI');
select tests.eq((select ingredient_id from _r1 where name = 'Glycerin (Glycerin)'), 'ing_glycerin', 'khớp nhãn “tên (INCI)” của danh sách');
select tests.ok((select created and ingredient_id like 'ing_u_%' from _r1 where name = 'Dầu gấc nhà ép'), 'tên chưa có tạo nguyên liệu tự nhập, gộp khoảng trắng');
select tests.eq((select status from public.ingredients where id = (select ingredient_id from _r1 where name = 'Dầu gấc nhà ép')), 'draft', 'nguyên liệu tự nhập ở trạng thái nháp');
select tests.eq((select ingredient_id from public.resolve_ingredient_names(array['dầu gấc nhà ép'])),
                (select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'gõ lại cùng tên dùng lại nguyên liệu đã tạo');
select tests.ok(not (select created from public.resolve_ingredient_names(array['Dầu gấc nhà ép'])), 'không tạo trùng');
select tests.throws($$select * from public.resolve_ingredient_names(array['x'])$$, 'từ 2 đến 120', 'tên quá ngắn');
select tests.throws($$select * from public.resolve_ingredient_names(array_fill('Tên'::text, array[61]))$$, 'tối đa 60', 'giới hạn số tên mỗi lần');
select tests.throws($$insert into public.ingredients (id, name_vi, inci_name) values ('ing_u_hack', 'Hack', 'Hack')$$, 'row-level security', 'không thêm thẳng vào thư viện');

-- Tủ nguyên liệu nhận nguyên liệu tự nhập
insert into public.my_pantry (ingredient_id) select ingredient_id from _r1 where name = 'Dầu gấc nhà ép';
select tests.eq((select count(*) from public.my_pantry)::int, 1, 'thêm nguyên liệu tự nhập vào tủ');

-- Công thức dùng nguyên liệu tự nhập: lưu và gửi duyệt được, có lưu ý
create temp table _rc as select (public.save_recipe(jsonb_build_object(
  'title_vi', 'Dầu dưỡng gấc', 'category', 'skin_care', 'product_type', 'leave_on', 'contains_water', false,
  'steps', jsonb_build_array('Trộn đều.'),
  'phases', jsonb_build_array(jsonb_build_object('code', 'A', 'name_vi', 'Pha dầu', 'items', jsonb_build_array(
    jsonb_build_object('ingredient_id', (select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'percentage', '99.5'),
    jsonb_build_object('ingredient_id', 'ing_tocopherol', 'percentage', '0.5'))))
)) ->> 'id') as id;
select tests.ok(exists (select 1 from public.validate_recipe((select id from _rc)) v where v.code = 'custom_ingredient' and v.level = 'notice' and v.message like '%Dầu gấc nhà ép%'),
                'kiểm tra công thức nhắc nguyên liệu tự nhập');
reset role;
-- Các lần gửi duyệt ở tệp trước coi như của hôm qua
update public.moderation_events set created_at = created_at - interval '1 day' where to_status = 'pending_review';
set role authenticated;
select public.set_recipe_status((select id from _rc), 'pending_review', null);
select tests.eq((select status from public.recipes where id = (select id from _rc)), 'pending_review', 'vẫn gửi duyệt được');

-- Người khác: không thấy nguyên liệu nháp của c1 khi gõ cùng tên, tạo nguyên liệu riêng
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.ok((select ingredient_id from public.resolve_ingredient_names(array['Dầu gấc nhà ép'])) <> (select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'),
                'mỗi người có nguyên liệu tự nhập riêng');
select tests.throws($$select public.review_custom_ingredient((select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'approve', 'Momordica Cochinchinensis Seed Oil')$$,
                    'Chỉ điều hành viên', 'thành viên không duyệt được');

-- Điều hành viên: không xuất bản được khi chưa duyệt; gộp vào nguyên liệu có sẵn
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select tests.throws($$select public.set_recipe_status((select id from _rc), 'published', null)$$, 'nguyên liệu tự nhập chưa duyệt', 'chặn xuất bản khi còn nguyên liệu tự nhập');
select tests.throws($$select public.review_custom_ingredient((select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'approve', 'Glycerin')$$,
                    'đã có trong thư viện', 'duyệt trùng INCI thì yêu cầu gộp');
select tests.throws($$select public.review_custom_ingredient((select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'reject', null, null, null, ' ')$$,
                    'lý do', 'từ chối cần lý do');
select public.review_custom_ingredient((select ingredient_id from _r1 where name = 'Dầu gấc nhà ép'), 'merge', null, null, 'ing_tea_tree_oil', 'Thử gộp');
reset role;
select tests.ok(not exists (select 1 from public.ingredients where id = (select ingredient_id from _r1 where name = 'Dầu gấc nhà ép')), 'gộp xoá nguyên liệu tự nhập');
select tests.ok(exists (select 1 from public.recipe_items where recipe_id = (select id from _rc) and ingredient_id = 'ing_tea_tree_oil'), 'gộp đổi nguyên liệu trong công thức');
select tests.ok(exists (select 1 from public.my_pantry where user_id = '00000000-0000-0000-0000-0000000000c1' and ingredient_id = 'ing_tea_tree_oil'), 'gộp đổi nguyên liệu trong tủ');
select tests.ok(not exists (select 1 from public.validate_recipe((select id from _rc)) v where v.code = 'custom_ingredient'), 'hết lưu ý sau khi gộp');

-- Duyệt nguyên liệu của c2: thành nguyên liệu trong thư viện
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.review_custom_ingredient((select id from public.ingredients where created_by = '00000000-0000-0000-0000-0000000000c2' and status = 'draft' limit 1),
                                       'approve', 'Momordica Cochinchinensis Seed Oil', 'Dầu gấc', null, null);
reset role;
select tests.ok(exists (select 1 from public.ingredients where inci_name = 'Momordica Cochinchinensis Seed Oil' and name_vi = 'Dầu gấc' and status = 'approved'), 'duyệt đưa nguyên liệu vào thư viện');

-- Dọn dẹp
reset role;
select set_config('request.jwt.claims', '', false);
delete from public.my_pantry;
delete from public.recipes where id = (select id from _rc);
delete from public.ingredients where created_by is not null;

\o
select 'TẤT CẢ KIỂM THỬ (NGUYÊN LIỆU TỰ NHẬP) ĐẠT';
