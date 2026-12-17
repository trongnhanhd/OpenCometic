-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.20.0): 6 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_retinal', 'Retinal (retinaldehyde)', 'Retinaldehyde', 'Retinal', false, array['Retinal']::text[], array['active']::text[], 'oil', 0.01, 0.1, '{}'::text[], 'Retinoid mạnh hơn retinol khoảng 10 lần, chuyển trực tiếp thành axit retinoic; rất nhạy sáng và oxy. Dùng ban đêm, bắt đầu 0,02–0,05%.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_retinyl_propionate', 'Retinyl propionat', 'Retinyl propionate', 'Retinyl Propionate', false, array['Retinyl Propionate']::text[], array['active']::text[], 'oil', 0.1, 0.5, '{}'::text[], 'Ester retinol dịu hơn retinol; nhạy sáng, dùng ban đêm.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_hpr', 'HPR (hydroxypinacolone retinoate)', 'Hydroxypinacolone retinoate', 'Hydroxypinacolone Retinoate', false, array['Hydroxypinacolone Retinoate']::text[], array['active']::text[], 'oil', 0.1, 1, '{}'::text[], 'Ester của axit retinoic, gắn trực tiếp vào thụ thể; ít kích ứng hơn retinol. Thường bán dạng dung dịch 10% trong dimethyl isosorbide.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_sulfur', 'Lưu huỳnh (bột)', 'Sulfur', 'Sulfur', false, array['Sulfur']::text[], array['active']::text[], 'solid', 1, 10, '{}'::text[], 'Dùng trong mặt nạ, xà phòng trị mụn, gàu; làm khô da, mùi đặc trưng. Không phối với retinoid, benzoyl peroxid trong cùng lần dùng.', 'mineral', true, 'approved', array['src_cosing']::text[]),
  ('ing_methyl_nicotinate', 'Methyl nicotinat (tạo ấm)', 'Methyl nicotinate', 'Methyl Nicotinate', false, array['Methyl Nicotinate']::text[], array['active']::text[], 'cool_down', 0.05, 0.5, '{}'::text[], 'Gây giãn mạch, đỏ và nóng da trong vài phút; dùng trong dầu xoa bóp, sản phẩm làm căng môi.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_capsicum_extract', 'Chiết xuất ớt (tạo ấm)', 'Capsicum fruit extract', 'Capsicum Frutescens Fruit Extract', false, array['Capsicum Frutescens Fruit Extract']::text[], array['botanical_extract', 'active']::text[], 'cool_down', 0.01, 0.5, '{}'::text[], 'Chứa capsaicin gây nóng rát; dùng trong dầu xoa bóp, sản phẩm làm ấm. Rửa tay sau khi pha, tránh mắt và niêm mạc.', 'plant', true, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_retinal', 'ingredient', 'ing_retinal', 'warning', 'usage', 'Retinal: retinoid mạnh, dễ kích ứng; bắt đầu 0,02–0,05%, dùng ban đêm và chống nắng ban ngày. Phụ nữ mang thai hoặc cho con bú không nên dùng.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_retinyl_propionate', 'ingredient', 'ing_retinyl_propionate', 'warning', 'usage', 'Retinyl propionat: retinoid; dùng ban đêm, chống nắng ban ngày. Phụ nữ mang thai nên hỏi bác sĩ.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_hpr', 'ingredient', 'ing_hpr', 'warning', 'usage', 'HPR: retinoid; tính nồng độ theo hoạt chất (dung dịch 10% dùng 1% thì chỉ có 0,1% HPR). Phụ nữ mang thai hoặc cho con bú không nên dùng.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_sulfur', 'ingredient', 'ing_sulfur', 'warning', 'usage', 'Lưu huỳnh: làm khô và có thể kích ứng; chỉ bôi vùng có mụn, không dùng chung lần với retinoid hoặc benzoyl peroxid.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_methyl_nicotinate', 'ingredient', 'ing_methyl_nicotinate', 'warning', 'dosage', 'Methyl nicotinat: gây đỏ, nóng da mạnh; không quá 0,5%, không dùng trên mặt, da tổn thương hay cho trẻ em.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_capsicum', 'ingredient', 'ing_capsicum_extract', 'warning', 'handling', 'Chiết xuất ớt: gây nóng rát; đeo găng khi pha, tránh mắt, niêm mạc, da tổn thương; không dùng cho trẻ em.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_retinal', 'Retinaldehyde (chống lão hoá)', 5, 6.5, null, 'Pha nguội, tránh ánh sáng.', '{}'::text[], null, 'Không dùng cho phụ nữ có thai; khuyến cáo chống nắng.', null, 'Mạnh hơn retinol; bắt đầu ở mức thấp.', '{}'::text[]),
  ('ing_retinyl_propionate', 'Ester retinol (chống lão hoá dịu)', null, null, null, 'Pha dầu hoặc pha nguội, tránh ánh sáng.', '{}'::text[], null, 'Không dùng cho phụ nữ có thai.', null, 'Quy định EU 2024/996 chỉ giới hạn retinol, retinyl acetate và retinyl palmitate; nên giữ mức tương đương retinol thấp.', '{}'::text[]),
  ('ing_hpr', 'Retinoid ester (chống lão hoá dịu)', null, null, null, 'Pha dầu hoặc pha nguội, tránh ánh sáng.', '{}'::text[], null, 'Không dùng cho phụ nữ có thai.', null, 'Thường dùng dung dịch 10% pha sẵn.', '{}'::text[]),
  ('ing_sulfur', 'Lưu huỳnh (da mụn, gàu)', null, null, null, 'Trộn bột hoặc phân tán.', '{}'::text[], null, 'Mùi đặc trưng; có thể làm khô da.', null, 'Mức 3–10% thường gặp trong sản phẩm trị mụn (chuẩn OTC Mỹ).', '{}'::text[]),
  ('ing_methyl_nicotinate', 'Chất làm ấm, tăng tuần hoàn', null, null, null, 'Pha nguội.', '{}'::text[], null, 'Gây đỏ da; tránh mặt, mắt.', null, null, '{}'::text[]),
  ('ing_capsicum_extract', 'Chiết xuất ớt (tạo ấm)', null, null, null, 'Pha nước.', '{}'::text[], null, 'Kích ứng mạnh; tránh mắt, niêm mạc.', null, 'Theo nồng độ chiết xuất của nhà cung cấp.', '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_retinal', '{retinoid,anti_aging,irritant_active}'::text[], 0.1, null),
  ('ing_retinyl_propionate', '{retinoid,anti_aging}'::text[], 0.5, null),
  ('ing_hpr', '{retinoid,anti_aging}'::text[], 0.2, null),
  ('ing_sulfur', '{acne_active,oil_control,irritant_active}'::text[], 3, null),
  ('ing_methyl_nicotinate', '{irritant_active}'::text[], 0.2, null),
  ('ing_capsicum_extract', '{irritant_active}'::text[], 0.1, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'capsicumfrutescensfruitextract',
  'hydroxypinacoloneretinoate',
  'methylnicotinate',
  'retinal',
  'retinylpropionate',
  'sulfur'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.20.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_retinal', 'wrn_i_retinyl_propionate', 'wrn_i_hpr', 'wrn_i_sulfur', 'wrn_i_methyl_nicotinate', 'wrn_i_capsicum')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.20.0.' from upd;
