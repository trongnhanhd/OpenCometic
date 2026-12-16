-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.12.0): 25 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

-- Nguồn mới: Phụ lục VI (chất lọc UV).
insert into public.sources (id, title, publisher, url, type, accessed, note) values
  ('src_eu_annex_vi', 'Regulation (EC) No 1223/2009, Annex VI – list of UV filters allowed in cosmetic products', 'EUR-Lex', 'https://eur-lex.europa.eu/eli/reg/2009/1223/oj', 'regulation', '2026-12-16', 'Đối chiếu bản hợp nhất mới nhất (gồm Quy định 2022/1176 về homosalate, octocrylene, benzophenone-3).')
on conflict (id) do nothing;

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_triethanolamine', 'Triethanolamine (TEA)', 'Triethanolamine', 'Triethanolamine', false, array['Triethanolamine']::text[], array['ph_adjuster']::text[], 'water', 0.1, 2.5, '{}'::text[], 'Phụ lục III/62 EU: sản phẩm lưu trên da tối đa 2,5%; không dùng với chất tạo nitrosamin; độ tinh khiết tối thiểu 99%, amin bậc hai tối đa 0,5%.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_aminomethyl_propanol', 'Aminomethyl propanol (AMP)', 'Aminomethyl propanol', 'Aminomethyl Propanol', false, array['Aminomethyl Propanol']::text[], array['ph_adjuster']::text[], 'water', 0.05, 1, '{}'::text[], 'Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Trung hoà carbomer rất hiệu quả.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_ethanolamine', 'Ethanolamine (MEA)', 'Ethanolamine', 'Ethanolamine', false, array['Ethanolamine']::text[], array['ph_adjuster']::text[], 'water', 0.1, 1, '{}'::text[], 'Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Có mùi amoniac, dùng chủ yếu trong thuốc nhuộm tóc.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_tromethamine', 'Tromethamine (Tris)', 'Tromethamine', 'Tromethamine', false, array['Tromethamine']::text[], array['ph_adjuster']::text[], 'water', 0.1, 2, '{}'::text[], 'Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Chất đệm pH dịu.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_cocamide_dea', 'Cocamide DEA', 'Cocamide DEA', 'Cocamide DEA', false, array['Cocamide DEA']::text[], array['surfactant', 'thickener']::text[], 'water', 1, 4, '{}'::text[], 'Phụ lục III/60 EU (dialkanolamit axit béo): amin bậc hai tối đa 0,5% trong sản phẩm; nguyên liệu tinh khiết tối thiểu 99%; nitrosamin tối đa 50 µg/kg; không dùng với chất tạo nitrosamin. Nên thay bằng cocamide MEA hoặc PEG-4 rapeseedamide.', 'plant_derived_modified', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_polyquaternium_7', 'Polyquaternium-7', 'Polyquaternium-7', 'Polyquaternium-7', false, array['Polyquaternium-7']::text[], array['conditioning']::text[], 'water', 0.2, 2, '{}'::text[], 'Phụ lục III/66 EU (polyacrylamide): acrylamide tồn dư tối đa 0,1 mg/kg trong sản phẩm lưu trên cơ thể, 0,5 mg/kg trong sản phẩm khác. Mua nguyên liệu có phiếu kiểm nghiệm acrylamide.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_polyacrylamide', 'Polyacrylamide', 'Polyacrylamide', 'Polyacrylamide', false, array['Polyacrylamide']::text[], array['thickener']::text[], 'water', 1, 3, '{}'::text[], 'Phụ lục III/66 EU: acrylamide tồn dư tối đa 0,1 mg/kg trong sản phẩm lưu trên cơ thể, 0,5 mg/kg trong sản phẩm khác. Thường bán dạng hỗn hợp với C13-14 isoparaffin và laureth-7.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi']::text[]),
  ('ing_butylparaben', 'Butylparaben', 'Butylparaben', 'Butylparaben', false, array['Butylparaben']::text[], array['preservative']::text[], 'water', 0.02, 0.14, '{}'::text[], 'Chất bảo quản Phụ lục V/12: tối đa 0,14% tính theo axit, cộng với propylparaben; tổng paraben 0,8%; không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_ipbc', 'IPBC (iodopropynyl butylcarbamat)', 'Iodopropynyl butylcarbamate', 'Iodopropynyl Butylcarbamate', false, array['Iodopropynyl Butylcarbamate']::text[], array['preservative']::text[], 'cool_down', 0.005, 0.02, '{}'::text[], 'Chất bảo quản Phụ lục V/56: rửa trôi tối đa 0,02%, lưu trên da 0,01%, lăn khử mùi 0,0075%; không dùng cho sản phẩm môi, răng miệng, lotion và kem dưỡng thể, trẻ dưới 3 tuổi (trừ sữa tắm, dầu gội).', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_methylisothiazolinone', 'Methylisothiazolinone (MI)', 'Methylisothiazolinone', 'Methylisothiazolinone', false, array['Methylisothiazolinone']::text[], array['preservative']::text[], 'cool_down', 0.0005, 0.0015, '{}'::text[], 'Chất bảo quản Phụ lục V/57: chỉ dùng cho sản phẩm rửa trôi, tối đa 0,0015%. Chất gây mẫn cảm da mạnh; cấm trong sản phẩm lưu trên da.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_chlorhexidine_digluconate', 'Chlorhexidine digluconat', 'Chlorhexidine digluconate', 'Chlorhexidine Digluconate', false, array['Chlorhexidine Digluconate']::text[], array['preservative', 'active']::text[], 'cool_down', 0.05, 0.3, '{}'::text[], 'Chất bảo quản Phụ lục V/42: tối đa 0,3% tính theo chlorhexidine (khoảng 0,53% dạng digluconat). Kỵ chất hoạt động bề mặt anion.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_retinyl_palmitate', 'Retinyl palmitat (vitamin A ester)', 'Retinyl palmitate', 'Retinyl Palmitate', false, array['Retinyl Palmitate']::text[], array['active', 'antioxidant']::text[], 'oil', 0.05, 0.5, '{}'::text[], 'Quy định (EU) 2024/996: tối đa 0,3% retinol tương đương (khoảng 0,55% retinyl palmitat) cho mặt, tay và sản phẩm rửa trôi; lotion cơ thể 0,05% retinol tương đương. Dịu hơn retinol, dùng ban đêm.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_2024_996']::text[]),
  ('ing_avobenzone', 'Avobenzone (lọc UVA)', 'Avobenzone', 'Butyl Methoxydibenzoylmethane', false, array['Butyl Methoxydibenzoylmethane']::text[], array['active']::text[], 'oil', 2, 5, '{}'::text[], 'Phụ lục VI/8 EU: tối đa 5%. Kém bền ánh sáng, cần phối octocrylene hoặc bemotrizinol; kỵ kẽm oxit và titan dioxit không phủ.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_octocrylene', 'Octocrylene (lọc UVB)', 'Octocrylene', 'Octocrylene', false, array['Octocrylene']::text[], array['active']::text[], 'oil', 2, 10, '{}'::text[], 'Phụ lục VI/10 EU: tối đa 10% (xịt có khí đẩy 9%). Làm bền avobenzone.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_ethylhexyl_salicylate', 'Ethylhexyl salicylat (octisalate)', 'Ethylhexyl salicylate', 'Ethylhexyl Salicylate', false, array['Ethylhexyl Salicylate']::text[], array['active']::text[], 'oil', 2, 5, '{}'::text[], 'Phụ lục VI/20 EU: tối đa 5%.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_homosalate', 'Homosalate (lọc UVB)', 'Homosalate', 'Homosalate', false, array['Homosalate']::text[], array['active']::text[], 'oil', 1, 7.34, '{}'::text[], 'Phụ lục VI/3 EU (Quy định 2022/1176): tối đa 7,34% và chỉ dùng cho sản phẩm bôi mặt, trừ dạng xịt có khí đẩy.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_octinoxate', 'Octinoxate (lọc UVB)', 'Octinoxate', 'Ethylhexyl Methoxycinnamate', false, array['Ethylhexyl Methoxycinnamate']::text[], array['active']::text[], 'oil', 2, 10, '{}'::text[], 'Phụ lục VI/12 EU: tối đa 10%. Kém bền ánh sáng khi phối avobenzone.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_ethylhexyl_triazone', 'Ethylhexyl triazone (lọc UVB)', 'Ethylhexyl triazone', 'Ethylhexyl Triazone', false, array['Ethylhexyl Triazone']::text[], array['active']::text[], 'oil', 1, 5, '{}'::text[], 'Phụ lục VI/15 EU: tối đa 5%. Hiệu quả cao, bền ánh sáng; cần dung môi ester để tan.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_bemotrizinol', 'Bemotrizinol (lọc UV phổ rộng)', 'Bemotrizinol', 'Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine', false, array['Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine']::text[], array['active']::text[], 'oil', 1, 10, '{}'::text[], 'Phụ lục VI/25 EU: tối đa 10%. Phổ rộng UVA và UVB, rất bền ánh sáng.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_dhhb', 'DHHB (lọc UVA)', 'Diethylamino hydroxybenzoyl hexyl benzoate', 'Diethylamino Hydroxybenzoyl Hexyl Benzoate', false, array['Diethylamino Hydroxybenzoyl Hexyl Benzoate']::text[], array['active']::text[], 'oil', 1, 10, '{}'::text[], 'Phụ lục VI/28 EU: tối đa 10%. Lọc UVA bền ánh sáng.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_iscotrizinol', 'Iscotrizinol (lọc UVB)', 'Diethylhexyl butamido triazone', 'Diethylhexyl Butamido Triazone', false, array['Diethylhexyl Butamido Triazone']::text[], array['active']::text[], 'oil', 1, 10, '{}'::text[], 'Phụ lục VI/17 EU: tối đa 10%.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_ensulizole', 'Ensulizole (lọc UVB tan nước)', 'Ensulizole', 'Phenylbenzimidazole Sulfonic Acid', false, array['Phenylbenzimidazole Sulfonic Acid']::text[], array['active']::text[], 'water', 1, 8, '{}'::text[], 'Phụ lục VI/6 EU: tối đa 8% tính theo axit. Phải trung hoà (TEA, arginine) mới tan trong nước.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_benzophenone_4', 'Benzophenone-4 (sulisobenzone)', 'Benzophenone-4', 'Benzophenone-4', false, array['Benzophenone-4']::text[], array['active']::text[], 'water', 1, 5, '{}'::text[], 'Phụ lục VI/22 EU: tối đa 5% tính theo axit. Cũng dùng để chống phai màu sản phẩm.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_titanium_dioxide', 'Titan dioxit (lọc UV vật lý)', 'Titanium dioxide', 'Titanium Dioxide', false, array['Titanium Dioxide']::text[], array['active']::text[], 'oil', 2, 25, '{}'::text[], 'Phụ lục VI/27 EU: tối đa 25% khi dùng làm chất lọc UV; dạng nano phải theo điều kiện VI/27a và không dùng cho sản phẩm có thể hít vào phổi. Cũng là chất màu trắng (Phụ lục IV).', 'mineral', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_zinc_oxide', 'Kẽm oxit (lọc UV vật lý)', 'Zinc oxide', 'Zinc Oxide', false, array['Zinc Oxide']::text[], array['active']::text[], 'oil', 5, 25, '{}'::text[], 'Phụ lục VI/30 EU: tối đa 25%; không dùng cho sản phẩm có thể hít vào phổi (xịt, phấn bột). Cũng làm dịu da, dùng trong kem chống hăm.', 'mineral', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_retinyl_palmitate', 'ing_retinyl_palmitate', 'EU', 'Annex III (Reg. 2024/996)', 'all', 0.3, 'as_acid', 0.546, 'Tính theo retinol tương đương; lotion cơ thể 0,05%.', 'src_eu_2024_996', null),
  ('lim_tea_leave', 'ing_triethanolamine', 'EU', 'Annex III/62', 'leave_on', 2.5, 'as_is', 1.0, 'Không dùng với chất tạo nitrosamin; độ tinh khiết tối thiểu 99%, amin bậc hai tối đa 0,5%.', 'src_eu_annex_iii', null),
  ('lim_butylparaben', 'ing_butylparaben', 'EU', 'Annex V/12', 'all', 0.14, 'as_acid', 0.711, 'Cộng với propylparaben; tổng các paraben 0,8%. Không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.', 'src_eu_annex_v', null),
  ('lim_ipbc_rinse', 'ing_ipbc', 'EU', 'Annex V/56', 'rinse_off', 0.02, 'as_is', 1.0, 'Không dùng cho trẻ dưới 3 tuổi trừ sữa tắm, dầu gội.', 'src_eu_annex_v', null),
  ('lim_ipbc_leave', 'ing_ipbc', 'EU', 'Annex V/56', 'leave_on', 0.01, 'as_is', 1.0, 'Lăn khử mùi 0,0075%; không dùng cho lotion, kem dưỡng thể, sản phẩm môi và răng miệng.', 'src_eu_annex_v', null),
  ('lim_mi_rinse', 'ing_methylisothiazolinone', 'EU', 'Annex V/57', 'rinse_off', 0.0015, 'as_is', 1.0, 'Chỉ sản phẩm rửa trôi.', 'src_eu_annex_v', null),
  ('lim_chlorhexidine', 'ing_chlorhexidine_digluconate', 'EU', 'Annex V/42', 'all', 0.3, 'as_acid', 0.563, 'Tính theo chlorhexidine.', 'src_eu_annex_v', null),
  ('lim_tea_leave_asean', 'ing_triethanolamine', 'ASEAN', 'Annex III', 'leave_on', 2.5, 'as_is', 1.0, 'Không dùng với chất tạo nitrosamin; độ tinh khiết tối thiểu 99%, amin bậc hai tối đa 0,5%.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_butylparaben_asean', 'ing_butylparaben', 'ASEAN', 'Annex VI', 'all', 0.14, 'as_acid', 0.711, 'Cộng với propylparaben; tổng các paraben 0,8%. Không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_ipbc_rinse_asean', 'ing_ipbc', 'ASEAN', 'Annex VI', 'rinse_off', 0.02, 'as_is', 1.0, 'Không dùng cho trẻ dưới 3 tuổi trừ sữa tắm, dầu gội.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_ipbc_leave_asean', 'ing_ipbc', 'ASEAN', 'Annex VI', 'leave_on', 0.01, 'as_is', 1.0, 'Lăn khử mùi 0,0075%; không dùng cho lotion, kem dưỡng thể, sản phẩm môi và răng miệng.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_mi_rinse_asean', 'ing_methylisothiazolinone', 'ASEAN', 'Annex VI', 'rinse_off', 0.0015, 'as_is', 1.0, 'Chỉ sản phẩm rửa trôi.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_chlorhexidine_asean', 'ing_chlorhexidine_digluconate', 'ASEAN', 'Annex VI', 'all', 0.3, 'as_acid', 0.563, 'Tính theo chlorhexidine.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_avobenzone', 'ing_avobenzone', 'EU', 'Annex VI/8', 'all', 5.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_octocrylene', 'ing_octocrylene', 'EU', 'Annex VI/10', 'all', 10.0, 'as_is', 1.0, 'Xịt có khí đẩy 9%.', 'src_eu_annex_vi', null),
  ('lim_ethylhexyl_salicylate', 'ing_ethylhexyl_salicylate', 'EU', 'Annex VI/20', 'all', 5.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_homosalate', 'ing_homosalate', 'EU', 'Annex VI/3', 'all', 7.34, 'as_is', 1.0, 'Chỉ sản phẩm bôi mặt, trừ dạng xịt có khí đẩy.', 'src_eu_annex_vi', null),
  ('lim_octinoxate', 'ing_octinoxate', 'EU', 'Annex VI/12', 'all', 10.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_ethylhexyl_triazone', 'ing_ethylhexyl_triazone', 'EU', 'Annex VI/15', 'all', 5.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_bemotrizinol', 'ing_bemotrizinol', 'EU', 'Annex VI/25', 'all', 10.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_dhhb', 'ing_dhhb', 'EU', 'Annex VI/28', 'all', 10.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_iscotrizinol', 'ing_iscotrizinol', 'EU', 'Annex VI/17', 'all', 10.0, 'as_is', 1.0, null, 'src_eu_annex_vi', null),
  ('lim_ensulizole', 'ing_ensulizole', 'EU', 'Annex VI/6', 'all', 8.0, 'as_is', 1.0, 'Tính theo axit.', 'src_eu_annex_vi', null),
  ('lim_benzophenone_4', 'ing_benzophenone_4', 'EU', 'Annex VI/22', 'all', 5.0, 'as_is', 1.0, 'Tính theo axit.', 'src_eu_annex_vi', null),
  ('lim_titanium_dioxide', 'ing_titanium_dioxide', 'EU', 'Annex VI/27', 'all', 25.0, 'as_is', 1.0, 'Dạng nano theo VI/27a; không dùng cho sản phẩm có thể hít vào phổi.', 'src_eu_annex_vi', null),
  ('lim_zinc_oxide', 'ing_zinc_oxide', 'EU', 'Annex VI/30', 'all', 25.0, 'as_is', 1.0, 'Không dùng cho sản phẩm có thể hít vào phổi.', 'src_eu_annex_vi', null)
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_tea', 'ingredient', 'ing_triethanolamine', 'warning', 'legal', 'Triethanolamine: sản phẩm lưu trên da tối đa 2,5%; không phối với chất tạo nitrosamin (ví dụ chất bảo quản giải phóng formaldehyde, bronopol).', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_aminomethyl_propanol', 'ingredient', 'ing_aminomethyl_propanol', 'warning', 'legal', 'Aminomethyl propanol: thuộc Phụ lục III/61 EU; không phối với chất tạo nitrosamin, nguyên liệu có amin bậc hai tối đa 0,5%.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ethanolamine', 'ingredient', 'ing_ethanolamine', 'warning', 'legal', 'Ethanolamine: thuộc Phụ lục III/61 EU; không phối với chất tạo nitrosamin, nguyên liệu có amin bậc hai tối đa 0,5%.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_tromethamine', 'ingredient', 'ing_tromethamine', 'warning', 'legal', 'Tromethamine: thuộc Phụ lục III/61 EU; không phối với chất tạo nitrosamin, nguyên liệu có amin bậc hai tối đa 0,5%.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_cocamide_dea', 'ingredient', 'ing_cocamide_dea', 'warning', 'legal', 'Cocamide DEA: không phối với chất tạo nitrosamin; amin bậc hai tối đa 0,5% trong sản phẩm, nitrosamin tối đa 50 µg/kg. Nên thay bằng cocamide MEA.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_polyquaternium_7', 'ingredient', 'ing_polyquaternium_7', 'warning', 'legal', 'Polyquaternium-7: acrylamide tồn dư tối đa 0,1 mg/kg (sản phẩm lưu trên cơ thể) hoặc 0,5 mg/kg (sản phẩm khác); chỉ mua nguyên liệu có phiếu kiểm nghiệm.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_polyacrylamide', 'ingredient', 'ing_polyacrylamide', 'warning', 'legal', 'Polyacrylamide: acrylamide tồn dư tối đa 0,1 mg/kg (sản phẩm lưu trên cơ thể) hoặc 0,5 mg/kg (sản phẩm khác); chỉ mua nguyên liệu có phiếu kiểm nghiệm.', array['src_eu_annex_iii', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_butylparaben', 'ingredient', 'ing_butylparaben', 'warning', 'legal', 'Butylparaben: tối đa 0,14% (tính theo axit, cộng với propylparaben); không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ipbc', 'ingredient', 'ing_ipbc', 'warning', 'legal', 'IPBC: rửa trôi tối đa 0,02%, lưu trên da 0,01%; không dùng cho sản phẩm môi, răng miệng, lotion và kem dưỡng thể, trẻ dưới 3 tuổi (trừ sữa tắm, dầu gội).', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_methylisothiazolinone', 'ingredient', 'ing_methylisothiazolinone', 'danger', 'allergy', 'Methylisothiazolinone: chất gây mẫn cảm da mạnh. Chỉ dùng cho sản phẩm rửa trôi, tối đa 0,0015%; cấm trong sản phẩm lưu trên da.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_chlorhexidine', 'ingredient', 'ing_chlorhexidine_digluconate', 'warning', 'dosage', 'Chlorhexidine digluconat: tối đa 0,3% tính theo chlorhexidine (khoảng 0,53% digluconat); tránh mắt, tai giữa.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_retinyl_palmitate', 'ingredient', 'ing_retinyl_palmitate', 'warning', 'dosage', 'Retinyl palmitat: tối đa 0,3% retinol tương đương (khoảng 0,55%) cho mặt và tay, lotion cơ thể 0,05%. Phụ nữ mang thai nên hỏi bác sĩ; dùng ban đêm, chống nắng ban ngày.', array['src_eu_2024_996']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_avobenzone', 'ingredient', 'ing_avobenzone', 'danger', 'usage', 'Avobenzone: chất lọc UV theo Phụ lục VI EU (tối đa 5%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_octocrylene', 'ingredient', 'ing_octocrylene', 'danger', 'usage', 'Octocrylene: chất lọc UV theo Phụ lục VI EU (tối đa 10%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ethylhexyl_salicylate', 'ingredient', 'ing_ethylhexyl_salicylate', 'danger', 'usage', 'Ethylhexyl salicylat: chất lọc UV theo Phụ lục VI EU (tối đa 5%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_homosalate', 'ingredient', 'ing_homosalate', 'danger', 'usage', 'Homosalate: chất lọc UV theo Phụ lục VI EU (tối đa 7,34%, chỉ sản phẩm bôi mặt). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_octinoxate', 'ingredient', 'ing_octinoxate', 'danger', 'usage', 'Octinoxate: chất lọc UV theo Phụ lục VI EU (tối đa 10%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ethylhexyl_triazone', 'ingredient', 'ing_ethylhexyl_triazone', 'danger', 'usage', 'Ethylhexyl triazone: chất lọc UV theo Phụ lục VI EU (tối đa 5%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_bemotrizinol', 'ingredient', 'ing_bemotrizinol', 'danger', 'usage', 'Bemotrizinol: chất lọc UV theo Phụ lục VI EU (tối đa 10%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_dhhb', 'ingredient', 'ing_dhhb', 'danger', 'usage', 'DHHB: chất lọc UV theo Phụ lục VI EU (tối đa 10%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_iscotrizinol', 'ingredient', 'ing_iscotrizinol', 'danger', 'usage', 'Iscotrizinol: chất lọc UV theo Phụ lục VI EU (tối đa 10%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ensulizole', 'ingredient', 'ing_ensulizole', 'danger', 'usage', 'Ensulizole: chất lọc UV theo Phụ lục VI EU (tối đa 8% tính theo axit). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_benzophenone_4', 'ingredient', 'ing_benzophenone_4', 'danger', 'usage', 'Benzophenone-4: chất lọc UV theo Phụ lục VI EU (tối đa 5% tính theo axit). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_titanium_dioxide', 'ingredient', 'ing_titanium_dioxide', 'danger', 'usage', 'Titan dioxit: chất lọc UV theo Phụ lục VI EU (tối đa 25%; không dùng dạng có thể hít vào phổi). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_zinc_oxide', 'ingredient', 'ing_zinc_oxide', 'danger', 'usage', 'Kẽm oxit: chất lọc UV theo Phụ lục VI EU (tối đa 25%; không dùng dạng có thể hít vào phổi). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_triethanolamine', 'Chất trung hoà (carbomer, axit béo)', 6, 8, null, 'Thêm cuối để chỉnh pH.', '{}'::text[], null, 'Không phối với chất tạo nitrosamin; hàm lượng amin bậc hai tối đa 0,5%.', null, 'Đủ để trung hoà carbomer (khoảng 1:1 theo khối lượng); EU tối đa 2,5% sản phẩm lưu trên da. Có thể thay bằng natri hydroxide hoặc arginine.', '{}'::text[]),
  ('ing_aminomethyl_propanol', 'Chất trung hoà', null, null, null, 'Thêm cuối để chỉnh pH.', '{}'::text[], null, null, null, null, '{}'::text[]),
  ('ing_ethanolamine', 'Chất trung hoà', null, null, null, 'Thêm cuối để chỉnh pH.', '{}'::text[], null, 'EU: không phối với chất tạo nitrosamin, amin bậc hai tối đa 0,5%.', null, null, '{}'::text[]),
  ('ing_tromethamine', 'Chất đệm, chỉnh pH', null, null, null, 'Pha nước.', '{}'::text[], null, 'Tránh phối với chất tạo nitrosamin.', null, 'Vừa đủ để đạt pH mục tiêu.', '{}'::text[]),
  ('ing_cocamide_dea', 'Chất tăng bọt, làm đặc', 5, 8, null, 'Pha nước.', '{}'::text[], null, 'Có thể chứa diethanolamine tự do; EU giới hạn amin bậc hai và cấm phối với chất tạo nitrosamin. Nên thay bằng cocamide MIPA.', null, null, '{}'::text[]),
  ('ing_polyquaternium_7', 'Polymer cation dưỡng tóc', 4, 8, null, 'Pha nước, thêm sau chất hoạt động bề mặt.', '{}'::text[], null, null, null, '0,5–2% (dung dịch thương mại khoảng 9%).', '{}'::text[]),
  ('ing_polyacrylamide', 'Chất làm đặc (thường dạng hỗn hợp có laureth-7)', 4, 9, null, 'Thêm vào cuối, khuấy đều.', '{}'::text[], null, 'Acrylamide tồn dư phải rất thấp (EU).', null, null, '{}'::text[]),
  ('ing_butylparaben', 'Chất bảo quản (paraben)', 3, 8, null, 'Hoà trong glycol hoặc pha nước nóng.', '{}'::text[], null, 'EU: cấm trong sản phẩm lưu trên da cho vùng mặc tã trẻ dưới 3 tuổi.', null, 'EU: tổng butyl- và propylparaben tối đa 0,14% (tính theo axit).', '{}'::text[]),
  ('ing_ipbc', 'Chất bảo quản chống nấm (IPBC)', 4, 8, null, 'Pha nguội.', '{}'::text[], null, 'Không dùng cho sản phẩm môi, sản phẩm cho trẻ dưới 3 tuổi (trừ sữa tắm, dầu gội).', null, 'EU: rửa trôi 0,02%; lưu trên da 0,01%; khử mùi 0,0075%.', '{}'::text[]),
  ('ing_methylisothiazolinone', 'Chất bảo quản (isothiazolinone)', 2, 9, null, 'Pha nguội, dưới 40 °C.', '{}'::text[], null, 'Cấm trong sản phẩm lưu trên da tại EU; chất gây dị ứng tiếp xúc mạnh.', null, 'Chỉ sản phẩm rửa trôi, tối đa 0,0015% (EU). Nên thay bằng hệ phenoxyethanol + ethylhexylglycerin hoặc axit hữu cơ.', '{}'::text[]),
  ('ing_chlorhexidine_digluconate', 'Chất kháng khuẩn', 5, 8, null, 'Pha nước.', '{}'::text[], null, 'Không tương hợp chất hoạt động bề mặt anion.', null, 'EU tối đa 0,3% (tính theo chlorhexidine).', '{}'::text[]),
  ('ing_retinyl_palmitate', 'Retinoid dạng ester (chống lão hoá)', 5, 7, null, 'Pha dầu hoặc pha nguội, dưới 40 °C, hạn chế không khí.', '{}'::text[], null, 'Không dùng cho phụ nữ mang thai; kém bền ánh sáng.', null, 'EU: tối đa 0,3% tương đương retinol (khoảng 0,55% retinyl palmitate), 0,05% cho sữa dưỡng thể.', '{}'::text[]),
  ('ing_avobenzone', 'Chất lọc UVA (avobenzone)', null, null, null, 'Hoà tan hoàn toàn trong ester (C12-15 alkyl benzoate) ở pha dầu nóng.', '{}'::text[], null, 'Kém bền ánh sáng: cần octocrylene hoặc bemotrizinol; tránh ion sắt, kẽm oxit không phủ.', null, 'EU tối đa 5%.', '{}'::text[]),
  ('ing_octocrylene', 'Chất lọc UVB, làm bền avobenzone', null, null, null, 'Pha dầu.', '{}'::text[], null, 'Có thể phân huỷ tạo benzophenone theo thời gian.', null, 'EU tối đa 10% (9% trong xịt).', '{}'::text[]),
  ('ing_ethylhexyl_salicylate', 'Chất lọc UVB (octisalate)', null, null, null, 'Pha dầu.', '{}'::text[], null, null, null, 'EU tối đa 5%. Hoà tan tốt avobenzone.', '{}'::text[]),
  ('ing_homosalate', 'Chất lọc UVB', null, null, null, 'Pha dầu.', '{}'::text[], null, null, null, 'EU: chỉ cho sản phẩm mặt (không dạng xịt có đẩy), tối đa 7,34%.', '{}'::text[]),
  ('ing_octinoxate', 'Chất lọc UVB (octinoxate)', null, null, null, 'Pha dầu.', '{}'::text[], null, 'Làm avobenzone kém bền hơn; một số nơi hạn chế vì môi trường biển.', null, 'EU tối đa 10%.', '{}'::text[]),
  ('ing_ethylhexyl_triazone', 'Chất lọc UVB hiệu quả cao', null, null, null, 'Hoà trong ester nóng ở pha dầu.', '{}'::text[], null, 'Dễ kết tinh nếu dung môi không đủ.', null, 'EU tối đa 5%.', '{}'::text[]),
  ('ing_bemotrizinol', 'Chất lọc UV phổ rộng (bemotrizinol)', null, null, null, 'Hoà trong ester nóng ở pha dầu.', '{}'::text[], null, null, null, 'EU tối đa 10%. Làm bền avobenzone.', '{}'::text[]),
  ('ing_dhhb', 'Chất lọc UVA (DHHB)', null, null, null, 'Pha dầu.', '{}'::text[], null, null, null, 'EU tối đa 10%.', '{}'::text[]),
  ('ing_iscotrizinol', 'Chất lọc UVB', null, null, null, 'Hoà trong ester nóng ở pha dầu.', '{}'::text[], null, null, null, 'EU tối đa 10%.', '{}'::text[]),
  ('ing_ensulizole', 'Chất lọc UVB tan trong nước (ensulizole)', 7, 8, null, 'Trung hoà bằng kiềm (triethanolamine, NaOH) trong pha nước.', '{}'::text[], null, 'Kết tủa khi pH dưới 7.', null, 'EU tối đa 8% (tính theo axit).', '{}'::text[]),
  ('ing_benzophenone_4', 'Chất lọc UV tan trong nước', null, null, null, 'Pha nước.', '{}'::text[], null, null, null, 'EU tối đa 5% (tính theo axit).', '{}'::text[]),
  ('ing_titanium_dioxide', 'Chất lọc UV vật lý, làm trắng đục', null, null, null, 'Phân tán vào pha dầu hoặc pha nước tuỳ loại phủ bề mặt; nghiền hoặc khuấy cắt cao.', '{}'::text[], null, 'Dạng bột có thể hít: không dùng trong sản phẩm xịt có thể hít (EU).', null, '5–25% làm chất lọc UV (EU tối đa 25%); 0,1–1% để làm đục. Chọn loại phủ bề mặt phù hợp pha; gây vệt trắng ở nồng độ cao.', '{}'::text[]),
  ('ing_zinc_oxide', 'Chất lọc UV vật lý phổ rộng', null, null, null, 'Phân tán trong dầu hoặc nước tuỳ loại phủ, khuấy cắt cao.', '{}'::text[], null, 'Không dùng dạng có thể hít trong xịt (EU); vệt trắng.', null, 'EU tối đa 25%.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_triethanolamine', '{}'::text[], null, null),
  ('ing_aminomethyl_propanol', '{}'::text[], null, null),
  ('ing_ethanolamine', '{}'::text[], null, null),
  ('ing_tromethamine', '{}'::text[], null, null),
  ('ing_cocamide_dea', '{}'::text[], null, null),
  ('ing_polyquaternium_7', '{}'::text[], null, null),
  ('ing_polyacrylamide', '{}'::text[], null, null),
  ('ing_butylparaben', '{}'::text[], null, null),
  ('ing_ipbc', '{}'::text[], null, null),
  ('ing_methylisothiazolinone', '{}'::text[], null, null),
  ('ing_chlorhexidine_digluconate', '{}'::text[], null, null),
  ('ing_retinyl_palmitate', '{retinoid,anti_aging}'::text[], 0.5, null),
  ('ing_avobenzone', '{}'::text[], null, null),
  ('ing_octocrylene', '{}'::text[], null, null),
  ('ing_ethylhexyl_salicylate', '{}'::text[], null, null),
  ('ing_homosalate', '{}'::text[], null, null),
  ('ing_octinoxate', '{}'::text[], null, null),
  ('ing_ethylhexyl_triazone', '{}'::text[], null, null),
  ('ing_bemotrizinol', '{}'::text[], null, null),
  ('ing_dhhb', '{}'::text[], null, null),
  ('ing_iscotrizinol', '{}'::text[], null, null),
  ('ing_ensulizole', '{}'::text[], null, null),
  ('ing_benzophenone_4', '{}'::text[], null, null),
  ('ing_titanium_dioxide', '{}'::text[], null, null),
  ('ing_zinc_oxide', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'aminomethylpropanol',
  'benzophenone4',
  'bisethylhexyloxyphenolmethoxyphenyltriazine',
  'butylmethoxydibenzoylmethane',
  'butylparaben',
  'chlorhexidinedigluconate',
  'cocamidedea',
  'diethylaminohydroxybenzoylhexylbenzoate',
  'diethylhexylbutamidotriazone',
  'ethanolamine',
  'ethylhexylmethoxycinnamate',
  'ethylhexylsalicylate',
  'ethylhexyltriazone',
  'homosalate',
  'iodopropynylbutylcarbamate',
  'methylisothiazolinone',
  'octocrylene',
  'phenylbenzimidazolesulfonicacid',
  'polyacrylamide',
  'polyquaternium7',
  'retinylpalmitate',
  'titaniumdioxide',
  'triethanolamine',
  'tromethamine',
  'zincoxide'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.12.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_tea', 'wrn_i_aminomethyl_propanol', 'wrn_i_ethanolamine', 'wrn_i_tromethamine', 'wrn_i_cocamide_dea', 'wrn_i_polyquaternium_7', 'wrn_i_polyacrylamide', 'wrn_i_butylparaben', 'wrn_i_ipbc', 'wrn_i_methylisothiazolinone', 'wrn_i_chlorhexidine', 'wrn_i_retinyl_palmitate', 'wrn_i_avobenzone', 'wrn_i_octocrylene', 'wrn_i_ethylhexyl_salicylate', 'wrn_i_homosalate', 'wrn_i_octinoxate', 'wrn_i_ethylhexyl_triazone', 'wrn_i_bemotrizinol', 'wrn_i_dhhb', 'wrn_i_iscotrizinol', 'wrn_i_ensulizole', 'wrn_i_benzophenone_4', 'wrn_i_titanium_dioxide', 'wrn_i_zinc_oxide')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.12.0.' from upd;
