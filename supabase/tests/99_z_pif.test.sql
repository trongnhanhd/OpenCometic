-- Kiểm thử hồ sơ PIF: chỉ gói Pro lập được, đúng phạm vi giấy phép, chỉ chủ hồ sơ đọc (kể cả điều hành viên không đọc),
-- bản chụp không sửa được, không thành 'ready' khi thiếu đánh giá an toàn đã ký.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.pif_dossiers;
update public.profiles set premium_until = null where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');
select id as open_id from public.recipes where visibility = 'public' and status = 'published' and license = 'CC-BY-SA-4.0'
   and coalesce(author_id::text, '') <> '00000000-0000-0000-0000-0000000000c1' order by id limit 1 \gset
delete from public.recipes where slug = 'pif-test-pro';
insert into public.recipes (slug, title_vi, category, product_type, status, visibility, license)
select 'pif-test-pro', 'Công thức Pro thử', category, product_type, 'published', 'premium', 'PREMIUM-MEMBERS' from public.recipes where id = :'open_id';
select id as pro_id from public.recipes where slug = 'pif-test-pro' \gset
insert into public.recipe_phases (recipe_id, code, name_vi) values (:'pro_id', 'A', 'Pha nước');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values (:'pro_id', 'A', 'ing_aqua', 100);

-- Gói miễn phí: không lập được
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$select public.create_pif_dossier(%L)$$, :'open_id'), 'gói Pro', 'gói miễn phí không lập hồ sơ');
select tests.ok(public.pif_snapshot(:'open_id') -> 'items' <> '[]'::jsonb, 'gói miễn phí vẫn xem được bản chụp để kiểm tra mức sẵn sàng');

reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$select public.create_pif_dossier(%L)$$, :'pro_id'), 'giấy phép thương mại', 'công thức Pro cần giấy phép thương mại');
select public.create_pif_dossier(:'open_id') as dossier \gset
select tests.eq((select count(*) from public.pif_dossiers)::int, 1, 'gói Pro lập hồ sơ cho công thức mở');
select tests.eq((select count(*) from public.pif_materials where dossier_id = :'dossier')::int,
                (select count(distinct ingredient_id) from public.recipe_items where recipe_id = :'open_id')::int, 'mỗi nguyên liệu một dòng thẻ II');
select tests.ok((select snapshot -> 'recipe' ->> 'id' from public.pif_dossiers) = :'open_id', 'bản chụp ghi đúng công thức');
select tests.throws($$insert into public.pif_dossiers (recipe_version, snapshot, template_ref) values (1, '{}', 'x')$$, 'permission denied', 'không chèn thẳng, chỉ qua hàm lập hồ sơ');
select tests.throws($$update public.pif_dossiers set snapshot = '{}'$$, 'bản chụp', 'không sửa được bản chụp');
update public.pif_dossiers set brand = 'Thử', responsible = '{"name":"Công ty Thử"}';
select tests.eq((select brand from public.pif_dossiers), 'Thử', 'chủ hồ sơ sửa được phần hành chính');
update public.pif_dossiers set benefits_vi = 'Dưỡng ẩm', usage_vi = 'Thoa sáng tối';
select tests.eq((select benefits_vi || '/' || usage_vi from public.pif_dossiers), 'Dưỡng ẩm/Thoa sáng tối', 'ghi được công dụng và cách dùng của nhãn trong hồ sơ');
select tests.throws($$update public.pif_dossiers set usage_vi = repeat('a', 1001)$$, 'check', 'cách dùng tối đa 1000 ký tự');
update public.pif_materials set lot_no = 'L01', coa_path = 'x/coa.pdf' where dossier_id = :'dossier';
insert into public.pif_tests (dossier_id, kind, lab_name, tested_on, results) values (:'dossier', 'heavy_metal', 'Phòng thử', current_date, '{"pb": 0.8}');
select tests.throws($$insert into public.pif_tests (dossier_id, kind, tested_on) select id, 'micro', current_date + 1 from public.pif_dossiers$$, 'check', 'ngày kiểm nghiệm không ở tương lai');
select tests.throws($$update public.pif_dossiers set status = 'ready'$$, 'đánh giá an toàn', 'thiếu báo cáo đã ký thì không sẵn sàng');
update public.pif_dossiers set safety_report_path = 'x/sa.pdf', assessor_name = 'Người đánh giá';
select tests.throws($$update public.pif_dossiers set status = 'ready'$$, 'đánh giá an toàn', 'thiếu lý lịch và ngày ký thì vẫn không sẵn sàng');
update public.pif_dossiers set assessor_cv_path = 'x/cv.pdf', safety_signed_on = current_date, status = 'ready';
select tests.eq((select status from public.pif_dossiers), 'ready', 'đủ báo cáo đã ký thì chuyển sẵn sàng');

-- Mẻ của người khác không gắn được
reset role;
select set_config('request.jwt.claims', '', false);
insert into public.recipe_makes (recipe_id, user_id, batch_g, note) values (:'open_id', '00000000-0000-0000-0000-0000000000c2', 100, 'pif-test');
select id as other_make from public.recipe_makes where note = 'pif-test' \gset
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.throws(format($$update public.pif_dossiers set stability_make_id = %s$$, :'other_make'), 'mẻ của chính bạn', 'không gắn mẻ của người khác');

-- Người khác và điều hành viên: không thấy, không sửa, không thêm phiếu
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.pif_dossiers)::int, 0, 'người khác không thấy hồ sơ');
select tests.eq((select count(*) from public.pif_materials)::int, 0, 'người khác không thấy thẻ II');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.pif_dossiers)::int, 0, 'điều hành viên không thấy hồ sơ');
select tests.eq((select count(*) from public.pif_tests)::int, 0, 'điều hành viên không thấy phiếu kiểm nghiệm');
select tests.throws(format($$insert into public.pif_tests (dossier_id, kind) values (%L, 'micro')$$, :'dossier'), 'row-level security', 'điều hành viên không thêm phiếu vào hồ sơ người khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
update public.pif_dossiers set brand = 'Sửa trộm';
reset role;
select tests.eq((select brand from public.pif_dossiers), 'Thử', 'quản trị viên không sửa được hồ sơ người khác');

-- Hết Pro: vẫn xem, không sửa; xoá được
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
update public.pif_dossiers set brand = 'Hết hạn';
select tests.eq((select brand from public.pif_dossiers), 'Thử', 'hết Pro thì chỉ xem');
delete from public.pif_dossiers;
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.pif_tests)::int, 0, 'xoá hồ sơ thì xoá cả phiếu kiểm nghiệm');
delete from public.recipe_makes where note = 'pif-test';
delete from public.recipes where slug = 'pif-test-pro';
\o
