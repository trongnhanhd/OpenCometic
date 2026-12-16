-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.18.0): 4 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_retinyl_acetate', 'Retinyl acetat (vitamin A ester)', 'Retinyl acetate', 'Retinyl Acetate', false, array['Retinyl Acetate']::text[], array['active', 'antioxidant']::text[], 'oil', 0.05, 0.34, '{}'::text[], 'Quy định (EU) 2024/996: tối đa 0,3% retinol tương đương (khoảng 0,34% retinyl acetat) cho mặt, tay và sản phẩm rửa trôi; lotion cơ thể 0,05% retinol tương đương. Nhạy sáng, dùng ban đêm.', 'synthetic', true, 'approved', array['src_cosing', 'src_eu_2024_996']::text[]),
  ('ing_kojic_acid', 'Axit kojic', 'Kojic acid', 'Kojic Acid', false, array['Kojic Acid']::text[], array['active']::text[], 'water', 0.5, 1, '{}'::text[], 'Quy định (EU) 2024/996: tối đa 1% và chỉ dùng cho sản phẩm bôi mặt, tay. Ức chế tyrosinase làm sáng da; dễ đổi màu nâu khi oxy hoá, có thể gây kích ứng, dị ứng.', 'fermented', true, 'approved', array['src_cosing', 'src_eu_2024_996']::text[]),
  ('ing_genistein', 'Genistein (isoflavone đậu nành)', 'Genistein', 'Genistein', false, array['Genistein']::text[], array['antioxidant', 'active']::text[], 'cool_down', 0.001, 0.007, array['soy']::text[], 'Quy định (EU) 2024/996: tối đa 0,007%. Isoflavone chống oxy hoá; nồng độ rất thấp, thường bán dạng dung dịch pha sẵn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_2024_996']::text[]),
  ('ing_daidzein', 'Daidzein (isoflavone đậu nành)', 'Daidzein', 'Daidzein', false, array['Daidzein']::text[], array['antioxidant', 'active']::text[], 'cool_down', 0.005, 0.02, array['soy']::text[], 'Quy định (EU) 2024/996: tối đa 0,02%. Isoflavone chống oxy hoá; thường bán dạng dung dịch pha sẵn.', 'plant', true, 'approved', array['src_cosing', 'src_eu_2024_996']::text[])
on conflict (id) do nothing;

-- Giới hạn pháp lý (EU, ASEAN).
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, note) values
  ('lim_retinyl_acetate', 'ing_retinyl_acetate', 'EU', 'Annex III (Reg. 2024/996)', 'all', 0.3, 'as_acid', 0.872, 'Tính theo retinol tương đương; lotion cơ thể 0,05%.', 'src_eu_2024_996', null),
  ('lim_kojic_acid', 'ing_kojic_acid', 'EU', 'Annex III (Reg. 2024/996)', 'all', 1.0, 'as_is', 1.0, 'Chỉ sản phẩm bôi mặt, tay.', 'src_eu_2024_996', null),
  ('lim_genistein', 'ing_genistein', 'EU', 'Annex III (Reg. 2024/996)', 'all', 0.007, 'as_is', 1.0, null, 'src_eu_2024_996', null),
  ('lim_daidzein', 'ing_daidzein', 'EU', 'Annex III (Reg. 2024/996)', 'all', 0.02, 'as_is', 1.0, null, 'src_eu_2024_996', null)
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_retinyl_acetate', 'ingredient', 'ing_retinyl_acetate', 'warning', 'dosage', 'Retinyl acetat: tối đa 0,3% retinol tương đương (khoảng 0,34%) cho mặt và tay, lotion cơ thể 0,05%. Phụ nữ mang thai nên hỏi bác sĩ; dùng ban đêm, chống nắng ban ngày.', array['src_eu_2024_996']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_kojic_acid', 'ingredient', 'ing_kojic_acid', 'warning', 'legal', 'Axit kojic: tối đa 1%, chỉ cho sản phẩm bôi mặt, tay (EU 2024/996); có thể gây kích ứng, dị ứng; thử trên vùng da nhỏ trước.', array['src_eu_2024_996']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_genistein', 'ingredient', 'ing_genistein', 'warning', 'dosage', 'Genistein: tối đa 0,007% (EU 2024/996); tính theo hàm lượng genistein trong dung dịch pha sẵn.', array['src_eu_2024_996']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_daidzein', 'ingredient', 'ing_daidzein', 'warning', 'dosage', 'Daidzein: tối đa 0,02% (EU 2024/996); tính theo hàm lượng daidzein trong dung dịch pha sẵn.', array['src_eu_2024_996']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_retinyl_acetate', 'Retinoid dạng ester (chống lão hoá)', null, null, null, 'Pha nguội, dưới 40 °C.', '{}'::text[], null, 'Nhạy sáng, dễ oxy hoá: thêm chống oxy hoá, bao bì kín; tránh cho phụ nữ mang thai.', null, 'Phụ lục III/376: tối đa 0,3% retinol tương đương (khoảng 0,34% retinyl acetate), sữa dưỡng thể 0,05% RE; ghi cảnh báo đã có vitamin A từ nguồn khác.', '{}'::text[]),
  ('ing_kojic_acid', 'Hoạt chất làm sáng da (ức chế tyrosinase)', 4, 5.5, null, 'Pha nước.', '{}'::text[], null, 'Dễ ngả màu nâu khi gặp sắt và ánh sáng; thêm chất tạo phức, đóng chai tối màu; có thể gây mẫn cảm.', null, 'SCCS đánh giá an toàn ở 1% cho sản phẩm mặt và tay; không nên dùng diện rộng toàn thân.', '{}'::text[]),
  ('ing_genistein', 'Isoflavone đậu nành chống oxy hoá, hỗ trợ da lão hoá', null, null, null, 'Pha nguội, dưới 40 °C.', '{}'::text[], null, null, null, 'Tan kém trong nước: hoà trong glycol trước khi cho vào.', '{}'::text[]),
  ('ing_daidzein', 'Isoflavone đậu nành chống oxy hoá, hỗ trợ da lão hoá', null, null, null, 'Pha nguội, dưới 40 °C.', '{}'::text[], null, null, null, 'Tan kém trong nước: hoà trong glycol trước khi cho vào.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_retinyl_acetate', '{retinoid,anti_aging}'::text[], 0.3, null),
  ('ing_kojic_acid', '{brightening,irritant_active}'::text[], 1, null),
  ('ing_genistein', '{antioxidant,anti_aging}'::text[], 0.007, null),
  ('ing_daidzein', '{antioxidant,anti_aging}'::text[], 0.02, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'daidzein',
  'genistein',
  'kojicacid',
  'retinylacetate'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.18.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_retinyl_acetate', 'wrn_i_kojic_acid', 'wrn_i_genistein', 'wrn_i_daidzein')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.18.0.' from upd;
