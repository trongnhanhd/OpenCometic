-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.8.0): 6 chất bảo quản được phép (EU Phụ lục V, ASEAN Phụ lục VI) và 12 tinh dầu,
-- kèm giới hạn pháp lý (EU, ASEAN) và cảnh báo pháp lý, dị ứng (chờ ban biên tập duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_benzoic_acid', 'Axit benzoic', 'Benzoic acid', 'Benzoic Acid', false, array['Benzoic Acid']::text[], array['preservative']::text[], 'water', 0.1, 0.5, '{}'::text[], 'Chất bảo quản Phụ lục V: lưu trên da tối đa 0,5%, rửa trôi 2,5%; chỉ hiệu quả ở pH ≤ 5,5.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_sorbic_acid', 'Axit sorbic', 'Sorbic acid', 'Sorbic Acid', false, array['Sorbic Acid']::text[], array['preservative']::text[], 'water', 0.1, 0.6, '{}'::text[], 'Chất bảo quản Phụ lục V: tối đa 0,6%; chỉ hiệu quả ở pH ≤ 5,5.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_potassium_benzoate', 'Kali benzoat', 'Potassium benzoate', 'Potassium Benzoate', false, array['Potassium Benzoate']::text[], array['preservative']::text[], 'water', 0.2, 0.6, '{}'::text[], 'Chất bảo quản Phụ lục V: tối đa 0,5% tính theo axit benzoic (khoảng 0,65% muối); chỉ hiệu quả ở pH ≤ 5,5.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_sodium_dehydroacetate', 'Natri dehydroacetat', 'Sodium dehydroacetate', 'Sodium Dehydroacetate', false, array['Sodium Dehydroacetate']::text[], array['preservative']::text[], 'water', 0.1, 0.6, '{}'::text[], 'Chất bảo quản Phụ lục V: tối đa 0,6% tính theo axit; không dùng cho sản phẩm dạng xịt.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_methylparaben', 'Methylparaben', 'Methylparaben', 'Methylparaben', false, array['Methylparaben']::text[], array['preservative']::text[], 'water', 0.1, 0.4, '{}'::text[], 'Chất bảo quản Phụ lục V: tối đa 0,4% (tính theo axit) cho một paraben, tổng các paraben tối đa 0,8%.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_ethylparaben', 'Ethylparaben', 'Ethylparaben', 'Ethylparaben', false, array['Ethylparaben']::text[], array['preservative']::text[], 'water', 0.1, 0.4, '{}'::text[], 'Chất bảo quản Phụ lục V: tối đa 0,4% (tính theo axit) cho một paraben, tổng các paraben tối đa 0,8%.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_rosemary_oil', 'Tinh dầu hương thảo', 'Rosemary leaf oil', 'Rosmarinus Officinalis Leaf Oil', false, array['Rosmarinus Officinalis Leaf Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.1, 1, array['limonene', 'linalool', 'fragrance']::text[], 'Tinh dầu: chứa chất gây dị ứng hương liệu phải ghi nhãn (limonene, linalool, camphor). Không dùng cho người động kinh.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_geranium_oil', 'Tinh dầu phong lữ (geranium)', 'Geranium flower oil', 'Pelargonium Graveolens Flower Oil', false, array['Pelargonium Graveolens Flower Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.5, array['citronellol', 'geraniol', 'linalool', 'fragrance']::text[], 'Tinh dầu: giàu citronellol, geraniol, linalool – các chất gây dị ứng phải ghi nhãn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_roman_chamomile_oil', 'Tinh dầu cúc La Mã', 'Roman chamomile oil', 'Anthemis Nobilis Flower Oil', false, array['Anthemis Nobilis Flower Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.5, array['fragrance']::text[], 'Tinh dầu: có thể gây dị ứng với người dị ứng họ Cúc; chứa chất gây dị ứng phải ghi nhãn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_ylang_ylang_oil', 'Tinh dầu ngọc lan tây (ylang ylang)', 'Ylang ylang flower oil', 'Cananga Odorata Flower Oil', false, array['Cananga Odorata Flower Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.5, array['linalool', 'benzyl_benzoate', 'benzyl_salicylate', 'geraniol', 'farnesol', 'isoeugenol', 'fragrance']::text[], 'Tinh dầu: chứa linalool, benzyl benzoat, benzyl salicylat, geraniol, farnesol, isoeugenol – các chất gây dị ứng phải ghi nhãn; dễ gây mẫn cảm.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_palmarosa_oil', 'Tinh dầu palmarosa', 'Palmarosa oil', 'Cymbopogon Martini Oil', false, array['Cymbopogon Martini Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.5, array['geraniol', 'linalool', 'fragrance']::text[], 'Tinh dầu: giàu geraniol, chứa linalool – các chất gây dị ứng phải ghi nhãn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_cornmint_oil', 'Tinh dầu bạc hà Á', 'Cornmint leaf oil', 'Mentha Arvensis Leaf Oil', false, array['Mentha Arvensis Leaf Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 1, array['limonene', 'fragrance']::text[], 'Tinh dầu: tạo mát mạnh, chứa limonene phải ghi nhãn. Không dùng cho trẻ nhỏ, tránh vùng mắt.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_eucalyptus_oil', 'Tinh dầu khuynh diệp (bạch đàn)', 'Eucalyptus leaf oil', 'Eucalyptus Globulus Leaf/Twig Oil', false, array['Eucalyptus Globulus Leaf/Twig Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 1, array['limonene', 'fragrance']::text[], 'Tinh dầu: giàu eucalyptol, chứa limonene phải ghi nhãn. Không dùng gần mũi trẻ nhỏ.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_lavandin_oil', 'Tinh dầu oải hương lai (lavandin)', 'Lavandin oil', 'Lavandula Intermedia Flower/Leaf/Stem Oil', false, array['Lavandula Intermedia Flower/Leaf/Stem Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.1, 1, array['linalool', 'limonene', 'fragrance']::text[], 'Tinh dầu: chứa linalool, linalyl acetat, camphor, limonene – các chất gây dị ứng phải ghi nhãn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_sweet_orange_oil', 'Tinh dầu vỏ cam ngọt', 'Sweet orange peel oil', 'Citrus Aurantium Dulcis Peel Oil', false, array['Citrus Aurantium Dulcis Peel Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.1, 1, array['limonene', 'linalool', 'citral', 'fragrance']::text[], 'Tinh dầu: gần như toàn bộ là limonene, chứa linalool, citral – phải ghi nhãn; limonene oxy hoá dễ gây mẫn cảm.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_litsea_oil', 'Tinh dầu màng tang (litsea)', 'Litsea cubeba fruit oil', 'Litsea Cubeba Fruit Oil', false, array['Litsea Cubeba Fruit Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.3, array['citral', 'limonene', 'geraniol', 'linalool', 'fragrance']::text[], 'Tinh dầu: giàu citral (chất gây mẫn cảm mạnh), chứa limonene, geraniol, linalool – phải ghi nhãn; giữ mức thấp.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_neroli_oil', 'Tinh dầu hoa cam đắng (neroli)', 'Neroli oil', 'Citrus Aurantium Amara Flower Oil', false, array['Citrus Aurantium Amara Flower Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 0.5, array['linalool', 'limonene', 'geraniol', 'farnesol', 'fragrance']::text[], 'Tinh dầu: chứa linalool, limonene, geraniol, farnesol – các chất gây dị ứng phải ghi nhãn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens']::text[]),
  ('ing_cedarwood_oil', 'Tinh dầu tuyết tùng Atlas', 'Atlas cedarwood oil', 'Cedrus Atlantica Bark Oil', false, array['Cedrus Atlantica Bark Oil']::text[], array['fragrance', 'botanical_extract']::text[], 'cool_down', 0.05, 1, array['fragrance']::text[], 'Tinh dầu thuộc Phụ lục III/122 EU: phải ghi ''Cedrus Atlantica Oil/Extract'' trong bảng thành phần khi vượt ngưỡng ghi nhãn chất gây dị ứng.', 'plant', true, 'approved', array['src_cosing', 'src_eu_allergens', 'src_eu_annex_iii']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_benzoic_acid_rinse', 'ing_benzoic_acid', 'EU', 'Annex V/1', 'rinse_off', 2.5, 'as_acid', 1.0, '1,7% với sản phẩm răng miệng.', 'src_eu_annex_v', null),
  ('lim_benzoic_acid_leave', 'ing_benzoic_acid', 'EU', 'Annex V/1', 'leave_on', 0.5, 'as_acid', 1.0, null, 'src_eu_annex_v', null),
  ('lim_sorbic_acid', 'ing_sorbic_acid', 'EU', 'Annex V/4', 'all', 0.6, 'as_acid', 1.0, null, 'src_eu_annex_v', null),
  ('lim_potassium_benzoate', 'ing_potassium_benzoate', 'EU', 'Annex V/1a', 'all', 0.5, 'as_acid', 0.762, 'Cộng dồn với các benzoat khác.', 'src_eu_annex_v', null),
  ('lim_sodium_dehydroacetate', 'ing_sodium_dehydroacetate', 'EU', 'Annex V/13', 'all', 0.6, 'as_acid', 0.884, 'Không dùng trong bình xịt (aerosol).', 'src_eu_annex_v', null),
  ('lim_methylparaben', 'ing_methylparaben', 'EU', 'Annex V/12', 'all', 0.4, 'as_acid', 0.908, 'Tổng các paraben tối đa 0,8% (tính theo axit).', 'src_eu_annex_v', null),
  ('lim_ethylparaben', 'ing_ethylparaben', 'EU', 'Annex V/12', 'all', 0.4, 'as_acid', 0.831, 'Tổng các paraben tối đa 0,8% (tính theo axit).', 'src_eu_annex_v', null),
  ('lim_benzoic_acid_rinse_asean', 'ing_benzoic_acid', 'ASEAN', 'Annex VI', 'rinse_off', 2.5, 'as_acid', 1.0, '1,7% với sản phẩm răng miệng.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_benzoic_acid_leave_asean', 'ing_benzoic_acid', 'ASEAN', 'Annex VI', 'leave_on', 0.5, 'as_acid', 1.0, null, 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_sorbic_acid_asean', 'ing_sorbic_acid', 'ASEAN', 'Annex VI', 'all', 0.6, 'as_acid', 1.0, null, 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_potassium_benzoate_asean', 'ing_potassium_benzoate', 'ASEAN', 'Annex VI', 'all', 0.5, 'as_acid', 0.762, 'Cộng dồn với các benzoat khác.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_sodium_dehydroacetate_asean', 'ing_sodium_dehydroacetate', 'ASEAN', 'Annex VI', 'all', 0.6, 'as_acid', 0.884, 'Không dùng trong bình xịt (aerosol).', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_methylparaben_asean', 'ing_methylparaben', 'ASEAN', 'Annex VI', 'all', 0.4, 'as_acid', 0.908, 'Tổng các paraben tối đa 0,8% (tính theo axit).', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_ethylparaben_asean', 'ing_ethylparaben', 'ASEAN', 'Annex VI', 'all', 0.4, 'as_acid', 0.831, 'Tổng các paraben tối đa 0,8% (tính theo axit).', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.')
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng: vào hàng chờ duyệt như mọi cảnh báo của ban biên tập.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_benzoic_acid', 'ingredient', 'ing_benzoic_acid', 'warning', 'dosage', 'Axit benzoic: tối đa 0,5% với sản phẩm lưu trên da, 2,5% với sản phẩm rửa trôi (1,7% với sản phẩm răng miệng); chỉ hiệu quả ở pH ≤ 5,5.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_sorbic_acid', 'ingredient', 'ing_sorbic_acid', 'warning', 'dosage', 'Axit sorbic: tối đa 0,6%, tính chung với các muối sorbat; chỉ hiệu quả ở pH ≤ 5,5.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_potassium_benzoate', 'ingredient', 'ing_potassium_benzoate', 'warning', 'dosage', 'Kali benzoat: tối đa 0,5% tính theo axit benzoic (khoảng 0,65% muối); cộng dồn với các benzoat khác; chỉ hiệu quả ở pH ≤ 5,5.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_sodium_dehydroacetate', 'ingredient', 'ing_sodium_dehydroacetate', 'warning', 'dosage', 'Natri dehydroacetat: tối đa 0,6% tính theo axit dehydroacetic; không dùng trong sản phẩm dạng xịt.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_parabens', 'ingredient', 'ing_methylparaben', 'warning', 'dosage', 'Methylparaben: tối đa 0,4% (tính theo axit) khi dùng một paraben; tổng các paraben tối đa 0,8%.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ethylparaben', 'ingredient', 'ing_ethylparaben', 'warning', 'dosage', 'Ethylparaben: tối đa 0,4% (tính theo axit) khi dùng một paraben; tổng các paraben tối đa 0,8%.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_rosemary_oil', 'ingredient', 'ing_rosemary_oil', 'warning', 'allergy', 'Tinh dầu hương thảo: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_geranium_oil', 'ingredient', 'ing_geranium_oil', 'warning', 'allergy', 'Tinh dầu phong lữ: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_roman_chamomile_oil', 'ingredient', 'ing_roman_chamomile_oil', 'warning', 'allergy', 'Tinh dầu cúc La Mã: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ylang_ylang_oil', 'ingredient', 'ing_ylang_ylang_oil', 'warning', 'allergy', 'Tinh dầu ngọc lan tây: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_palmarosa_oil', 'ingredient', 'ing_palmarosa_oil', 'warning', 'allergy', 'Tinh dầu palmarosa: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_cornmint_oil', 'ingredient', 'ing_cornmint_oil', 'warning', 'allergy', 'Tinh dầu bạc hà Á: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_eucalyptus_oil', 'ingredient', 'ing_eucalyptus_oil', 'warning', 'allergy', 'Tinh dầu khuynh diệp: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_lavandin_oil', 'ingredient', 'ing_lavandin_oil', 'warning', 'allergy', 'Tinh dầu lavandin: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_sweet_orange_oil', 'ingredient', 'ing_sweet_orange_oil', 'warning', 'allergy', 'Tinh dầu vỏ cam ngọt: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_litsea_oil', 'ingredient', 'ing_litsea_oil', 'warning', 'allergy', 'Tinh dầu màng tang: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_neroli_oil', 'ingredient', 'ing_neroli_oil', 'warning', 'allergy', 'Tinh dầu neroli: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_cedarwood_oil', 'ingredient', 'ing_cedarwood_oil', 'warning', 'allergy', 'Tinh dầu tuyết tùng Atlas: tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.', array['src_eu_allergens']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng (chất đã có hướng dẫn danh mục thì chuyển sang thư viện; tinh dầu còn lại do ban biên tập viết).
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_benzoic_acid', 'Chất bảo quản (axit hữu cơ)', 3, 5, null, 'Hoà trong glycerin hoặc glycol trước, thêm vào pha nước nguội.', '{}'::text[], null, 'Mất hiệu lực khi pH trên khoảng 5,5.', null, 'Lưu trên da tối đa 0,5% (axit), rửa trôi 2,5% (EU). Kết hợp kali sorbat để phủ cả nấm.', '{}'::text[]),
  ('ing_sorbic_acid', 'Chất bảo quản (chống nấm)', 3, 5.5, null, 'Hoà trong glycol ấm.', '{}'::text[], null, 'Mất hiệu lực khi pH trên 6.', null, 'EU tối đa 0,6% (axit).', '{}'::text[]),
  ('ing_potassium_benzoate', 'Chất bảo quản (muối benzoat)', 3, 5.5, null, 'Pha nước.', '{}'::text[], null, 'Chỉ hiệu quả ở pH axit.', null, 'EU: 0,5% tính theo axit. Thời hạn thực tế cần thử thách vi sinh.', '{}'::text[]),
  ('ing_sodium_dehydroacetate', 'Chất bảo quản', 3, 6, null, 'Pha nước.', '{}'::text[], null, 'Không dùng trong sản phẩm xịt.', null, 'EU: tối đa 0,6% (tính theo axit).', '{}'::text[]),
  ('ing_methylparaben', 'Chất bảo quản (paraben)', 3, 8, null, 'Hoà trong glycol nóng hoặc pha nước 70 °C.', '{}'::text[], null, null, null, 'EU tối đa 0,4% (một paraben), 0,8% tổng paraben dạng este. Phối propylparaben hoặc phenoxyethanol để phủ nấm.', '{}'::text[]),
  ('ing_ethylparaben', 'Chất bảo quản (paraben)', 3, 8, null, 'Hoà trong glycol hoặc pha nước nóng.', '{}'::text[], null, null, null, 'EU: 0,4% (tính theo axit) cho một ester, tổng 0,8% khi phối paraben.', '{}'::text[]),
  ('ing_rosemary_oil', 'Tinh dầu hương thảo', null, null, null, 'Pha nguội; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Chứa camphor và chất gây dị ứng (limonene, linalool) phải ghi nhãn; tránh vùng mắt.', null, '0,1–0,5% trong sản phẩm lưu trên da.', '{}'::text[]),
  ('ing_geranium_oil', 'Tinh dầu tạo hương hoa (phong lữ)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia.', null, '0,05–0,5% trong sản phẩm lưu trên da; đến 1% với sản phẩm rửa trôi.', '{}'::text[]),
  ('ing_roman_chamomile_oil', 'Tinh dầu cúc La Mã', null, null, null, 'Pha nguội.', '{}'::text[], null, 'Có thể gây dị ứng họ Cúc; chứa chất gây dị ứng phải ghi nhãn.', null, null, '{}'::text[]),
  ('ing_ylang_ylang_oil', 'Tinh dầu tạo hương hoa (ngọc lan tây)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia. Chứa isoeugenol: dễ gây mẫn cảm, giữ mức thấp.', null, '0,05–0,3% trong sản phẩm lưu trên da; mùi rất mạnh.', '{}'::text[]),
  ('ing_palmarosa_oil', 'Tinh dầu palmarosa', null, null, null, 'Pha nguội.', '{}'::text[], null, 'Chứa geraniol phải ghi nhãn.', null, null, '{}'::text[]),
  ('ing_cornmint_oil', 'Tinh dầu bạc hà Á (tạo mát)', null, null, null, 'Pha nguội, hoà với chất hoà tan.', '{}'::text[], null, 'Không dùng cho trẻ nhỏ, tránh mắt; chứa chất gây dị ứng phải ghi nhãn.', null, null, '{}'::text[]),
  ('ing_eucalyptus_oil', 'Tinh dầu tạo hương mát (khuynh diệp)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia. Không thoa gần mũi, mặt trẻ nhỏ.', null, '0,1–1% trong sản phẩm cơ thể, rửa trôi; thấp hơn cho mặt.', '{}'::text[]),
  ('ing_lavandin_oil', 'Tinh dầu tạo hương thảo mộc (lavandin)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia.', null, '0,1–1%; nhiều camphor hơn oải hương thật, mùi gắt hơn. Dễ oxy hoá: chai tối, kèm tocopherol.', '{}'::text[]),
  ('ing_sweet_orange_oil', 'Tinh dầu tạo hương cam', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia. Dùng tinh dầu mới, chai tối, kèm tocopherol vì limonene bị oxy hoá thành chất gây mẫn cảm.', null, '0,1–1%; mùi bay nhanh.', '{}'::text[]),
  ('ing_litsea_oil', 'Tinh dầu tạo hương chanh (màng tang)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia. Citral dễ gây mẫn cảm: giữ dưới khoảng 0,3% trong sản phẩm lưu trên da.', null, '0,05–0,3%.', '{}'::text[]),
  ('ing_neroli_oil', 'Tinh dầu tạo hương hoa (neroli)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia.', null, '0,05–0,5%; giá cao, thường pha loãng sẵn trong dầu nền.', '{}'::text[]),
  ('ing_cedarwood_oil', 'Tinh dầu tạo hương gỗ (tuyết tùng)', null, null, null, 'Pha nguội dưới 40 °C; hoà với chất hoà tan nếu là sản phẩm nước.', '{}'::text[], null, 'Không dùng nguyên chất lên da; tránh mắt, niêm mạc; không dùng cho trẻ dưới 3 tuổi và phụ nữ mang thai khi chưa hỏi chuyên gia. Theo Phụ lục III/122 EU phải ghi tên trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi).', null, '0,05–1%; hay dùng trong dầu gội, sản phẩm cho nam. Nguyên liệu phải có chỉ số peroxide dưới 10 mmol/L (Phụ lục III/122).', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_benzoic_acid', '{}'::text[], null, null),
  ('ing_sorbic_acid', '{}'::text[], null, null),
  ('ing_potassium_benzoate', '{}'::text[], null, null),
  ('ing_sodium_dehydroacetate', '{}'::text[], null, null),
  ('ing_methylparaben', '{}'::text[], null, null),
  ('ing_ethylparaben', '{}'::text[], null, null),
  ('ing_rosemary_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_geranium_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_roman_chamomile_oil', '{essential_oil,soothing}'::text[], 0.5, null),
  ('ing_ylang_ylang_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_palmarosa_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_cornmint_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_eucalyptus_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_lavandin_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_sweet_orange_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_litsea_oil', '{essential_oil}'::text[], 0.3, null),
  ('ing_neroli_oil', '{essential_oil}'::text[], 0.5, null),
  ('ing_cedarwood_oil', '{essential_oil}'::text[], 0.5, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'anthemisnobilisfloweroil',
  'benzoicacid',
  'cymbopogonmartinioil',
  'ethylparaben',
  'menthaarvensisleafoil',
  'methylparaben',
  'potassiumbenzoate',
  'rosmarinusofficinalisleafoil',
  'sodiumdehydroacetate',
  'sorbicacid'
);

-- Quản trị viên đã duyệt 18 cảnh báo này (16/12/2026). Chỉ chuyển những cảnh báo còn chờ duyệt; ghi lại vào moderation_events
-- giống review_warning(). seed.sql vẫn để mọi cảnh báo ở trạng thái chờ duyệt cho bản cài mới.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved',
         reviewed_by = (select id from admin),
         reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.8.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_benzoic_acid', 'wrn_i_sorbic_acid', 'wrn_i_potassium_benzoate', 'wrn_i_sodium_dehydroacetate',
                  'wrn_i_parabens', 'wrn_i_ethylparaben', 'wrn_i_rosemary_oil', 'wrn_i_geranium_oil', 'wrn_i_roman_chamomile_oil',
                  'wrn_i_ylang_ylang_oil', 'wrn_i_palmarosa_oil', 'wrn_i_cornmint_oil', 'wrn_i_eucalyptus_oil', 'wrn_i_lavandin_oil',
                  'wrn_i_sweet_orange_oil', 'wrn_i_litsea_oil', 'wrn_i_neroli_oil', 'wrn_i_cedarwood_oil')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.8.0.' from upd;
