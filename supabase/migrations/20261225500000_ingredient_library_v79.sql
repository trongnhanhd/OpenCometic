-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.59.0): 41 nguyên liệu (polyquaternium, chất dưỡng tóc cation, polyme tạo kiểu, chất làm đặc, silicone, chất hoạt động bề mặt, nhựa sơn móng),
-- kèm cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_polyquaternium_24', 'Polyquaternium-24', 'Polyquaternium-24', 'Polyquaternium-24', false, array['Polyquaternium-24']::text[], array['conditioning']::text[], 'water', 0.1, 1.0, '{}'::text[], 'Polyme cation dưỡng da, tóc. Cellulose biến tính cation kỵ nước.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_28', 'Polyquaternium-28', 'Polyquaternium-28', 'Polyquaternium-28', false, array['Polyquaternium-28']::text[], array['conditioning', 'thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme cation tạo kiểu, dưỡng tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_46', 'Polyquaternium-46', 'Polyquaternium-46', 'Polyquaternium-46', false, array['Polyquaternium-46']::text[], array['conditioning', 'thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme cation giữ nếp tóc. Dùng trong mousse, gel tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_59', 'Polyquaternium-59', 'Polyquaternium-59', 'Polyquaternium-59', false, array['Polyquaternium-59']::text[], array['conditioning']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme cation phục hồi tóc hư tổn.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_69', 'Polyquaternium-69', 'Polyquaternium-69', 'Polyquaternium-69', false, array['Polyquaternium-69']::text[], array['conditioning', 'thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme giữ nếp chống ẩm. Giữ nếp tóc xoăn trong thời tiết ẩm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_72', 'Polyquaternium-72', 'Polyquaternium-72', 'Polyquaternium-72', false, array['Polyquaternium-72']::text[], array['conditioning']::text[], 'water', 0.1, 1.0, '{}'::text[], 'Polyme cation dưỡng tóc, dưỡng da.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyquaternium_74', 'Polyquaternium-74', 'Polyquaternium-74', 'Polyquaternium-74', false, array['Polyquaternium-74']::text[], array['conditioning']::text[], 'water', 0.1, 1.0, '{}'::text[], 'Polyme cation tăng độ dày tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_cassia_hydroxypropyltrimonium_chloride', 'Cassia hydroxypropyltrimonium clorid', 'Cassia Hydroxypropyltrimonium Chloride', 'Cassia Hydroxypropyltrimonium Chloride', false, array['Cassia Hydroxypropyltrimonium Chloride']::text[], array['conditioning']::text[], 'water', 0.1, 0.5, '{}'::text[], 'Polysaccharid cation dưỡng tóc trong dầu gội. Thay guar cation; tạo kết tủa dưỡng khi pha loãng.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_dicocoylethyl_hydroxyethylmonium_methosulfate', 'Dicocoylethyl hydroxyethylmonium methosulfat', 'Dicocoylethyl Hydroxyethylmonium Methosulfate', 'Dicocoylethyl Hydroxyethylmonium Methosulfate', false, array['Dicocoylethyl Hydroxyethylmonium Methosulfate']::text[], array['conditioning']::text[], 'oil', 0.5, 3.0, '{}'::text[], 'Esterquat dưỡng tóc phân huỷ sinh học.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_babassuamidopropalkonium_chloride', 'Babassuamidopropalkonium clorid', 'Babassuamidopropalkonium Chloride', 'Babassuamidopropalkonium Chloride', false, array['Babassuamidopropalkonium Chloride']::text[], array['conditioning']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Chất dưỡng tóc cation từ dầu babassu.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_quaternium_18', 'Quaternium-18', 'Quaternium-18', 'Quaternium-18', false, array['Quaternium-18']::text[], array['conditioning']::text[], 'oil', 0.5, 2.0, '{}'::text[], 'Chất cation chống tĩnh điện. Dùng để biến tính đất sét (hectorit).', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_bis_hydroxy_methoxy_amodimethicone', 'Bis-hydroxy/methoxy amodimethicone', 'Bis-Hydroxy/Methoxy Amodimethicone', 'Bis-Hydroxy/Methoxy Amodimethicone', false, array['Bis-Hydroxy/Methoxy Amodimethicone']::text[], array['conditioning']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Silicone amin dưỡng tóc dạng nhũ. Bám chọn lọc vùng tóc hư tổn.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_vp_dmapa_acrylates_copolymer', 'Đồng trùng hợp VP/DMAPA acrylat', 'VP/DMAPA Acrylates Copolymer', 'VP/DMAPA Acrylates Copolymer', false, array['VP/DMAPA Acrylates Copolymer']::text[], array['thickener']::text[], 'water', 1.0, 5.0, '{}'::text[], 'Polyme giữ nếp tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_vinyl_caprolactam_vp_dimethylaminoethyl_methacrylate_copolymer', 'Đồng trùng hợp vinyl caprolactam/VP/DMAEMA', 'Vinyl Caprolactam/VP/Dimethylaminoethyl Methacrylate Copolymer', 'Vinyl Caprolactam/VP/Dimethylaminoethyl Methacrylate Copolymer', false, array['Vinyl Caprolactam/VP/Dimethylaminoethyl Methacrylate Copolymer']::text[], array['thickener']::text[], 'water', 1.0, 5.0, '{}'::text[], 'Polyme giữ nếp tóc chống ẩm. Dùng trong gel, mousse.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_acrylates_hydroxyesters_acrylates_copolymer', 'Đồng trùng hợp acrylat/hydroxyester acrylat', 'Acrylates/Hydroxyesters Acrylates Copolymer', 'Acrylates/Hydroxyesters Acrylates Copolymer', false, array['Acrylates/Hydroxyesters Acrylates Copolymer']::text[], array['thickener']::text[], 'water', 1.0, 5.0, '{}'::text[], 'Polyme tạo màng giữ nếp.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_acrylates_octylacrylamide_copolymer', 'Đồng trùng hợp acrylat/octylacrylamid', 'Acrylates/Octylacrylamide Copolymer', 'Acrylates/Octylacrylamide Copolymer', false, array['Acrylates/Octylacrylamide Copolymer']::text[], array['thickener']::text[], 'cool_down', 1.0, 5.0, '{}'::text[], 'Polyme tạo màng chịu nước. Dùng trong keo xịt tóc, kem chống nắng chịu nước.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_va_crotonates_vinyl_neodecanoate_copolymer', 'Đồng trùng hợp VA/crotonat/vinyl neodecanoat', 'VA/Crotonates/Vinyl Neodecanoate Copolymer', 'VA/Crotonates/Vinyl Neodecanoate Copolymer', false, array['VA/Crotonates/Vinyl Neodecanoate Copolymer']::text[], array['thickener']::text[], 'cool_down', 1.0, 5.0, '{}'::text[], 'Polyme keo xịt tóc. Cần trung hoà bằng AMP.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_pvm_ma_copolymer', 'Đồng trùng hợp PVM/MA', 'PVM/MA Copolymer', 'PVM/MA Copolymer', false, array['PVM/MA Copolymer']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme tạo màng, bám dính. Dùng trong kem đánh răng, keo dán răng giả.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_butyl_ester_of_pvm_ma_copolymer', 'Butyl ester của PVM/MA', 'Butyl Ester of PVM/MA Copolymer', 'Butyl Ester of PVM/MA Copolymer', false, array['Butyl Ester of PVM/MA Copolymer']::text[], array['thickener']::text[], 'cool_down', 1.0, 5.0, '{}'::text[], 'Polyme keo xịt tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_ethyl_ester_of_pvm_ma_copolymer', 'Ethyl ester của PVM/MA', 'Ethyl Ester of PVM/MA Copolymer', 'Ethyl Ester of PVM/MA Copolymer', false, array['Ethyl Ester of PVM/MA Copolymer']::text[], array['thickener']::text[], 'cool_down', 1.0, 5.0, '{}'::text[], 'Polyme keo xịt tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyimide_1', 'Polyimid-1', 'Polyimide-1', 'Polyimide-1', false, array['Polyimide-1']::text[], array['thickener']::text[], 'cool_down', 0.5, 3.0, '{}'::text[], 'Polyme giữ nếp chống ẩm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyurethane_14', 'Polyurethane-14', 'Polyurethane-14', 'Polyurethane-14', false, array['Polyurethane-14']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme tạo màng giữ nếp. Thường bán kèm AMP-acrylat.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyurethane_34', 'Polyurethane-34', 'Polyurethane-34', 'Polyurethane-34', false, array['Polyurethane-34']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme tạo màng mềm dẻo. Dùng trong mascara, kem tạo kiểu.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyurethane_48', 'Polyurethane-48', 'Polyurethane-48', 'Polyurethane-48', false, array['Polyurethane-48']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme tạo màng giữ nếp tóc.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_acrylates_beheneth_25_methacrylate_copolymer', 'Đồng trùng hợp acrylat/beheneth-25 methacrylat', 'Acrylates/Beheneth-25 Methacrylate Copolymer', 'Acrylates/Beheneth-25 Methacrylate Copolymer', false, array['Acrylates/Beheneth-25 Methacrylate Copolymer']::text[], array['thickener']::text[], 'water', 0.5, 5.0, '{}'::text[], 'Polyme làm đặc kích hoạt bằng kiềm. Tạo gel trong cho sữa tắm, dầu gội.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_ammonium_acryloyldimethyltaurate_beheneth_25_methacrylate_crosspolymer', 'Ammonium acryloyldimethyltaurat/beheneth-25 methacrylat crosspolymer', 'Ammonium Acryloyldimethyltaurate/Beheneth-25 Methacrylate Crosspolymer', 'Ammonium Acryloyldimethyltaurate/Beheneth-25 Methacrylate Crosspolymer', false, array['Ammonium Acryloyldimethyltaurate/Beheneth-25 Methacrylate Crosspolymer']::text[], array['thickener']::text[], 'water', 0.5, 2.0, '{}'::text[], 'Chất làm đặc rắc trực tiếp. Tạo gel, ổn định nhũ không cần trung hoà.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_polyacrylate_starch', 'Tinh bột natri polyacrylat', 'Sodium Polyacrylate Starch', 'Sodium Polyacrylate Starch', false, array['Sodium Polyacrylate Starch']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme siêu hút nước.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_polyacrylate_33', 'Polyacrylate-33', 'Polyacrylate-33', 'Polyacrylate-33', false, array['Polyacrylate-33']::text[], array['thickener']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Polyme làm đặc kích hoạt bằng kiềm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_acrylates_c10_30_alkyl_acrylate_crosspolymer', 'Natri acrylat/C10-30 alkyl acrylat crosspolymer', 'Sodium Acrylates/C10-30 Alkyl Acrylate Crosspolymer', 'Sodium Acrylates/C10-30 Alkyl Acrylate Crosspolymer', false, array['Sodium Acrylates/C10-30 Alkyl Acrylate Crosspolymer']::text[], array['thickener', 'emulsifier']::text[], 'water', 0.2, 1.0, '{}'::text[], 'Polyme làm đặc, ổn định nhũ đã trung hoà sẵn.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_cetearyl_dimethicone_crosspolymer', 'Cetearyl dimethicone crosspolymer', 'Cetearyl Dimethicone Crosspolymer', 'Cetearyl Dimethicone Crosspolymer', false, array['Cetearyl Dimethicone Crosspolymer']::text[], array['emollient', 'thickener']::text[], 'oil', 1.0, 5.0, '{}'::text[], 'Silicone đàn hồi tạo cảm giác mịn. Làm đặc pha dầu.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_lauryl_dimethicone', 'Lauryl dimethicone', 'Lauryl Dimethicone', 'Lauryl Dimethicone', false, array['Lauryl Dimethicone']::text[], array['emollient']::text[], 'oil', 1.0, 5.0, '{}'::text[], 'Silicone alkyl tương thích dầu.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_cyclotetrasiloxane', 'Cyclotetrasiloxan (D4)', 'Cyclotetrasiloxane', 'Cyclotetrasiloxane', false, array['Cyclotetrasiloxane']::text[], array['emollient']::text[], 'oil', 0.01, 0.1, '{}'::text[], 'Silicone vòng bay hơi (hạn chế). Hiện hầu như chỉ còn ở dạng tạp chất trong silicone khác.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_cocoyl_sarcosinate', 'Natri cocoyl sarcosinat', 'Sodium Cocoyl Sarcosinate', 'Sodium Cocoyl Sarcosinate', false, array['Sodium Cocoyl Sarcosinate']::text[], array['surfactant']::text[], 'water', 3.0, 15.0, '{}'::text[], 'Chất hoạt động bề mặt dịu, bọt dày. Thay SLS.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_cocoyl_hydrolyzed_amaranth_protein', 'Natri cocoyl protein dền thuỷ phân', 'Sodium Cocoyl Hydrolyzed Amaranth Protein', 'Sodium Cocoyl Hydrolyzed Amaranth Protein', false, array['Sodium Cocoyl Hydrolyzed Amaranth Protein']::text[], array['surfactant', 'conditioning']::text[], 'water', 2.0, 10.0, '{}'::text[], 'Chất hoạt động bề mặt từ protein, rất dịu.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_cocoamphopropionate', 'Natri cocoamphopropionat', 'Sodium Cocoamphopropionate', 'Sodium Cocoamphopropionate', false, array['Sodium Cocoamphopropionate']::text[], array['surfactant']::text[], 'water', 2.0, 10.0, '{}'::text[], 'Chất hoạt động bề mặt lưỡng tính dịu.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_sodium_cocoyl_threoninate', 'Natri cocoyl threoninat', 'Sodium Cocoyl Threoninate', 'Sodium Cocoyl Threoninate', false, array['Sodium Cocoyl Threoninate']::text[], array['surfactant']::text[], 'water', 2.0, 10.0, '{}'::text[], 'Chất hoạt động bề mặt axit amin dịu.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_sucrose_palmitate', 'Sucrose palmitat', 'Sucrose Palmitate', 'Sucrose Palmitate', false, array['Sucrose Palmitate']::text[], array['emulsifier']::text[], 'water', 1.0, 5.0, '{}'::text[], 'Chất nhũ hoá từ đường, HLB cao.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_raffinose_myristate', 'Raffinose myristat', 'Raffinose Myristate', 'Raffinose Myristate', false, array['Raffinose Myristate']::text[], array['emulsifier', 'emollient']::text[], 'oil', 0.5, 3.0, '{}'::text[], 'Este đường làm mềm, tạo màng.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_cellulose_acetate_butyrate', 'Cellulose acetat butyrat', 'Cellulose Acetate Butyrate', 'Cellulose Acetate Butyrate', false, array['Cellulose Acetate Butyrate']::text[], array['thickener']::text[], 'oil', 5.0, 15.0, '{}'::text[], 'Nhựa tạo màng sơn móng.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_adipic_acid_neopentyl_glycol_trimellitic_anhydride_copolymer', 'Nhựa polyester adipic/neopentyl glycol/trimellitic', 'Adipic Acid/Neopentyl Glycol/Trimellitic Anhydride Copolymer', 'Adipic Acid/Neopentyl Glycol/Trimellitic Anhydride Copolymer', false, array['Adipic Acid/Neopentyl Glycol/Trimellitic Anhydride Copolymer']::text[], array['thickener']::text[], 'oil', 5.0, 15.0, '{}'::text[], 'Nhựa bám dính sơn móng. Thay nhựa tosylamide/formaldehyde.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_glyceryl_tribenzoate', 'Glyceryl tribenzoat', 'Glyceryl Tribenzoate', 'Glyceryl Tribenzoate', false, array['Glyceryl Tribenzoate']::text[], array['emollient']::text[], 'oil', 1.0, 5.0, '{}'::text[], 'Chất hoá dẻo sơn móng không phthalat.', 'synthetic', true, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_cyclotetrasiloxane', 'ingredient', 'ing_cyclotetrasiloxane', 'danger', 'legal', 'D4 (cyclotetrasiloxan) độc tính sinh sản nhóm 2, tồn lưu trong môi trường; REACH cấm vượt 0,1% trong mỹ phẩm rửa trôi từ 2020 và mọi mỹ phẩm từ 6/6/2026. Không cố ý thêm vào công thức.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_va_crotonates_vinyl_neodecanoate_copolymer', 'ingredient', 'ing_va_crotonates_vinyl_neodecanoate_copolymer', 'info', 'process', 'Polyme keo xịt tóc dạng axit cần trung hoà (thường bằng aminomethyl propanol) mới tan và tạo màng đúng.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_polyquaternium_24', 'Polyme cation dưỡng da, tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Cellulose biến tính cation kỵ nước.', '{}'::text[]),
  ('ing_polyquaternium_28', 'Polyme cation tạo kiểu, dưỡng tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyquaternium_46', 'Polyme cation giữ nếp tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Dùng trong mousse, gel tóc.', '{}'::text[]),
  ('ing_polyquaternium_59', 'Polyme cation phục hồi tóc hư tổn', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyquaternium_69', 'Polyme giữ nếp chống ẩm', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Giữ nếp tóc xoăn trong thời tiết ẩm.', '{}'::text[]),
  ('ing_polyquaternium_72', 'Polyme cation dưỡng tóc, dưỡng da', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyquaternium_74', 'Polyme cation tăng độ dày tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_cassia_hydroxypropyltrimonium_chloride', 'Polysaccharid cation dưỡng tóc trong dầu gội', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Thay guar cation; tạo kết tủa dưỡng khi pha loãng.', '{}'::text[]),
  ('ing_dicocoylethyl_hydroxyethylmonium_methosulfate', 'Esterquat dưỡng tóc phân huỷ sinh học', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_babassuamidopropalkonium_chloride', 'Chất dưỡng tóc cation từ dầu babassu', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_quaternium_18', 'Chất cation chống tĩnh điện', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng để biến tính đất sét (hectorit).', '{}'::text[]),
  ('ing_bis_hydroxy_methoxy_amodimethicone', 'Silicone amin dưỡng tóc dạng nhũ', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Bám chọn lọc vùng tóc hư tổn.', '{}'::text[]),
  ('ing_vp_dmapa_acrylates_copolymer', 'Polyme giữ nếp tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_vinyl_caprolactam_vp_dimethylaminoethyl_methacrylate_copolymer', 'Polyme giữ nếp tóc chống ẩm', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Dùng trong gel, mousse.', '{}'::text[]),
  ('ing_acrylates_hydroxyesters_acrylates_copolymer', 'Polyme tạo màng giữ nếp', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_acrylates_octylacrylamide_copolymer', 'Polyme tạo màng chịu nước', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Dùng trong keo xịt tóc, kem chống nắng chịu nước.', '{}'::text[]),
  ('ing_va_crotonates_vinyl_neodecanoate_copolymer', 'Polyme keo xịt tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Cần trung hoà bằng AMP.', '{}'::text[]),
  ('ing_pvm_ma_copolymer', 'Polyme tạo màng, bám dính', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Dùng trong kem đánh răng, keo dán răng giả.', '{}'::text[]),
  ('ing_butyl_ester_of_pvm_ma_copolymer', 'Polyme keo xịt tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_ethyl_ester_of_pvm_ma_copolymer', 'Polyme keo xịt tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyimide_1', 'Polyme giữ nếp chống ẩm', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyurethane_14', 'Polyme tạo màng giữ nếp', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Thường bán kèm AMP-acrylat.', '{}'::text[]),
  ('ing_polyurethane_34', 'Polyme tạo màng mềm dẻo', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Dùng trong mascara, kem tạo kiểu.', '{}'::text[]),
  ('ing_polyurethane_48', 'Polyme tạo màng giữ nếp tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_acrylates_beheneth_25_methacrylate_copolymer', 'Polyme làm đặc kích hoạt bằng kiềm', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Tạo gel trong cho sữa tắm, dầu gội.', '{}'::text[]),
  ('ing_ammonium_acryloyldimethyltaurate_beheneth_25_methacrylate_crosspolymer', 'Chất làm đặc rắc trực tiếp', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Tạo gel, ổn định nhũ không cần trung hoà.', '{}'::text[]),
  ('ing_sodium_polyacrylate_starch', 'Polyme siêu hút nước', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_polyacrylate_33', 'Polyme làm đặc kích hoạt bằng kiềm', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_sodium_acrylates_c10_30_alkyl_acrylate_crosspolymer', 'Polyme làm đặc, ổn định nhũ đã trung hoà sẵn', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_cetearyl_dimethicone_crosspolymer', 'Silicone đàn hồi tạo cảm giác mịn', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Làm đặc pha dầu.', '{}'::text[]),
  ('ing_lauryl_dimethicone', 'Silicone alkyl tương thích dầu', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_cyclotetrasiloxane', 'Silicone vòng bay hơi (hạn chế)', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Bị REACH hạn chế dưới 0,1% trong mỹ phẩm; không cố ý thêm vào.', null, 'Hiện hầu như chỉ còn ở dạng tạp chất trong silicone khác.', '{}'::text[]),
  ('ing_sodium_cocoyl_sarcosinate', 'Chất hoạt động bề mặt dịu, bọt dày', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, 'Thay SLS.', '{}'::text[]),
  ('ing_sodium_cocoyl_hydrolyzed_amaranth_protein', 'Chất hoạt động bề mặt từ protein, rất dịu', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_sodium_cocoamphopropionate', 'Chất hoạt động bề mặt lưỡng tính dịu', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_sodium_cocoyl_threoninate', 'Chất hoạt động bề mặt axit amin dịu', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_sucrose_palmitate', 'Chất nhũ hoá từ đường, HLB cao', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_raffinose_myristate', 'Este đường làm mềm, tạo màng', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_cellulose_acetate_butyrate', 'Nhựa tạo màng sơn móng', null, null, null, 'Hoà vào dung môi sơn móng (butyl, ethyl acetat).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_adipic_acid_neopentyl_glycol_trimellitic_anhydride_copolymer', 'Nhựa bám dính sơn móng', null, null, null, 'Hoà vào dung môi sơn móng (butyl, ethyl acetat).', '{}'::text[], null, null, null, 'Thay nhựa tosylamide/formaldehyde.', '{}'::text[]),
  ('ing_glyceryl_tribenzoate', 'Chất hoá dẻo sơn móng không phthalat', null, null, null, 'Hoà vào dung môi sơn móng (butyl, ethyl acetat).', '{}'::text[], null, null, null, null, '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_polyquaternium_24', '{}'::text[], null, null),
  ('ing_polyquaternium_28', '{}'::text[], null, null),
  ('ing_polyquaternium_46', '{}'::text[], null, null),
  ('ing_polyquaternium_59', '{}'::text[], null, null),
  ('ing_polyquaternium_69', '{}'::text[], null, null),
  ('ing_polyquaternium_72', '{}'::text[], null, null),
  ('ing_polyquaternium_74', '{}'::text[], null, null),
  ('ing_cassia_hydroxypropyltrimonium_chloride', '{}'::text[], null, null),
  ('ing_dicocoylethyl_hydroxyethylmonium_methosulfate', '{}'::text[], null, null),
  ('ing_babassuamidopropalkonium_chloride', '{}'::text[], null, null),
  ('ing_quaternium_18', '{}'::text[], null, null),
  ('ing_bis_hydroxy_methoxy_amodimethicone', '{}'::text[], null, null),
  ('ing_vp_dmapa_acrylates_copolymer', '{}'::text[], null, null),
  ('ing_vinyl_caprolactam_vp_dimethylaminoethyl_methacrylate_copolymer', '{}'::text[], null, null),
  ('ing_acrylates_hydroxyesters_acrylates_copolymer', '{}'::text[], null, null),
  ('ing_acrylates_octylacrylamide_copolymer', '{}'::text[], null, null),
  ('ing_va_crotonates_vinyl_neodecanoate_copolymer', '{}'::text[], null, null),
  ('ing_pvm_ma_copolymer', '{}'::text[], null, null),
  ('ing_butyl_ester_of_pvm_ma_copolymer', '{}'::text[], null, null),
  ('ing_ethyl_ester_of_pvm_ma_copolymer', '{}'::text[], null, null),
  ('ing_polyimide_1', '{}'::text[], null, null),
  ('ing_polyurethane_14', '{}'::text[], null, null),
  ('ing_polyurethane_34', '{}'::text[], null, null),
  ('ing_polyurethane_48', '{}'::text[], null, null),
  ('ing_acrylates_beheneth_25_methacrylate_copolymer', '{}'::text[], null, null),
  ('ing_ammonium_acryloyldimethyltaurate_beheneth_25_methacrylate_crosspolymer', '{}'::text[], null, null),
  ('ing_sodium_polyacrylate_starch', '{}'::text[], null, null),
  ('ing_polyacrylate_33', '{}'::text[], null, null),
  ('ing_sodium_acrylates_c10_30_alkyl_acrylate_crosspolymer', '{}'::text[], null, null),
  ('ing_cetearyl_dimethicone_crosspolymer', '{}'::text[], null, null),
  ('ing_lauryl_dimethicone', '{}'::text[], null, null),
  ('ing_cyclotetrasiloxane', '{}'::text[], null, null),
  ('ing_sodium_cocoyl_sarcosinate', '{}'::text[], null, null),
  ('ing_sodium_cocoyl_hydrolyzed_amaranth_protein', '{}'::text[], null, null),
  ('ing_sodium_cocoamphopropionate', '{}'::text[], null, null),
  ('ing_sodium_cocoyl_threoninate', '{}'::text[], null, null),
  ('ing_sucrose_palmitate', '{}'::text[], null, null),
  ('ing_raffinose_myristate', '{}'::text[], null, null),
  ('ing_cellulose_acetate_butyrate', '{}'::text[], null, null),
  ('ing_adipic_acid_neopentyl_glycol_trimellitic_anhydride_copolymer', '{}'::text[], null, null),
  ('ing_glyceryl_tribenzoate', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.59.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_cyclotetrasiloxane', 'wrn_i_va_crotonates_vinyl_neodecanoate_copolymer')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.59.0.' from upd;
