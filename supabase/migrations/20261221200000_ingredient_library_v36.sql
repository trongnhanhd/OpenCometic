-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.16.0): 5 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_dihydroxyacetone', 'DHA (dihydroxyacetone, tự nhuộm da)', 'Dihydroxyacetone', 'Dihydroxyacetone', false, array['Dihydroxyacetone']::text[], array['active']::text[], 'cool_down', 3, 10, '{}'::text[], 'Phản ứng với keratin tạo màu rám sau 2–6 giờ; giữ pH 3–5, tránh kim loại và amin. SCCS đánh giá an toàn đến 10% (kem), 14% (xịt chuyên nghiệp phải tránh hít). Màu tự nhuộm không chống nắng.', 'fermented', true, 'approved', array['src_cosing']::text[]),
  ('ing_ecamsule', 'Ecamsule (Mexoryl SX, lọc UVA tan nước)', 'Ecamsule', 'Terephthalylidene Dicamphor Sulfonic Acid', false, array['Terephthalylidene Dicamphor Sulfonic Acid']::text[], array['active']::text[], 'water', 1, 10, '{}'::text[], 'Phụ lục VI/7 EU: tối đa 10% tính theo axit. Phải trung hoà (TEA, arginine) để tan trong nước.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_vi']::text[]),
  ('ing_benzethonium_chloride', 'Benzethonium clorua', 'Benzethonium chloride', 'Benzethonium Chloride', false, array['Benzethonium Chloride']::text[], array['preservative']::text[], 'water', 0.05, 0.1, '{}'::text[], 'Chất bảo quản Phụ lục V/53: tối đa 0,1%; không dùng cho sản phẩm răng miệng. Gây cay mắt; kỵ chất hoạt động bề mặt anion.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_calcium_sorbate', 'Canxi sorbat', 'Calcium sorbate', 'Calcium Sorbate', false, array['Calcium Sorbate']::text[], array['preservative']::text[], 'water', 0.1, 0.6, '{}'::text[], 'Chất bảo quản Phụ lục V/4: tối đa 0,6% tính theo axit sorbic; chỉ hiệu quả ở pH dưới 5,5.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[]),
  ('ing_calcium_propionate', 'Canxi propionat', 'Calcium propionate', 'Calcium Propionate', false, array['Calcium Propionate']::text[], array['preservative']::text[], 'water', 0.2, 2, '{}'::text[], 'Chất bảo quản Phụ lục V/2: tối đa 2% tính theo axit propionic; chống nấm, hiệu quả ở pH axit.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_benzethonium', 'ing_benzethonium_chloride', 'EU', 'Annex V/53', 'all', 0.1, 'as_is', 1.0, 'Không dùng cho sản phẩm răng miệng.', 'src_eu_annex_v', null),
  ('lim_calcium_sorbate', 'ing_calcium_sorbate', 'EU', 'Annex V/4', 'all', 0.6, 'as_acid', 0.855, 'Tính theo axit sorbic.', 'src_eu_annex_v', null),
  ('lim_calcium_propionate', 'ing_calcium_propionate', 'EU', 'Annex V/2', 'all', 2.0, 'as_acid', 0.796, 'Tính theo axit propionic.', 'src_eu_annex_v', null),
  ('lim_benzethonium_asean', 'ing_benzethonium_chloride', 'ASEAN', 'Annex VI', 'all', 0.1, 'as_is', 1.0, 'Không dùng cho sản phẩm răng miệng.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_calcium_sorbate_asean', 'ing_calcium_sorbate', 'ASEAN', 'Annex VI', 'all', 0.6, 'as_acid', 0.855, 'Tính theo axit sorbic.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_calcium_propionate_asean', 'ing_calcium_propionate', 'ASEAN', 'Annex VI', 'all', 2.0, 'as_acid', 0.796, 'Tính theo axit propionic.', 'src_asean_annex_vi', 'Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt.'),
  ('lim_ecamsule', 'ing_ecamsule', 'EU', 'Annex VI/7', 'all', 10.0, 'as_is', 1.0, 'Tính theo axit.', 'src_eu_annex_vi', null)
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_dihydroxyacetone', 'ingredient', 'ing_dihydroxyacetone', 'warning', 'misconception', 'DHA (tự nhuộm da): màu rám tạo ra không chống nắng; vẫn phải dùng kem chống nắng. Dùng 3–10%; dạng xịt phải tránh hít, che mắt và môi.', array['src_cosing']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_ecamsule', 'ingredient', 'ing_ecamsule', 'danger', 'usage', 'Ecamsule: chất lọc UV theo Phụ lục VI EU (tối đa 10% tính theo axit). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.', array['src_eu_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_benzethonium', 'ingredient', 'ing_benzethonium_chloride', 'warning', 'dosage', 'Benzethonium clorua: tối đa 0,1%; không dùng cho sản phẩm răng miệng; tránh mắt.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_calcium_sorbate', 'ingredient', 'ing_calcium_sorbate', 'warning', 'dosage', 'Canxi sorbat: tối đa 0,6% tính theo axit sorbic; chỉ hiệu quả ở pH dưới 5,5.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_calcium_propionate', 'ingredient', 'ing_calcium_propionate', 'warning', 'dosage', 'Canxi propionat: tối đa 2% tính theo axit propionic.', array['src_eu_annex_v', 'src_asean_annex_vi']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_dihydroxyacetone', 'Chất tự nhuộm da (self-tan)', 3, 5, null, 'Pha nguội, chỉnh pH axit.', '{}'::text[], null, 'Không dùng dạng xịt hít; tránh phối với amin, kim loại.', null, 'SCCS: an toàn đến 10% trong sản phẩm tự nhuộm da.', '{}'::text[]),
  ('ing_ecamsule', 'Chất lọc UVA tan nước', 6, 7.5, null, 'Pha nước.', '{}'::text[], null, null, null, 'Chất lọc UV Phụ lục VI, tối đa 10% tính theo axit; trung hoà bằng kiềm (triethanolamine, arginin).', '{}'::text[]),
  ('ing_benzethonium_chloride', 'Chất bảo quản, kháng khuẩn (cation)', null, null, null, 'Pha nước.', '{}'::text[], null, 'Kỵ chất hoạt động bề mặt anion; tránh mắt.', null, 'EU: tối đa 0,1%; không dùng cho sản phẩm vùng miệng. Thời hạn thực tế cần thử thách vi sinh.', '{}'::text[]),
  ('ing_calcium_sorbate', 'Chất bảo quản (chống nấm)', 3, 5.5, null, 'Pha nước.', '{}'::text[], null, null, null, 'EU: tối đa 0,6% tính theo axit. Thời hạn thực tế cần thử thách vi sinh.', '{}'::text[]),
  ('ing_calcium_propionate', 'Chất bảo quản (chống nấm)', 3, 5.5, null, 'Pha nước.', '{}'::text[], null, null, null, 'EU: tối đa 2% tính theo axit. Thời hạn thực tế cần thử thách vi sinh.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_dihydroxyacetone', '{}'::text[], null, null),
  ('ing_ecamsule', '{}'::text[], null, null),
  ('ing_benzethonium_chloride', '{}'::text[], null, null),
  ('ing_calcium_sorbate', '{}'::text[], null, null),
  ('ing_calcium_propionate', '{}'::text[], null, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'benzethoniumchloride',
  'calciumpropionate',
  'calciumsorbate',
  'dihydroxyacetone',
  'terephthalylidenedicamphorsulfonicacid'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.16.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_dihydroxyacetone', 'wrn_i_ecamsule', 'wrn_i_benzethonium', 'wrn_i_calcium_sorbate', 'wrn_i_calcium_propionate')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.16.0.' from upd;
