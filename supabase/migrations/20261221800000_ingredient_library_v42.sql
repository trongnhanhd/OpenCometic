-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.22.0): 2 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_hexyl_nicotinate', 'Hexyl nicotinat (tạo ấm)', 'Hexyl nicotinate', 'Hexyl Nicotinate', false, array['Hexyl Nicotinate']::text[], array['active']::text[], 'oil', 0.01, 0.1, '{}'::text[], 'Gây giãn mạch, nóng đỏ da; dùng trong son làm căng môi, dầu xoa bóp ở nồng độ rất thấp.', 'synthetic', true, 'approved', array['src_cosing']::text[]),
  ('ing_aluminum_chloride', 'Nhôm clorua (chống mồ hôi)', 'Aluminum chloride', 'Aluminum Chloride', false, array['Aluminum Chloride']::text[], array['active']::text[], 'water', 5, 15, '{}'::text[], 'Chất chống mồ hôi mạnh, dung dịch rất axit (pH khoảng 2–3); bôi lên da khô buổi tối, dễ gây rát và kích ứng. Không dùng ngay sau khi cạo, tẩy lông.', 'mineral', true, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_hexyl_nicotinate', 'ingredient', 'ing_hexyl_nicotinate', 'warning', 'dosage', 'Hexyl nicotinat: gây nóng đỏ mạnh; không quá 0,1%, tránh mắt, da tổn thương, không dùng cho trẻ em.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null),
  ('wrn_i_aluminum_chloride', 'ingredient', 'ing_aluminum_chloride', 'warning', 'usage', 'Nhôm clorua: rất axit, dễ gây rát; chỉ bôi lên da khô, nguyên vẹn vào buổi tối; không dùng sau khi cạo, tẩy lông; tránh dính vải (có thể làm hỏng sợi).', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_hexyl_nicotinate', 'Chất làm ấm, tăng vi tuần hoàn', null, null, null, 'Pha nước.', '{}'::text[], null, 'Gây đỏ, nóng da; không dùng vùng mặt nhạy cảm.', null, null, '{}'::text[]),
  ('ing_aluminum_chloride', 'Hoạt chất chống mồ hôi mạnh', 3, 4.5, null, 'Pha nước.', '{}'::text[], null, 'Bôi lên da khô, buổi tối; dễ châm chích.', null, null, '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_hexyl_nicotinate', '{irritant_active}'::text[], 0.05, null),
  ('ing_aluminum_chloride', '{astringent,irritant_active}'::text[], 15, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'aluminumchloride',
  'hexylnicotinate'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.22.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_hexyl_nicotinate', 'wrn_i_aluminum_chloride')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.22.0.' from upd;
