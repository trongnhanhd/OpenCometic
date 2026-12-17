-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.14.0): 6 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_sodium_metabisulfite', 'Natri metabisulfit', 'Sodium metabisulfite', 'Sodium Metabisulfite', false, array['Sodium Metabisulfite']::text[], array['antioxidant', 'preservative']::text[], 'water', 0.05, 0.3, '{}'::text[], 'Phụ lục V/9 EU (sulfit vô cơ): tối đa 0,2% tính theo SO2 tự do (khoảng 0,3% natri metabisulfit). Có mùi lưu huỳnh; người hen nhạy sulfit cần lưu ý.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_benzalkonium_chloride', 'Benzalkonium clorua (BAC)', 'Benzalkonium chloride', 'Benzalkonium Chloride', false, array['Benzalkonium Chloride']::text[], array['preservative', 'conditioning']::text[], 'water', 0.05, 0.1, '{}'::text[], 'Phụ lục V/54 EU: chất bảo quản tối đa 0,1%. Phụ lục III/65: dầu gội, dầu xả rửa trôi tối đa 3%. Tránh mắt; kỵ chất hoạt động bề mặt anion.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_formic_acid', 'Axit formic', 'Formic acid', 'Formic Acid', false, array['Formic Acid']::text[], array['ph_adjuster', 'preservative']::text[], 'water', 0.01, 0.5, '{}'::text[], 'Chất bảo quản Phụ lục V/14: tối đa 0,5% tính theo axit. Ăn mòn ở dạng đậm đặc.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_sodium_methylparaben', 'Natri methylparaben', 'Sodium methylparaben', 'Sodium Methylparaben', false, array['Sodium Methylparaben']::text[], array['preservative']::text[], 'water', 0.1, 0.4, '{}'::text[], 'Chất bảo quản Phụ lục V/12: tối đa 0,4% tính theo axit cho một ester; tổng paraben 0,8%. Dạng muối tan nước nhưng làm tăng pH.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_oxybenzone', 'Oxybenzone (benzophenone-3)', 'Oxybenzone', 'Benzophenone-3', false, array['Benzophenone-3']::text[], array['active']::text[], 'oil', 0.5, 6, '{}'::text[], 'Phụ lục VI/4 EU (Quy định 2022/1176): sản phẩm mặt, tay, môi tối đa 6% (trừ dạng xịt); sản phẩm cơ thể 2,2%; 0,5% khi chỉ dùng để bảo vệ sản phẩm. Có thể gây dị ứng ánh sáng.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_drometrizole_trisiloxane', 'Drometrizole trisiloxane (Mexoryl XL)', 'Drometrizole trisiloxane', 'Drometrizole Trisiloxane', false, array['Drometrizole Trisiloxane']::text[], array['active']::text[], 'oil', 1, 15, '{}'::text[], 'Phụ lục VI/16 EU: tối đa 15%. Lọc UVA và UVB, tan trong dầu.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_sodium_metabisulfite', 'ing_sodium_metabisulfite', 'EU', 'Annex V/9', 'all', 0.2, 'as_acid', 0.674, 'Tính theo SO2 tự do.', 'src_eu_annex_v', null),
  ('lim_bac_leave', 'ing_benzalkonium_chloride', 'EU', 'Annex V/54', 'leave_on', 0.1, 'as_is', 1.0, null, 'src_eu_annex_v', null),
  ('lim_bac_rinse', 'ing_benzalkonium_chloride', 'EU', 'Annex III/65', 'rinse_off', 3.0, 'as_is', 1.0, 'Dầu gội, dầu xả rửa trôi; sản phẩm rửa trôi khác 0,1% (chất bảo quản).', 'src_eu_annex_iii', null),
  ('lim_formic_acid', 'ing_formic_acid', 'EU', 'Annex V/14', 'all', 0.5, 'as_is', 1.0, 'Tính theo axit.', 'src_eu_annex_v', null),
  ('lim_sodium_methylparaben', 'ing_sodium_methylparaben', 'EU', 'Annex V/12', 'all', 0.4, 'as_acid', 0.793, 'Một ester; tổng các paraben 0,8%.', 'src_eu_annex_v', null),
  ('lim_sodium_metabisulfite_asean', 'ing_sodium_metabisulfite', 'ASEAN', 'Annex VI', 'all', 0.2, 'as_acid', 0.674, 'Tính theo SO2 tự do.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_bac_leave_asean', 'ing_benzalkonium_chloride', 'ASEAN', 'Annex VI', 'leave_on', 0.1, 'as_is', 1.0, null, 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_bac_rinse_asean', 'ing_benzalkonium_chloride', 'ASEAN', 'Annex VI', 'rinse_off', 3.0, 'as_is', 1.0, 'Dầu gội, dầu xả rửa trôi; sản phẩm rửa trôi khác 0,1% (chất bảo quản).', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_formic_acid_asean', 'ing_formic_acid', 'ASEAN', 'Annex VI', 'all', 0.5, 'as_is', 1.0, 'Tính theo axit.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_sodium_methylparaben_asean', 'ing_sodium_methylparaben', 'ASEAN', 'Annex VI', 'all', 0.4, 'as_acid', 0.793, 'Một ester; tổng các paraben 0,8%.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_oxybenzone', 'ing_oxybenzone', 'EU', 'Annex VI/4', 'all', 6.0, 'as_is', 1.0, 'Sản phẩm mặt, tay, môi (trừ xịt); sản phẩm cơ thể 2,2%; 0,5% khi chỉ để bảo vệ sản phẩm.', 'src_eu_annex_vi', null),
  ('lim_drometrizole_trisiloxane', 'ing_drometrizole_trisiloxane', 'EU', 'Annex VI/16', 'all', 15.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null)
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_sodium_metabisulfite', 'ingredient', 'ing_sodium_metabisulfite', 'warning', 'allergy', 'Natri metabisulfit: tối đa 0,2% tính theo SO2 (khoảng 0,3%); có thể gây phản ứng ở người hen nhạy sulfit.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_benzalkonium_chloride', 'ingredient', 'ing_benzalkonium_chloride', 'warning', 'dosage', 'Benzalkonium clorua: chất bảo quản tối đa 0,1%; dầu gội, dầu xả rửa trôi tối đa 3%. Gây kích ứng mắt mạnh; không phối với chất hoạt động bề mặt anion.', array['src_eu_annex_v', 'src_eu_annex_iii']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_formic_acid', 'ingredient', 'ing_formic_acid', 'warning', 'handling', 'Axit formic: tối đa 0,5% trong sản phẩm; dạng đậm đặc gây bỏng, đeo găng và kính khi pha.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_sodium_methylparaben', 'ingredient', 'ing_sodium_methylparaben', 'warning', 'legal', 'Natri methylparaben: tối đa 0,4% tính theo axit; tổng các paraben 0,8%.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_oxybenzone', 'ingredient', 'ing_oxybenzone', 'danger', 'usage', 'Oxybenzone: chất lọc UV theo Phụ lục VI EU (mặt, tay, môi 6%; cơ thể 2,2%); có thể gây dị ứng ánh sáng. Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_drometrizole_trisiloxane', 'ingredient', 'ing_drometrizole_trisiloxane', 'danger', 'usage', 'Drometrizole trisiloxane: chất lọc UV theo Phụ lục VI EU (tối đa 15%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_sodium_metabisulfite', 'Chất chống oxy hoá, bảo quản', null, null, null, 'Pha nước.', '{}'::text[], null, 'Có thể gây phản ứng ở người nhạy cảm sulfit.', null, 'EU: khi làm chất bảo quản tối đa 0,2% tính theo SO2 tự do (khoảng 0,3% Na2S2O5).', '{}'::text[]),
  ('ing_benzalkonium_chloride', 'Chất bảo quản, kháng khuẩn (cation)', null, null, null, 'Pha nước.', '{}'::text[], null, 'Tránh tiếp xúc mắt; kỵ chất hoạt động bề mặt anion.', null, 'EU: tối đa 0,1% khi làm chất bảo quản; 3% trong dầu gội, xả rửa trôi.', '{}'::text[]),
  ('ing_formic_acid', 'Chỉnh pH, bảo quản', null, null, null, 'Pha loãng, thêm cuối.', '{}'::text[], null, 'Ăn mòn ở dạng đặc.', null, 'EU: tối đa 0,5% (tính theo axit) khi làm chất bảo quản.', '{}'::text[]),
  ('ing_sodium_methylparaben', 'Chất bảo quản (paraben dạng muối)', null, null, null, 'Pha nước.', '{}'::text[], null, 'Muối kiềm làm tăng pH.', null, 'EU: 0,4% (tính theo axit) cho một ester, tổng 0,8%.', '{}'::text[]),
  ('ing_oxybenzone', 'Chất lọc UV (oxybenzone)', null, null, null, 'Pha dầu.', '{}'::text[], null, 'Phải ghi "Contains benzophenone-3" trên nhãn; nhiều thị trường hạn chế vì lo ngại môi trường.', null, 'EU: 6% sản phẩm mặt, tay, môi; 2,2% sản phẩm toàn thân; 0,5% các sản phẩm khác.', '{}'::text[]),
  ('ing_drometrizole_trisiloxane', 'Chất lọc UV (UVA/UVB)', null, null, null, 'Pha dầu.', '{}'::text[], null, null, null, 'EU: tối đa 15%.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_sodium_metabisulfite', '{}'::text[], null, null),
  ('ing_benzalkonium_chloride', '{irritant_active}'::text[], null, null),
  ('ing_formic_acid', '{}'::text[], null, null),
  ('ing_sodium_methylparaben', '{}'::text[], null, null),
  ('ing_oxybenzone', '{}'::text[], null, null),
  ('ing_drometrizole_trisiloxane', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'benzalkoniumchloride',
  'benzophenone3',
  'drometrizoletrisiloxane',
  'formicacid',
  'sodiummetabisulfite',
  'sodiummethylparaben'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.14.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_sodium_metabisulfite', 'wrn_i_benzalkonium_chloride', 'wrn_i_formic_acid', 'wrn_i_sodium_methylparaben', 'wrn_i_oxybenzone', 'wrn_i_drometrizole_trisiloxane')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.14.0.' from upd;
