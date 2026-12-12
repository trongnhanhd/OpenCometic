-- Kiểm thử chặn xuất bản khi công thức có mục "Cấm" (chất cấm, phối hợp tạo chất cấm, vượt giới hạn cộng dồn).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);

select tests.eq(public.hazard_key('Cetearyl Alcohol (and) Cetearyl Glucoside'), 'cetearylalcoholandcetearylglucoside', 'khoá tên giống lib/hazards.ts');
select tests.ok(public.hazard_is_amine('TEA-LAURYL SULFATE', 'tealaurylsulfate') and public.hazard_is_amine('Cocamide DEA', 'cocamidedea')
  and public.hazard_is_amine('Triethanolamine', 'triethanolamine') and public.hazard_is_amine('Stearamidopropyl Dimethylamine', 'stearamidopropyldimethylamine'),
  'nhận diện amin, alkanolamin');
select tests.ok(not public.hazard_is_amine('Green Tea Extract', 'greenteaextract') and not public.hazard_is_amine('Tea Tree Oil', 'teatreeoil')
  and not public.hazard_is_amine('Cocamidopropyl Betaine', 'cocamidopropylbetaine'), 'không nhận nhầm trà, tràm trà, betaine');
select tests.eq((select count(*) from public.hazard_sum_rules)::int, 11, '11 nhóm giới hạn cộng dồn');

-- Mọi công thức mẫu đều không có mục "Cấm"
select tests.eq((select count(*) from public.recipes r, public.recipe_hazard_errors(r.id))::int, 0, 'công thức mẫu không có mục cấm');

-- Công thức thử
insert into public.ingredients (id, name_vi, inci_name, status) values
  ('ing_zz_tea', 'TEA', 'Triethanolamine', 'approved'),
  ('ing_zz_nitrite', 'Natri nitrit', 'Sodium Nitrite', 'approved'),
  ('ing_zz_hq', 'Hydroquinon', 'Hydroquinone', 'approved'),
  ('ing_zz_retinyl_palm', 'Retinyl palmitate', 'Retinyl Palmitate', 'approved');
insert into public.recipes (id, slug, title_vi, category, product_type, status)
  values ('rcp_zz_hazard', 'zz-hazard', 'Thử chất cấm', 'skin_care', 'leave_on', 'draft');
insert into public.recipe_phases (recipe_id, code, name_vi) values ('rcp_zz_hazard', 'A', 'Pha A');
insert into public.recipe_items (recipe_id, phase_code, ingredient_id, percentage) values
  ('rcp_zz_hazard', 'A', 'ing_aqua', 98.5), ('rcp_zz_hazard', 'A', 'ing_zz_tea', 1), ('rcp_zz_hazard', 'A', 'ing_zz_nitrite', 0.1),
  ('rcp_zz_hazard', 'A', 'ing_retinol', 0.2), ('rcp_zz_hazard', 'A', 'ing_zz_retinyl_palm', 0.2);

select tests.ok(exists (select 1 from public.recipe_hazard_errors('rcp_zz_hazard') where code = 'hazard_nitrosamine'), 'TEA cùng natri nitrit: cấm');
select tests.ok(exists (select 1 from public.recipe_hazard_errors('rcp_zz_hazard') where code = 'hazard_sum_retinoids'), 'retinol + retinyl palmitate 0,309% RE: vượt mức');
select tests.ok(exists (select 1 from public.validate_recipe('rcp_zz_hazard') where level = 'error' and code like 'hazard_%'), 'validate_recipe báo lỗi chất cấm');
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_zz_hazard'$$, 'Không thể xuất bản', 'không xuất bản được công thức có mục cấm');

update public.recipe_items set ingredient_id = 'ing_zz_hq' where recipe_id = 'rcp_zz_hazard' and ingredient_id = 'ing_zz_nitrite';
select tests.ok(not exists (select 1 from public.recipe_hazard_errors('rcp_zz_hazard') where code = 'hazard_nitrosamine'), 'bỏ nitrit thì hết cảnh báo nitrosamin');
select tests.ok(exists (select 1 from public.recipe_hazard_errors('rcp_zz_hazard') where code = 'hazard_hydroquinone'), 'hydroquinon: cấm');

update public.recipe_items set ingredient_id = 'ing_aqua', percentage = 0.1 where recipe_id = 'rcp_zz_hazard' and ingredient_id = 'ing_zz_hq';
update public.recipe_items set percentage = 0.05 where recipe_id = 'rcp_zz_hazard' and ingredient_id = 'ing_zz_retinyl_palm';
select tests.eq((select count(*) from public.recipe_hazard_errors('rcp_zz_hazard'))::int, 0, 'retinoid 0,227% RE và không có chất cấm: hết lỗi');

-- Quyền: người dùng không gọi trực tiếp hàm lõi
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws($$select * from public.recipe_hazard_errors('rcp_zz_hazard')$$, 'permission', 'khách không gọi hàm lõi');
select tests.ok((select count(*) from public.hazard_sum_rules) = 11, 'khách đọc được bảng quy tắc');

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.recipes where id = 'rcp_zz_hazard';
delete from public.ingredients where id like 'ing_zz_%';
