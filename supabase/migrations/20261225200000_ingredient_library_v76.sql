-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.56.0): 46 nguyên liệu (sáp hoa, dầu nền, khoáng sét, đá quý, polyme trang điểm, hoạt chất mọc tóc, nguyên liệu động vật, chất lọc UV, chất bảo quản),
-- kèm giới hạn EU và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_rosa_damascena_flower_cera', 'Sáp hoa hồng', 'Rose flower wax', 'Rosa Damascena Flower Cera', false, array['Rosa Damascena Flower Cera']::text[], array['wax', 'fragrance']::text[], 'oil', 0.5, 10.0, array['citronellol', 'geraniol', 'fragrance']::text[], 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute). Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_jasminum_grandiflorum_flower_cera', 'Sáp hoa nhài', 'Jasmine flower wax', 'Jasminum Grandiflorum Flower Cera', false, array['Jasminum Grandiflorum Flower Cera']::text[], array['wax', 'fragrance']::text[], 'oil', 0.5, 10.0, array['benzyl_benzoate', 'fragrance']::text[], 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute). Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_lavandula_angustifolia_flower_cera', 'Sáp hoa oải hương', 'Lavender flower wax', 'Lavandula Angustifolia Flower Cera', false, array['Lavandula Angustifolia Flower Cera']::text[], array['wax', 'fragrance']::text[], 'oil', 0.5, 10.0, array['linalool', 'fragrance']::text[], 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute). Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_polianthes_tuberosa_flower_cera', 'Sáp hoa huệ', 'Tuberose flower wax', 'Polianthes Tuberosa Flower Cera', false, array['Polianthes Tuberosa Flower Cera']::text[], array['wax', 'fragrance']::text[], 'oil', 0.5, 10.0, array['fragrance']::text[], 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute). Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_citrus_aurantium_dulcis_peel_cera', 'Sáp vỏ cam', 'Orange peel wax', 'Citrus Aurantium Dulcis Peel Cera', false, array['Citrus Aurantium Dulcis Peel Cera']::text[], array['wax', 'fragrance']::text[], 'oil', 0.5, 10.0, array['limonene', 'fragrance']::text[], 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute). Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền. Màu vàng cam.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_c18_36_acid_triglyceride', 'Triglycerid axit C18-36', 'C18-36 acid triglyceride', 'C18-36 Acid Triglyceride', false, array['C18-36 Acid Triglyceride']::text[], array['wax', 'thickener']::text[], 'oil', 1.0, 10.0, '{}'::text[], 'Sáp thực vật cứng thay sáp ong. Tạo độ cứng cho son, sáp.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_brassica_napus_seed_oil', 'Dầu hạt cải (canola)', 'Canola oil', 'Brassica Napus Seed Oil', false, array['Brassica Napus Seed Oil']::text[], array['emollient']::text[], 'oil', 5.0, 50.0, '{}'::text[], 'Dầu nền rẻ, giàu oleic. Dùng nhiều trong xà phòng.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_gossypium_herbaceum_seed_oil', 'Dầu hạt bông', 'Cottonseed oil', 'Gossypium Herbaceum Seed Oil', false, array['Gossypium Herbaceum Seed Oil']::text[], array['emollient']::text[], 'oil', 5.0, 30.0, '{}'::text[], 'Dầu nền giàu linoleic.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_hydrogenated_cottonseed_oil', 'Dầu hạt bông hydro hoá', 'Hydrogenated cottonseed oil', 'Hydrogenated Cottonseed Oil', false, array['Hydrogenated Cottonseed Oil']::text[], array['butter', 'thickener']::text[], 'oil', 1.0, 10.0, '{}'::text[], 'Chất béo cứng tạo độ đặc.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_sepiolite', 'Sepiolit', 'Sepiolite', 'Sepiolite', false, array['Sepiolite']::text[], array['thickener']::text[], 'solid', 1.0, 20.0, '{}'::text[], 'Khoáng sét hút dầu. Dạng sợi; dùng cho mặt nạ, phấn.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_attapulgite', 'Attapulgit', 'Attapulgite', 'Attapulgite', false, array['Attapulgite']::text[], array['thickener']::text[], 'solid', 1.0, 20.0, '{}'::text[], 'Khoáng sét làm đặc, hút dầu. Giữ huyền phù bột.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_solum_fullonum', 'Đất tẩy (Fuller''s earth)', 'Fuller''s earth', 'Solum Fullonum', false, array['Solum Fullonum']::text[], array['thickener']::text[], 'solid', 5.0, 50.0, '{}'::text[], 'Đất sét hút dầu mạnh. Dùng cho mặt nạ da dầu, dầu gội khô.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_maris_limus', 'Bùn biển (bùn Biển Chết)', 'Sea mud', 'Maris Limus', false, array['Maris Limus']::text[], array['botanical_extract']::text[], 'solid', 10.0, 100.0, '{}'::text[], 'Bùn khoáng làm sạch, giàu khoáng. Dùng cho mặt nạ, quấn bùn.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_sericite', 'Sericit', 'Sericite', 'Sericite', false, array['Sericite']::text[], array['thickener']::text[], 'solid', 5.0, 50.0, '{}'::text[], 'Bột khoáng mịn, mượt cho phấn. Một dạng mica hạt nhỏ; tạo độ bám, mờ.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_platinum_powder', 'Bột bạch kim', 'Platinum powder', 'Platinum Powder', false, array['Platinum Powder']::text[], array['colorant']::text[], 'solid', 0.001, 0.1, '{}'::text[], 'Bột kim loại quý (mang tính quảng cáo). Tác dụng chống lão hoá chưa được chứng minh.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_colloidal_platinum', 'Bạch kim keo', 'Colloidal platinum', 'Colloidal Platinum', false, array['Colloidal Platinum']::text[], array['active']::text[], 'cool_down', 0.001, 0.1, '{}'::text[], 'Bạch kim dạng keo (mang tính quảng cáo). Thường là hạt nano.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_colloidal_gold', 'Vàng keo', 'Colloidal gold', 'Colloidal Gold', false, array['Colloidal Gold']::text[], array['active']::text[], 'cool_down', 0.001, 0.1, '{}'::text[], 'Vàng dạng keo (mang tính quảng cáo). Thường là hạt nano; màu đỏ tía.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_diamond_powder', 'Bột kim cương', 'Diamond powder', 'Diamond Powder', false, array['Diamond Powder']::text[], array['exfoliant']::text[], 'solid', 0.01, 1.0, '{}'::text[], 'Bột tạo hiệu ứng ánh sáng, tẩy da chết rất mịn. Chủ yếu mang tính quảng cáo.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_sapphire_powder', 'Bột sapphire', 'Sapphire powder', 'Sapphire Powder', false, array['Sapphire Powder']::text[], array['exfoliant']::text[], 'solid', 0.01, 1.0, '{}'::text[], 'Bột đá quý (mang tính quảng cáo). Thành phần chính là nhôm oxit.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_ruby_powder', 'Bột hồng ngọc', 'Ruby powder', 'Ruby Powder', false, array['Ruby Powder']::text[], array['exfoliant']::text[], 'solid', 0.01, 1.0, '{}'::text[], 'Bột đá quý (mang tính quảng cáo). Thành phần chính là nhôm oxit.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_malachite_extract', 'Chiết xuất malachit', 'Malachite extract', 'Malachite Extract', false, array['Malachite Extract']::text[], array['active']::text[], 'cool_down', 0.01, 1.0, '{}'::text[], 'Khoáng giàu đồng, chống oxy hoá. Màu xanh lục.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_amethyst_powder', 'Bột thạch anh tím', 'Amethyst powder', 'Amethyst Powder', false, array['Amethyst Powder']::text[], array['exfoliant']::text[], 'solid', 0.01, 1.0, '{}'::text[], 'Bột đá quý (mang tính quảng cáo). Thành phần chính là silica.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_fullerenes', 'Fulleren', 'Fullerenes', 'Fullerenes', false, array['Fullerenes']::text[], array['antioxidant', 'active']::text[], 'cool_down', 0.0001, 0.01, '{}'::text[], 'Chất chống oxy hoá dạng lồng carbon. Thường bán dạng phức với PVP hoặc dầu.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_methyl_methacrylate_crosspolymer', 'Methyl methacrylat crosspolymer', 'Methyl methacrylate crosspolymer', 'Methyl Methacrylate Crosspolymer', false, array['Methyl Methacrylate Crosspolymer']::text[], array['thickener']::text[], 'solid', 1.0, 10.0, '{}'::text[], 'Hạt cầu tạo mờ, mịn. Làm mờ lỗ chân lông, giảm bóng.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_hdi_trimethylol_hexyllactone_crosspolymer', 'HDI/trimethylol hexyllacton crosspolymer', 'HDI/trimethylol hexyllactone crosspolymer', 'HDI/Trimethylol Hexyllactone Crosspolymer', false, array['HDI/Trimethylol Hexyllactone Crosspolymer']::text[], array['thickener']::text[], 'solid', 1.0, 10.0, '{}'::text[], 'Hạt cầu mềm làm mờ, tạo cảm giác mịn. Thường bán kèm silica.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_corn_starch_modified', 'Tinh bột ngô biến tính', 'Corn starch modified', 'Corn Starch Modified', false, array['Corn Starch Modified']::text[], array['thickener']::text[], 'solid', 1.0, 30.0, '{}'::text[], 'Bột hút dầu, tạo cảm giác khô. Thay talc trong phấn, dầu gội khô.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_trifolium_pratense_flower_extract', 'Chiết xuất hoa cỏ ba lá đỏ', 'Red clover flower extract', 'Trifolium Pratense Flower Extract', false, array['Trifolium Pratense Flower Extract']::text[], array['botanical_extract']::text[], 'cool_down', 0.5, 5.0, '{}'::text[], 'Chiết xuất chứa biochanin A, giảm rụng tóc. Isoflavone; thành phần của các phức hợp chống rụng tóc. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pygeum_africanum_bark_extract', 'Chiết xuất vỏ mận châu Phi (pygeum)', 'Pygeum bark extract', 'Pygeum Africanum Bark Extract', false, array['Pygeum Africanum Bark Extract']::text[], array['botanical_extract']::text[], 'cool_down', 0.5, 5.0, '{}'::text[], 'Chiết xuất ức chế 5-alpha reductase. Loài trong phụ lục II CITES. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_cucurbita_pepo_seed_extract', 'Chiết xuất hạt bí ngô', 'Pumpkin seed extract', 'Cucurbita Pepo Seed Extract', false, array['Cucurbita Pepo Seed Extract']::text[], array['botanical_extract']::text[], 'cool_down', 0.5, 5.0, '{}'::text[], 'Chiết xuất hỗ trợ giảm rụng tóc. Giàu phytosterol, kẽm. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_cinchona_succirubra_bark_extract', 'Chiết xuất vỏ canh-ki-na', 'Red cinchona bark extract', 'Cinchona Succirubra Bark Extract', false, array['Cinchona Succirubra Bark Extract']::text[], array['botanical_extract']::text[], 'cool_down', 0.1, 2.0, '{}'::text[], 'Chiết xuất bổ tóc truyền thống. Chứa quinin, chất bị EU giới hạn (Phụ lục III/21: 0,5% dầu gội, 0,2% lotion tóc, tính theo quinin). Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_biochanin_a', 'Biochanin A', 'Biochanin A', 'Biochanin A', false, array['Biochanin A']::text[], array['active']::text[], 'cool_down', 0.01, 0.5, '{}'::text[], 'Isoflavone giảm rụng tóc. Phytoestrogen nhẹ.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_procyanidin_b_2', 'Procyanidin B-2', 'Procyanidin B-2', 'Procyanidin B-2', false, array['Procyanidin B-2']::text[], array['active', 'antioxidant']::text[], 'cool_down', 0.1, 1.0, '{}'::text[], 'Polyphenol kích thích mọc tóc. Từ vỏ táo.', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_pyrrolidinyl_diaminopyrimidine_oxide', 'Pyrrolidinyl diaminopyrimidin oxit (Triaminodil)', 'Pyrrolidinyl diaminopyrimidine oxide', 'Pyrrolidinyl Diaminopyrimidine Oxide', false, array['Pyrrolidinyl Diaminopyrimidine Oxide']::text[], array['active']::text[], 'cool_down', 0.5, 1.5, '{}'::text[], 'Hoạt chất giảm rụng tóc. Cấu trúc gần minoxidil nhưng là chất mỹ phẩm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_benzyl_nicotinate', 'Benzyl nicotinat', 'Benzyl nicotinate', 'Benzyl Nicotinate', false, array['Benzyl Nicotinate']::text[], array['active']::text[], 'cool_down', 0.01, 0.5, '{}'::text[], 'Chất làm ấm, tăng vi tuần hoàn. Dùng trong lotion kích thích mọc tóc, kem làm ấm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_micrococcus_lysate', 'Dịch ly giải Micrococcus', 'Micrococcus lysate', 'Micrococcus Lysate', false, array['Micrococcus Lysate']::text[], array['active']::text[], 'cool_down', 0.5, 3.0, '{}'::text[], 'Enzyme sửa chữa DNA (endonuclease). Thường bán dạng liposome.', 'fermented', true, 'approved', array['src_cosing']::text[]),
  ('ing_arabidopsis_thaliana_extract', 'Chiết xuất cải Arabidopsis', 'Arabidopsis extract', 'Arabidopsis Thaliana Extract', false, array['Arabidopsis Thaliana Extract']::text[], array['botanical_extract']::text[], 'cool_down', 0.5, 5.0, '{}'::text[], 'Chiết xuất chứa enzyme sửa chữa DNA. Thường bán dạng liposome. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', 'plant', true, 'approved', array['src_cosing']::text[]),
  ('ing_isoamyl_p_methoxycinnamate', 'Isoamyl p-methoxycinnamat (amiloxate)', 'Isoamyl p-methoxycinnamate', 'Isoamyl p-Methoxycinnamate', false, array['Isoamyl p-Methoxycinnamate']::text[], array['active']::text[], 'oil', 2.0, 10.0, '{}'::text[], 'Chất lọc UVB tan trong dầu.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_ethylhexyl_dimethyl_paba', 'Ethylhexyl dimethyl PABA (padimate O)', 'Ethylhexyl dimethyl PABA', 'Ethylhexyl Dimethyl PABA', false, array['Ethylhexyl Dimethyl PABA']::text[], array['active']::text[], 'oil', 2.0, 8.0, '{}'::text[], 'Chất lọc UVB tan trong dầu.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_2_bromo_2_nitropropane_1_3_diol', 'Bronopol', '2-Bromo-2-nitropropane-1,3-diol', '2-Bromo-2-Nitropropane-1,3-Diol', false, array['2-Bromo-2-Nitropropane-1,3-Diol']::text[], array['preservative']::text[], 'cool_down', 0.01, 0.1, '{}'::text[], 'Chất bảo quản phổ rộng.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v']::text[]),
  ('ing_apis_mellifera_venom', 'Nọc ong', 'Bee venom', 'Apis Mellifera Venom', false, array['Apis Mellifera Venom']::text[], array['active']::text[], 'cool_down', 0.01, 0.1, array['bee_venom']::text[], 'Nọc ong gây phản ứng làm căng da. Chứa melittin; tác dụng "botox tự nhiên" chưa được chứng minh rõ.', 'animal', false, 'approved', array['src_cosing']::text[]),
  ('ing_mink_oil', 'Dầu chồn', 'Mink oil', 'Mink Oil', false, array['Mink Oil']::text[], array['emollient']::text[], 'oil', 1.0, 10.0, '{}'::text[], 'Dầu động vật giàu palmitoleic. Nhiều thương hiệu tránh dùng vì lý do đạo đức.', 'animal', false, 'approved', array['src_cosing']::text[]),
  ('ing_lard', 'Mỡ lợn', 'Lard', 'Lard', false, array['Lard']::text[], array['emollient']::text[], 'oil', 10.0, 60.0, '{}'::text[], 'Chất béo xà phòng truyền thống. Tạo bánh xà phòng cứng, bọt kem.', 'animal', false, 'approved', array['src_cosing']::text[]),
  ('ing_hydrolyzed_sericin', 'Sericin thuỷ phân', 'Hydrolyzed sericin', 'Hydrolyzed Sericin', false, array['Hydrolyzed Sericin']::text[], array['conditioning', 'humectant']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Protein tơ tằm thuỷ phân dưỡng ẩm.', 'animal', false, 'approved', array['src_cosing']::text[]),
  ('ing_hydrolyzed_potato_protein', 'Protein khoai tây thuỷ phân', 'Hydrolyzed potato protein', 'Hydrolyzed Potato Protein', false, array['Hydrolyzed Potato Protein']::text[], array['conditioning']::text[], 'water', 0.5, 3.0, '{}'::text[], 'Protein thực vật dưỡng tóc.', 'plant_derived_modified', true, 'approved', array['src_cosing']::text[]),
  ('ing_casein', 'Casein', 'Casein', 'Casein', false, array['Casein']::text[], array['conditioning']::text[], 'water', 0.5, 5.0, array['milk']::text[], 'Protein sữa tạo màng.', 'animal', false, 'approved', array['src_cosing']::text[]),
  ('ing_buttermilk_powder', 'Bột sữa bơ', 'Buttermilk powder', 'Buttermilk Powder', false, array['Buttermilk Powder']::text[], array['active', 'conditioning']::text[], 'solid', 1.0, 10.0, array['milk']::text[], 'Bột sữa chứa axit lactic dịu nhẹ. Dùng cho mặt nạ, bom tắm, xà phòng sữa.', 'animal', false, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_isoamyl_p_methoxycinnamate', 'ing_isoamyl_p_methoxycinnamate', 'EU', 'Annex VI/27', 'all', 10.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_ethylhexyl_dimethyl_paba', 'ing_ethylhexyl_dimethyl_paba', 'EU', 'Annex VI/8', 'all', 8.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_2_bromo_2_nitropropane_1_3_diol', 'ing_2_bromo_2_nitropropane_1_3_diol', 'EU', 'Annex V/21', 'all', 0.1, 'as_is', 1.0, 'Tránh tạo nitrosamin.', 'src_eu_annex_v', null)
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_2_bromo_2_nitropropane_1_3_diol', 'ingredient', 'ing_2_bromo_2_nitropropane_1_3_diol', 'warning', 'process', 'Bronopol: EU giới hạn 0,1% (Phụ lục V/21); không phối với amin (TEA, DEA, MEA) vì tạo nitrosamin; có thể giải phóng formaldehyd khi phân huỷ.', array['src_opencosmetic_editorial', 'src_eu_annex_v']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_apis_mellifera_venom', 'ingredient', 'ing_apis_mellifera_venom', 'danger', 'allergy', 'Nọc ong: người dị ứng ong có thể bị sốc phản vệ; luôn thử trên vùng nhỏ, ghi rõ trên nhãn.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_cinchona_succirubra_bark_extract', 'ingredient', 'ing_cinchona_succirubra_bark_extract', 'info', 'legal', 'Chiết xuất canh-ki-na chứa quinin; EU giới hạn quinin 0,5% trong dầu gội và 0,2% trong lotion tóc (Phụ lục III/21).', array['src_opencosmetic_editorial', 'src_eu_annex_iii']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_platinum_powder', 'ingredient', 'ing_platinum_powder', 'info', 'misconception', 'Bột, keo kim loại quý và đá quý (bạch kim, vàng, kim cương, sapphire, hồng ngọc, thạch anh tím) chủ yếu mang tính quảng cáo; chưa có bằng chứng chống lão hoá.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_pygeum_africanum_bark_extract', 'ingredient', 'ing_pygeum_africanum_bark_extract', 'info', 'legal', 'Pygeum (Prunus africana) thuộc phụ lục II CITES; chỉ dùng nguồn có giấy tờ hợp pháp.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ethylhexyl_dimethyl_paba', 'ingredient', 'ing_ethylhexyl_dimethyl_paba', 'info', 'allergy', 'Padimate O (dẫn xuất PABA) có thể gây dị ứng, nhạy cảm ánh sáng; ngày nay ít dùng.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_rosa_damascena_flower_cera', 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute)', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', '{}'::text[]),
  ('ing_jasminum_grandiflorum_flower_cera', 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute)', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', '{}'::text[]),
  ('ing_lavandula_angustifolia_flower_cera', 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute)', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', '{}'::text[]),
  ('ing_polianthes_tuberosa_flower_cera', 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute)', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền.', '{}'::text[]),
  ('ing_citrus_aurantium_dulcis_peel_cera', 'Sáp hoa thơm (phần sáp còn lại khi chiết absolute)', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Dùng cho nước hoa khô, son dưỡng; mùi hoa nhẹ, bền. Màu vàng cam.', '{}'::text[]),
  ('ing_c18_36_acid_triglyceride', 'Sáp thực vật cứng thay sáp ong', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Tạo độ cứng cho son, sáp.', '{}'::text[]),
  ('ing_brassica_napus_seed_oil', 'Dầu nền rẻ, giàu oleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, null, null, 'Dùng nhiều trong xà phòng.', '{}'::text[]),
  ('ing_gossypium_herbaceum_seed_oil', 'Dầu nền giàu linoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Dễ ôi; thêm tocopherol.', null, null, '{}'::text[]),
  ('ing_hydrogenated_cottonseed_oil', 'Chất béo cứng tạo độ đặc', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_sepiolite', 'Khoáng sét hút dầu', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Dạng sợi; dùng cho mặt nạ, phấn.', '{}'::text[]),
  ('ing_attapulgite', 'Khoáng sét làm đặc, hút dầu', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Giữ huyền phù bột.', '{}'::text[]),
  ('ing_solum_fullonum', 'Đất sét hút dầu mạnh', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Dùng cho mặt nạ da dầu, dầu gội khô.', '{}'::text[]),
  ('ing_maris_limus', 'Bùn khoáng làm sạch, giàu khoáng', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Dùng cho mặt nạ, quấn bùn.', '{}'::text[]),
  ('ing_sericite', 'Bột khoáng mịn, mượt cho phấn', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Một dạng mica hạt nhỏ; tạo độ bám, mờ.', '{}'::text[]),
  ('ing_platinum_powder', 'Bột kim loại quý (mang tính quảng cáo)', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Tác dụng chống lão hoá chưa được chứng minh.', '{}'::text[]),
  ('ing_colloidal_platinum', 'Bạch kim dạng keo (mang tính quảng cáo)', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Thường là hạt nano.', '{}'::text[]),
  ('ing_colloidal_gold', 'Vàng dạng keo (mang tính quảng cáo)', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Thường là hạt nano; màu đỏ tía.', '{}'::text[]),
  ('ing_diamond_powder', 'Bột tạo hiệu ứng ánh sáng, tẩy da chết rất mịn', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Chủ yếu mang tính quảng cáo.', '{}'::text[]),
  ('ing_sapphire_powder', 'Bột đá quý (mang tính quảng cáo)', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Thành phần chính là nhôm oxit.', '{}'::text[]),
  ('ing_ruby_powder', 'Bột đá quý (mang tính quảng cáo)', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Thành phần chính là nhôm oxit.', '{}'::text[]),
  ('ing_malachite_extract', 'Khoáng giàu đồng, chống oxy hoá', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Màu xanh lục.', '{}'::text[]),
  ('ing_amethyst_powder', 'Bột đá quý (mang tính quảng cáo)', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Thành phần chính là silica.', '{}'::text[]),
  ('ing_fullerenes', 'Chất chống oxy hoá dạng lồng carbon', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Thường bán dạng phức với PVP hoặc dầu.', '{}'::text[]),
  ('ing_methyl_methacrylate_crosspolymer', 'Hạt cầu tạo mờ, mịn', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Làm mờ lỗ chân lông, giảm bóng.', '{}'::text[]),
  ('ing_hdi_trimethylol_hexyllactone_crosspolymer', 'Hạt cầu mềm làm mờ, tạo cảm giác mịn', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Thường bán kèm silica.', '{}'::text[]),
  ('ing_corn_starch_modified', 'Bột hút dầu, tạo cảm giác khô', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, null, null, 'Thay talc trong phấn, dầu gội khô.', '{}'::text[]),
  ('ing_trifolium_pratense_flower_extract', 'Chiết xuất chứa biochanin A, giảm rụng tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Isoflavone; thành phần của các phức hợp chống rụng tóc. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', '{}'::text[]),
  ('ing_pygeum_africanum_bark_extract', 'Chiết xuất ức chế 5-alpha reductase', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Loài trong phụ lục II CITES. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', '{}'::text[]),
  ('ing_cucurbita_pepo_seed_extract', 'Chiết xuất hỗ trợ giảm rụng tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Giàu phytosterol, kẽm. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', '{}'::text[]),
  ('ing_cinchona_succirubra_bark_extract', 'Chiết xuất bổ tóc truyền thống', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Chứa quinin, chất bị EU giới hạn (Phụ lục III/21: 0,5% dầu gội, 0,2% lotion tóc, tính theo quinin). Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', '{}'::text[]),
  ('ing_biochanin_a', 'Isoflavone giảm rụng tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Phytoestrogen nhẹ.', '{}'::text[]),
  ('ing_procyanidin_b_2', 'Polyphenol kích thích mọc tóc', null, null, null, 'Hoà vào pha nước ở giai đoạn nguội.', '{}'::text[], null, null, null, 'Từ vỏ táo.', '{}'::text[]),
  ('ing_pyrrolidinyl_diaminopyrimidine_oxide', 'Hoạt chất giảm rụng tóc', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Cấu trúc gần minoxidil nhưng là chất mỹ phẩm.', '{}'::text[]),
  ('ing_benzyl_nicotinate', 'Chất làm ấm, tăng vi tuần hoàn', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, 'Gây đỏ, nóng; tránh mặt, niêm mạc.', null, 'Dùng trong lotion kích thích mọc tóc, kem làm ấm.', '{}'::text[]),
  ('ing_micrococcus_lysate', 'Enzyme sửa chữa DNA (endonuclease)', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Thường bán dạng liposome.', '{}'::text[]),
  ('ing_arabidopsis_thaliana_extract', 'Chiết xuất chứa enzyme sửa chữa DNA', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, null, null, 'Thường bán dạng liposome. Dùng theo hướng dẫn nhà cung cấp (chiết xuất nước, glycerin hoặc glycol).', '{}'::text[]),
  ('ing_isoamyl_p_methoxycinnamate', 'Chất lọc UVB tan trong dầu', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_ethylhexyl_dimethyl_paba', 'Chất lọc UVB tan trong dầu', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, 'Có thể gây dị ứng; ngày nay ít dùng.', null, null, '{}'::text[]),
  ('ing_2_bromo_2_nitropropane_1_3_diol', 'Chất bảo quản phổ rộng', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, 'Không phối với amin (TEA, DEA, MEA); có thể giải phóng formaldehyd.', null, null, '{}'::text[]),
  ('ing_apis_mellifera_venom', 'Nọc ong gây phản ứng làm căng da', null, null, null, 'Thêm ở giai đoạn nguội (dưới 40 °C).', '{}'::text[], null, 'Người dị ứng ong tuyệt đối không dùng.', null, 'Chứa melittin; tác dụng "botox tự nhiên" chưa được chứng minh rõ.', '{}'::text[]),
  ('ing_mink_oil', 'Dầu động vật giàu palmitoleic', null, null, null, 'Thêm vào pha dầu khi đã nguội bớt (dưới 60 °C).', '{}'::text[], null, null, null, 'Nhiều thương hiệu tránh dùng vì lý do đạo đức.', '{}'::text[]),
  ('ing_lard', 'Chất béo xà phòng truyền thống', null, null, null, 'Thêm vào pha dầu, đun cùng dầu khoảng 70–75 °C.', '{}'::text[], null, null, null, 'Tạo bánh xà phòng cứng, bọt kem.', '{}'::text[]),
  ('ing_hydrolyzed_sericin', 'Protein tơ tằm thuỷ phân dưỡng ẩm', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_hydrolyzed_potato_protein', 'Protein thực vật dưỡng tóc', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_casein', 'Protein sữa tạo màng', null, null, null, 'Hoà vào pha nước.', '{}'::text[], null, 'Người dị ứng sữa nên tránh.', null, null, '{}'::text[]),
  ('ing_buttermilk_powder', 'Bột sữa chứa axit lactic dịu nhẹ', null, null, null, 'Trộn khô với bột, hoặc phân tán vào pha nước.', '{}'::text[], null, 'Người dị ứng sữa nên tránh.', null, 'Dùng cho mặt nạ, bom tắm, xà phòng sữa.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_rosa_damascena_flower_cera', '{}'::text[], null, null),
  ('ing_jasminum_grandiflorum_flower_cera', '{}'::text[], null, null),
  ('ing_lavandula_angustifolia_flower_cera', '{}'::text[], null, null),
  ('ing_polianthes_tuberosa_flower_cera', '{}'::text[], null, null),
  ('ing_citrus_aurantium_dulcis_peel_cera', '{}'::text[], null, null),
  ('ing_c18_36_acid_triglyceride', '{}'::text[], null, null),
  ('ing_brassica_napus_seed_oil', '{}'::text[], null, null),
  ('ing_gossypium_herbaceum_seed_oil', '{}'::text[], null, null),
  ('ing_hydrogenated_cottonseed_oil', '{}'::text[], null, null),
  ('ing_sepiolite', '{}'::text[], null, null),
  ('ing_attapulgite', '{}'::text[], null, null),
  ('ing_solum_fullonum', '{}'::text[], null, null),
  ('ing_maris_limus', '{}'::text[], null, null),
  ('ing_sericite', '{}'::text[], null, null),
  ('ing_platinum_powder', '{}'::text[], null, null),
  ('ing_colloidal_platinum', '{}'::text[], null, null),
  ('ing_colloidal_gold', '{}'::text[], null, null),
  ('ing_diamond_powder', '{}'::text[], null, null),
  ('ing_sapphire_powder', '{}'::text[], null, null),
  ('ing_ruby_powder', '{}'::text[], null, null),
  ('ing_malachite_extract', '{}'::text[], null, null),
  ('ing_amethyst_powder', '{}'::text[], null, null),
  ('ing_fullerenes', '{}'::text[], null, null),
  ('ing_methyl_methacrylate_crosspolymer', '{}'::text[], null, null),
  ('ing_hdi_trimethylol_hexyllactone_crosspolymer', '{}'::text[], null, null),
  ('ing_corn_starch_modified', '{}'::text[], null, null),
  ('ing_trifolium_pratense_flower_extract', '{}'::text[], null, null),
  ('ing_pygeum_africanum_bark_extract', '{}'::text[], null, null),
  ('ing_cucurbita_pepo_seed_extract', '{}'::text[], null, null),
  ('ing_cinchona_succirubra_bark_extract', '{}'::text[], null, null),
  ('ing_biochanin_a', '{}'::text[], null, null),
  ('ing_procyanidin_b_2', '{}'::text[], null, null),
  ('ing_pyrrolidinyl_diaminopyrimidine_oxide', '{}'::text[], null, null),
  ('ing_benzyl_nicotinate', '{}'::text[], null, null),
  ('ing_micrococcus_lysate', '{}'::text[], null, null),
  ('ing_arabidopsis_thaliana_extract', '{}'::text[], null, null),
  ('ing_isoamyl_p_methoxycinnamate', '{}'::text[], null, null),
  ('ing_ethylhexyl_dimethyl_paba', '{}'::text[], null, null),
  ('ing_2_bromo_2_nitropropane_1_3_diol', '{}'::text[], null, null),
  ('ing_apis_mellifera_venom', '{}'::text[], null, null),
  ('ing_mink_oil', '{}'::text[], null, null),
  ('ing_lard', '{}'::text[], null, null),
  ('ing_hydrolyzed_sericin', '{}'::text[], null, null),
  ('ing_hydrolyzed_potato_protein', '{}'::text[], null, null),
  ('ing_casein', '{}'::text[], null, null),
  ('ing_buttermilk_powder', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.56.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_2_bromo_2_nitropropane_1_3_diol', 'wrn_i_apis_mellifera_venom', 'wrn_i_cinchona_succirubra_bark_extract', 'wrn_i_platinum_powder', 'wrn_i_pygeum_africanum_bark_extract', 'wrn_i_ethylhexyl_dimethyl_paba')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.56.0.' from upd;
