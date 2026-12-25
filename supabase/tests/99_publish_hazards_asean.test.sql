-- Kiểm thử quy định ASEAN năm 2026: giới hạn axit kojic, genistein, daidzein; thuốc trị nấm, D4 và chất thư viện ghi là cấm không đăng được.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);

create function pg_temp.mk(p_id text, p_cat text, p_type text, p_ing text, p_pct numeric) returns void language plpgsql as $$
begin
  insert into public.recipes (id, slug, title_vi, category, product_type, contains_water, target_regions, status)
  values (p_id, replace(p_id, '_', '-'), 'Thử ' || p_id, p_cat, p_type, false, '{VN}', 'draft');
  insert into public.recipe_phases (recipe_id, code, name_vi, position) values (p_id, 'A', 'Pha A', 1);
  insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
  values (p_id, 'A', 1, 'ing_cct', 100 - p_pct), (p_id, 'A', 2, p_ing, p_pct);
end $$;
create function pg_temp.vn(p_id text, p_ing text) returns text language sql as $$
  select status || coalesce(' ' || message_vi, '') from public.legal_rows(array[p_id]) where region_code = 'VN' and ingredient_id = p_ing $$;
create function pg_temp.hz(p_id text) returns text language sql as $$
  select string_agg(code, ',' order by code) from public.recipe_hazard_errors(p_id) $$;

-- 1. Giới hạn mới của Việt Nam và ASEAN
select pg_temp.mk('rcp_a26_face',  'face_care', 'leave_on',  'ing_kojic_acid', 1);
select pg_temp.mk('rcp_a26_face2', 'face_care', 'leave_on',  'ing_kojic_acid', 1.2);
select pg_temp.mk('rcp_a26_body',  'body_care', 'leave_on',  'ing_kojic_acid', 0.5);
select pg_temp.mk('rcp_a26_soap',  'body_care', 'rinse_off', 'ing_kojic_acid', 1);
select pg_temp.mk('rcp_a26_gen',   'face_care', 'leave_on',  'ing_genistein', 0.01);
select pg_temp.mk('rcp_a26_dai',   'face_care', 'leave_on',  'ing_daidzein', 0.02);
select tests.ok(pg_temp.vn('rcp_a26_face', 'ing_kojic_acid') like 'ok %29/4/2028%', 'axit kojic 1% ở mặt: trong mức, có nhắc ngày áp dụng');
select tests.ok(pg_temp.vn('rcp_a26_face2', 'ing_kojic_acid') like 'exceeds %', 'axit kojic 1,2% ở mặt: vượt');
select tests.ok(pg_temp.vn('rcp_a26_body', 'ing_kojic_acid') like 'exceeds %0.2%dưỡng thể%', 'axit kojic 0,5% ở sữa dưỡng thể: vượt mức 0,2%');
select tests.ok(pg_temp.vn('rcp_a26_soap', 'ing_kojic_acid') like 'ok %', 'axit kojic 1% ở xà phòng: trong mức');
select tests.ok(pg_temp.vn('rcp_a26_gen', 'ing_genistein') like 'exceeds %0.007%', 'genistein 0,01%: vượt mức 0,007%');
select tests.ok(pg_temp.vn('rcp_a26_dai', 'ing_daidzein') like 'ok %', 'daidzein 0,02%: vừa đúng mức');
select tests.ok(exists (select 1 from public.validate_recipe('rcp_a26_body') where level = 'error' and code = 'regulatory_limit' and message like '%ASEAN Annex III/346%0.2%'),
  'validate_recipe chặn axit kojic 0,5% ở sữa dưỡng thể theo ASEAN');
select tests.eq((select count(*) from public.regulatory_limits where ingredient_id in ('ing_neem_leaf_extract', 'ing_neem_oil', 'ing_neem_flower_extract'))::int, 0,
  'mục Margosa chỉ nói về chiết xuất nhân hạt nên lá, hoa, dầu neem không có giới hạn');

-- 2. Chất cấm
insert into public.ingredients (id, name_vi, inci_name, functions, phase_hint, status)
values ('ing_a26_clotrimazole', 'Bột clotrimazole', 'Clotrimazole', '{active}', 'oil', 'draft');
select pg_temp.mk('rcp_a26_fungal', 'skin_care', 'leave_on', 'ing_a26_clotrimazole', 1);
select pg_temp.mk('rcp_a26_d4',     'hair_care', 'leave_on', 'ing_cyclotetrasiloxane', 5);
select pg_temp.mk('rcp_a26_hg',     'face_care', 'leave_on', 'ing_phenyl_mercuric_acetate', 0.01);
select pg_temp.mk('rcp_a26_hq',     'face_care', 'leave_on', 'ing_hydroquinone', 1);
select tests.eq(pg_temp.hz('rcp_a26_fungal'), 'hazard_antifungal', 'clotrimazole tự nhập: báo thuốc trị nấm');
select tests.eq(pg_temp.hz('rcp_a26_d4'), 'hazard_banned', 'D4: chất cấm');
select tests.eq(pg_temp.hz('rcp_a26_hg'), 'hazard_banned', 'hợp chất thuỷ ngân chưa nối với danh mục EU vẫn bị chặn');
select tests.eq(pg_temp.hz('rcp_a26_hq'), 'hazard_hydroquinone', 'hydroquinon chỉ báo một lần');
select tests.throws($$update public.recipes set status = 'published' where id = 'rcp_a26_d4'$$, 'Không thể xuất bản', 'không đăng được công thức có D4');
select tests.eq((select count(*) from public.recipes r, public.recipe_hazard_errors(r.id) where r.id not like 'rcp\_a26\_%')::int, 0, 'công thức sẵn có không bị chặn oan');

delete from public.recipes where id like 'rcp\_a26\_%';
delete from public.ingredients where id = 'ing_a26_clotrimazole';
