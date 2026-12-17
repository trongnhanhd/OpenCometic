-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.65.0): 43 nguyên liệu (nước cất thảo mộc, dầu hạt quả),
-- kèm cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_myrtus_communis_leaf_water', 'Nước cất lá sim châu Âu (myrtle)', 'Myrtle hydrosol', 'Myrtus Communis Leaf Water', false, array['Myrtus Communis Leaf Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước cân bằng da dầu, se lỗ chân lông.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_ocimum_basilicum_leaf_water', 'Nước cất lá húng quế', 'Basil hydrosol', 'Ocimum Basilicum Leaf Water', false, array['Ocimum Basilicum Leaf Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch, kháng khuẩn nhẹ.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_sambucus_nigra_flower_water', 'Nước cất hoa cơm cháy', 'Elderflower water', 'Sambucus Nigra Flower Water', false, array['Sambucus Nigra Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm dịu, làm sáng da.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_achillea_millefolium_flower_water', 'Nước cất hoa cỏ thi', 'Yarrow hydrosol', 'Achillea Millefolium Flower Water', false, array['Achillea Millefolium Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, array['asteraceae']::text[], 'Nước làm dịu da kích ứng. Họ Cúc.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_calendula_officinalis_flower_water', 'Nước cất hoa cúc xu xi', 'Calendula hydrosol', 'Calendula Officinalis Flower Water', false, array['Calendula Officinalis Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, array['asteraceae']::text[], 'Nước làm dịu, làm lành. Họ Cúc.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_jasminum_officinale_flower_water', 'Nước cất hoa nhài', 'Jasmine water', 'Jasminum Officinale Flower Water', false, array['Jasminum Officinale Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, array['fragrance']::text[], 'Nước hoa thơm, làm dịu.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_coriandrum_sativum_fruit_water', 'Nước cất hạt ngò', 'Coriander seed hydrosol', 'Coriandrum Sativum Fruit Water', false, array['Coriandrum Sativum Fruit Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch, hương cay ngọt.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_foeniculum_vulgare_water', 'Nước cất tiểu hồi', 'Fennel hydrosol', 'Foeniculum Vulgare Water', false, array['Foeniculum Vulgare Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước săn da, làm dịu.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_cymbopogon_citratus_leaf_water', 'Nước cất lá sả', 'Lemongrass hydrosol', 'Cymbopogon Citratus Leaf Water', false, array['Cymbopogon Citratus Leaf Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch, khử mùi.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_litsea_cubeba_fruit_water', 'Nước cất màng tang', 'May chang hydrosol', 'Litsea Cubeba Fruit Water', false, array['Litsea Cubeba Fruit Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch da dầu, hương chanh.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_laurus_nobilis_leaf_water', 'Nước cất lá nguyệt quế', 'Bay laurel hydrosol', 'Laurus Nobilis Leaf Water', false, array['Laurus Nobilis Leaf Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch da đầu, kháng khuẩn.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_hibiscus_sabdariffa_flower_water', 'Nước cất hoa atiso đỏ', 'Roselle flower water', 'Hibiscus Sabdariffa Flower Water', false, array['Hibiscus Sabdariffa Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước chống oxy hoá, làm sáng.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_nelumbo_nucifera_flower_water', 'Nước cất hoa sen', 'Lotus flower water', 'Nelumbo Nucifera Flower Water', false, array['Nelumbo Nucifera Flower Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm dịu, cân bằng ẩm.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_houttuynia_cordata_water', 'Nước cất diếp cá', 'Houttuynia water', 'Houttuynia Cordata Water', false, array['Houttuynia Cordata Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm dịu da mụn. Phổ biến trong toner Hàn Quốc.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pyrus_malus_fruit_water', 'Nước cất táo', 'Apple fruit water', 'Pyrus Malus Fruit Water', false, array['Pyrus Malus Fruit Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước dưỡng ẩm, hương táo.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_limon_fruit_water', 'Nước cất chanh vàng', 'Lemon fruit water', 'Citrus Limon Fruit Water', false, array['Citrus Limon Fruit Water']::text[], array['solvent', 'botanical_extract']::text[], 'water', 5.0, 50.0, '{}'::text[], 'Nước làm sạch, làm sáng. Nước cất không chứa furocoumarin như tinh dầu vỏ chanh ép lạnh.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_acer_saccharum_sap', 'Nhựa cây phong đường', 'Maple sap', 'Acer Saccharum Sap', false, array['Acer Saccharum Sap']::text[], array['solvent', 'botanical_extract']::text[], 'water', 10.0, 80.0, '{}'::text[], 'Nước dưỡng ẩm giàu khoáng, đường. Thay nước trong toner, essence.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_vaccinium_myrtillus_seed_oil', 'Dầu hạt việt quất đen (bilberry)', 'Bilberry seed oil', 'Vaccinium Myrtillus Seed Oil', false, array['Vaccinium Myrtillus Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu omega-3, chống oxy hoá.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_vaccinium_vitis_idaea_seed_oil', 'Dầu hạt nam việt quất đỏ (lingonberry)', 'Lingonberry seed oil', 'Vaccinium Vitis-Idaea Seed Oil', false, array['Vaccinium Vitis-Idaea Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu omega-3, 6.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_rubus_chamaemorus_seed_oil', 'Dầu hạt mâm xôi vàng Bắc Âu (cloudberry)', 'Cloudberry seed oil', 'Rubus Chamaemorus Seed Oil', false, array['Rubus Chamaemorus Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu chống oxy hoá, phục hồi. Giàu tocotrienol.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_rubus_fruticosus_seed_oil', 'Dầu hạt mâm xôi đen', 'Blackberry seed oil', 'Rubus Fruticosus Seed Oil', false, array['Rubus Fruticosus Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu linoleic.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_ribes_rubrum_seed_oil', 'Dầu hạt lý chua đỏ', 'Redcurrant seed oil', 'Ribes Rubrum Seed Oil', false, array['Ribes Rubrum Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu chứa GLA, omega-3.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pyrus_malus_seed_oil', 'Dầu hạt táo', 'Apple seed oil', 'Pyrus Malus Seed Oil', false, array['Pyrus Malus Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ, mùi hạnh nhân, chống lão hoá.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_momordica_charantia_seed_oil', 'Dầu hạt mướp đắng', 'Bitter melon seed oil', 'Momordica Charantia Seed Oil', false, array['Momordica Charantia Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu axit eleostearic, dưỡng da.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_carica_papaya_seed_oil', 'Dầu hạt đu đủ', 'Papaya seed oil', 'Carica Papaya Seed Oil', false, array['Carica Papaya Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ, làm mềm da.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_ficus_carica_seed_oil', 'Dầu hạt sung (vả)', 'Fig seed oil', 'Ficus Carica Seed Oil', false, array['Ficus Carica Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu omega-3, chống oxy hoá. Dầu ép hạt, khác lá sung bị cấm.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_passiflora_incarnata_seed_oil', 'Dầu hạt lạc tiên', 'Maypop seed oil', 'Passiflora Incarnata Seed Oil', false, array['Passiflora Incarnata Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu linoleic.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_actinidia_chinensis_seed_oil', 'Dầu hạt kiwi', 'Kiwi seed oil', 'Actinidia Chinensis Seed Oil', false, array['Actinidia Chinensis Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu omega-3 (ALA trên 60%).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_lycium_barbarum_seed_oil', 'Dầu hạt kỷ tử', 'Goji seed oil', 'Lycium Barbarum Seed Oil', false, array['Lycium Barbarum Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu chống oxy hoá, giàu carotenoid.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_aronia_melanocarpa_seed_oil', 'Dầu hạt aronia', 'Aronia seed oil', 'Aronia Melanocarpa Seed Oil', false, array['Aronia Melanocarpa Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu linoleic.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_sambucus_nigra_seed_oil', 'Dầu hạt cơm cháy', 'Elderberry seed oil', 'Sambucus Nigra Seed Oil', false, array['Sambucus Nigra Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu omega-3.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_paradisi_seed_oil', 'Dầu hạt bưởi chùm', 'Grapefruit seed oil', 'Citrus Paradisi Seed Oil', false, array['Citrus Paradisi Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu linoleic. Dầu ép hạt, không gây nhạy cảm ánh sáng như tinh dầu vỏ.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_limon_seed_oil', 'Dầu hạt chanh vàng', 'Lemon seed oil', 'Citrus Limon Seed Oil', false, array['Citrus Limon Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ, thấm nhanh.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_aurantium_dulcis_seed_oil', 'Dầu hạt cam ngọt', 'Sweet orange seed oil', 'Citrus Aurantium Dulcis Seed Oil', false, array['Citrus Aurantium Dulcis Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu nhẹ giàu linoleic.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_junos_seed_oil', 'Dầu hạt yuzu', 'Yuzu seed oil', 'Citrus Junos Seed Oil', false, array['Citrus Junos Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu dưỡng ẩm, làm dịu.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_nephelium_lappaceum_seed_oil', 'Dầu (bơ) hạt chôm chôm', 'Rambutan seed oil', 'Nephelium Lappaceum Seed Oil', false, array['Nephelium Lappaceum Seed Oil']::text[], array['emollient']::text[], 'oil', 2.0, 15.0, '{}'::text[], 'Chất béo rắn giàu arachidic, oleic. Sệt ở nhiệt độ phòng.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_lunaria_annua_seed_oil', 'Dầu hạt cây trăng bạc (honesty)', 'Honesty seed oil', 'Lunaria Annua Seed Oil', false, array['Lunaria Annua Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu giàu axit nervonic, erucic, bền oxy hoá.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_silybum_marianum_seed_oil', 'Dầu hạt cúc gai', 'Milk thistle seed oil', 'Silybum Marianum Seed Oil', false, array['Silybum Marianum Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, array['asteraceae']::text[], 'Dầu nhẹ, chống oxy hoá. Họ Cúc.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_coffea_robusta_seed_oil', 'Dầu hạt cà phê robusta', 'Robusta coffee seed oil', 'Coffea Robusta Seed Oil', false, array['Coffea Robusta Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, '{}'::text[], 'Dầu chống oxy hoá, chăm sóc vùng mắt. Ép từ hạt xanh.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_carya_illinoinensis_seed_oil', 'Dầu hạt hồ đào pecan', 'Pecan oil', 'Carya Illinoinensis Seed Oil', false, array['Carya Illinoinensis Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, array['tree_nut']::text[], 'Dầu dưỡng ẩm, làm mềm. Hạt cây.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pinus_koraiensis_seed_oil', 'Dầu hạt thông Hàn', 'Korean pine nut oil', 'Pinus Koraiensis Seed Oil', false, array['Pinus Koraiensis Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, array['tree_nut']::text[], 'Dầu chứa axit pinolenic. Hạt cây.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pinus_sibirica_seed_oil', 'Dầu hạt thông Siberia', 'Siberian pine nut oil', 'Pinus Sibirica Seed Oil', false, array['Pinus Sibirica Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, array['tree_nut']::text[], 'Dầu giàu axit pinolenic, tocopherol. Hạt cây.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_castanea_sativa_seed_oil', 'Dầu hạt dẻ châu Âu', 'Sweet chestnut oil', 'Castanea Sativa Seed Oil', false, array['Castanea Sativa Seed Oil']::text[], array['emollient']::text[], 'oil', 1.0, 20.0, array['tree_nut']::text[], 'Dầu dưỡng ẩm nhẹ. Hạt cây.', 'plant', true, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_acer_saccharum_sap', 'ingredient', 'ing_acer_saccharum_sap', 'warning', 'preservation', 'Nhựa cây phong giàu đường nên lên men, nhiễm vi sinh rất nhanh: dùng loại đã tiệt trùng, có chất bảo quản, và bảo quản lạnh.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_laurus_nobilis_leaf_water', 'ingredient', 'ing_laurus_nobilis_leaf_water', 'info', 'allergy', 'Nguyệt quế là chất gây mẫn cảm đã biết (tinh dầu bị IFRA giới hạn); nước cất ít hoạt chất hơn nhưng vẫn nên thử trên da nhạy cảm.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_lunaria_annua_seed_oil', 'ingredient', 'ing_lunaria_annua_seed_oil', 'info', 'usage', 'Dầu hạt trăng bạc giàu axit erucic: dùng ngoài da an toàn, không dùng làm thực phẩm.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_myrtus_communis_leaf_water', 'Nước cân bằng da dầu, se lỗ chân lông', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_ocimum_basilicum_leaf_water', 'Nước làm sạch, kháng khuẩn nhẹ', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_sambucus_nigra_flower_water', 'Nước làm dịu, làm sáng da', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_achillea_millefolium_flower_water', 'Nước làm dịu da kích ứng', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, 'Họ Cúc.', '{}'::text[]),
  ('ing_calendula_officinalis_flower_water', 'Nước làm dịu, làm lành', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, 'Họ Cúc.', '{}'::text[]),
  ('ing_jasminum_officinale_flower_water', 'Nước hoa thơm, làm dịu', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_coriandrum_sativum_fruit_water', 'Nước làm sạch, hương cay ngọt', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_foeniculum_vulgare_water', 'Nước săn da, làm dịu', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_cymbopogon_citratus_leaf_water', 'Nước làm sạch, khử mùi', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_litsea_cubeba_fruit_water', 'Nước làm sạch da dầu, hương chanh', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_laurus_nobilis_leaf_water', 'Nước làm sạch da đầu, kháng khuẩn', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_hibiscus_sabdariffa_flower_water', 'Nước chống oxy hoá, làm sáng', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_nelumbo_nucifera_flower_water', 'Nước làm dịu, cân bằng ẩm', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_houttuynia_cordata_water', 'Nước làm dịu da mụn', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, 'Phổ biến trong toner Hàn Quốc.', '{}'::text[]),
  ('ing_pyrus_malus_fruit_water', 'Nước dưỡng ẩm, hương táo', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, null, '{}'::text[]),
  ('ing_citrus_limon_fruit_water', 'Nước làm sạch, làm sáng', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, 'Nước cất không chứa furocoumarin như tinh dầu vỏ chanh ép lạnh.', '{}'::text[]),
  ('ing_acer_saccharum_sap', 'Nước dưỡng ẩm giàu khoáng, đường', null, null, null, 'Thay một phần nước ở pha nước, hoặc thêm ở giai đoạn nguội để giữ hương.', '{}'::text[], null, 'Nước cất dễ nhiễm vi sinh: cần chất bảo quản phổ rộng, bảo quản lạnh sau khi mở.', null, 'Thay nước trong toner, essence.', '{}'::text[]),
  ('ing_vaccinium_myrtillus_seed_oil', 'Dầu giàu omega-3, chống oxy hoá', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_vaccinium_vitis_idaea_seed_oil', 'Dầu nhẹ giàu omega-3, 6', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_rubus_chamaemorus_seed_oil', 'Dầu chống oxy hoá, phục hồi', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Giàu tocotrienol.', '{}'::text[]),
  ('ing_rubus_fruticosus_seed_oil', 'Dầu nhẹ giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_ribes_rubrum_seed_oil', 'Dầu chứa GLA, omega-3', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_pyrus_malus_seed_oil', 'Dầu nhẹ, mùi hạnh nhân, chống lão hoá', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_momordica_charantia_seed_oil', 'Dầu giàu axit eleostearic, dưỡng da', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_carica_papaya_seed_oil', 'Dầu nhẹ, làm mềm da', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_ficus_carica_seed_oil', 'Dầu giàu omega-3, chống oxy hoá', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Dầu ép hạt, khác lá sung bị cấm.', '{}'::text[]),
  ('ing_passiflora_incarnata_seed_oil', 'Dầu nhẹ giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_actinidia_chinensis_seed_oil', 'Dầu giàu omega-3 (ALA trên 60%)', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_lycium_barbarum_seed_oil', 'Dầu chống oxy hoá, giàu carotenoid', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_aronia_melanocarpa_seed_oil', 'Dầu nhẹ giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_sambucus_nigra_seed_oil', 'Dầu giàu omega-3', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_citrus_paradisi_seed_oil', 'Dầu nhẹ giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Dầu ép hạt, không gây nhạy cảm ánh sáng như tinh dầu vỏ.', '{}'::text[]),
  ('ing_citrus_limon_seed_oil', 'Dầu nhẹ, thấm nhanh', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_citrus_aurantium_dulcis_seed_oil', 'Dầu nhẹ giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_citrus_junos_seed_oil', 'Dầu dưỡng ẩm, làm dịu', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, null, '{}'::text[]),
  ('ing_nephelium_lappaceum_seed_oil', 'Chất béo rắn giàu arachidic, oleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Sệt ở nhiệt độ phòng.', '{}'::text[]),
  ('ing_lunaria_annua_seed_oil', 'Dầu giàu axit nervonic, erucic, bền oxy hoá', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_silybum_marianum_seed_oil', 'Dầu nhẹ, chống oxy hoá', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Họ Cúc.', '{}'::text[]),
  ('ing_coffea_robusta_seed_oil', 'Dầu chống oxy hoá, chăm sóc vùng mắt', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Ép từ hạt xanh.', '{}'::text[]),
  ('ing_carya_illinoinensis_seed_oil', 'Dầu dưỡng ẩm, làm mềm', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Hạt cây.', '{}'::text[]),
  ('ing_pinus_koraiensis_seed_oil', 'Dầu chứa axit pinolenic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Hạt cây.', '{}'::text[]),
  ('ing_pinus_sibirica_seed_oil', 'Dầu giàu axit pinolenic, tocopherol', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Hạt cây.', '{}'::text[]),
  ('ing_castanea_sativa_seed_oil', 'Dầu dưỡng ẩm nhẹ', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dầu giàu axit béo không no dễ ôi: thêm tocopherol, bảo quản mát, tránh sáng.', null, 'Hạt cây.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_myrtus_communis_leaf_water', '{}'::text[], null, null),
  ('ing_ocimum_basilicum_leaf_water', '{}'::text[], null, null),
  ('ing_sambucus_nigra_flower_water', '{}'::text[], null, null),
  ('ing_achillea_millefolium_flower_water', '{}'::text[], null, null),
  ('ing_calendula_officinalis_flower_water', '{}'::text[], null, null),
  ('ing_jasminum_officinale_flower_water', '{}'::text[], null, null),
  ('ing_coriandrum_sativum_fruit_water', '{}'::text[], null, null),
  ('ing_foeniculum_vulgare_water', '{}'::text[], null, null),
  ('ing_cymbopogon_citratus_leaf_water', '{}'::text[], null, null),
  ('ing_litsea_cubeba_fruit_water', '{}'::text[], null, null),
  ('ing_laurus_nobilis_leaf_water', '{}'::text[], null, null),
  ('ing_hibiscus_sabdariffa_flower_water', '{}'::text[], null, null),
  ('ing_nelumbo_nucifera_flower_water', '{}'::text[], null, null),
  ('ing_houttuynia_cordata_water', '{}'::text[], null, null),
  ('ing_pyrus_malus_fruit_water', '{}'::text[], null, null),
  ('ing_citrus_limon_fruit_water', '{}'::text[], null, null),
  ('ing_acer_saccharum_sap', '{}'::text[], null, null),
  ('ing_vaccinium_myrtillus_seed_oil', '{}'::text[], null, null),
  ('ing_vaccinium_vitis_idaea_seed_oil', '{}'::text[], null, null),
  ('ing_rubus_chamaemorus_seed_oil', '{}'::text[], null, null),
  ('ing_rubus_fruticosus_seed_oil', '{}'::text[], null, null),
  ('ing_ribes_rubrum_seed_oil', '{}'::text[], null, null),
  ('ing_pyrus_malus_seed_oil', '{}'::text[], null, null),
  ('ing_momordica_charantia_seed_oil', '{}'::text[], null, null),
  ('ing_carica_papaya_seed_oil', '{}'::text[], null, null),
  ('ing_ficus_carica_seed_oil', '{}'::text[], null, null),
  ('ing_passiflora_incarnata_seed_oil', '{}'::text[], null, null),
  ('ing_actinidia_chinensis_seed_oil', '{}'::text[], null, null),
  ('ing_lycium_barbarum_seed_oil', '{}'::text[], null, null),
  ('ing_aronia_melanocarpa_seed_oil', '{}'::text[], null, null),
  ('ing_sambucus_nigra_seed_oil', '{}'::text[], null, null),
  ('ing_citrus_paradisi_seed_oil', '{}'::text[], null, null),
  ('ing_citrus_limon_seed_oil', '{}'::text[], null, null),
  ('ing_citrus_aurantium_dulcis_seed_oil', '{}'::text[], null, null),
  ('ing_citrus_junos_seed_oil', '{}'::text[], null, null),
  ('ing_nephelium_lappaceum_seed_oil', '{}'::text[], null, null),
  ('ing_lunaria_annua_seed_oil', '{}'::text[], null, null),
  ('ing_silybum_marianum_seed_oil', '{}'::text[], null, null),
  ('ing_coffea_robusta_seed_oil', '{}'::text[], null, null),
  ('ing_carya_illinoinensis_seed_oil', '{}'::text[], null, null),
  ('ing_pinus_koraiensis_seed_oil', '{}'::text[], null, null),
  ('ing_pinus_sibirica_seed_oil', '{}'::text[], null, null),
  ('ing_castanea_sativa_seed_oil', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.65.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_acer_saccharum_sap', 'wrn_i_laurus_nobilis_leaf_water', 'wrn_i_lunaria_annua_seed_oil')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.65.0.' from upd;
