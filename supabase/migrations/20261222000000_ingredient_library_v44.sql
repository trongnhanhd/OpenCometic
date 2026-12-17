-- OpenCosmetic – thư viện nguyên liệu (dữ liệu v2.24.0): 1 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng,
-- kèm giới hạn EU, ASEAN và cảnh báo (quản trị viên đã duyệt). Cùng dữ liệu với supabase/seed.sql; chạy lại an toàn.

insert into public.ingredients (id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids) values
  ('ing_camphor', 'Long não (camphor)', 'Camphor', 'Camphor', false, array['Camphor']::text[], array['active', 'fragrance']::text[], 'oil', 0.1, 3, '{}'::text[], 'Tạo cảm giác mát rồi ấm, giảm ngứa; hoà tan trong pha dầu hoặc cồn. Độc khi nuốt; không dùng cho trẻ nhỏ, không bôi lên da tổn thương hay gần mũi trẻ em.', 'plant_or_synthetic', true, 'approved', array['src_cosing']::text[])
on conflict (id) do nothing;

-- Cảnh báo pháp lý và dị ứng.
insert into public.safety_warnings (id, scope, target_id, severity, category, text_vi, source_ids, created_by, created_by_name, created_at, review_note) values
  ('wrn_i_camphor', 'ingredient', 'ing_camphor', 'danger', 'usage', 'Long não: độc khi nuốt và có thể gây co giật ở trẻ nhỏ; không dùng cho trẻ dưới 2 tuổi, không bôi gần mũi trẻ em hoặc lên da tổn thương; giữ dưới 3% trong sản phẩm tự làm.', array['src_opencosmetic_editorial']::text[], null, 'Nhóm biên tập OpenCosmetic', '2026-12-11T00:00:00Z', null)
on conflict (id) do nothing;

-- Hướng dẫn dùng.
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
  ('ing_camphor', 'Tạo cảm giác mát, ấm', null, null, null, 'Pha nguội, dưới 40 °C.', '{}'::text[], null, 'Không dùng cho trẻ dưới 2 tuổi và gần mũi.', null, null, '{}'::text[])
on conflict (ingredient_id) do nothing;

-- Đặc tính với da.
insert into public.ingredient_skin_traits (ingredient_id, traits, full_pct, comedogenic) values
  ('ing_camphor', '{irritant_active}'::text[], 1, null)
on conflict (ingredient_id) do nothing;

-- Chất đã vào thư viện thì bỏ khỏi hướng dẫn danh mục.
delete from public.inci_catalog_guides where inci_key in (
  'camphor'
);

-- Quản trị viên đã duyệt các cảnh báo này (16/12/2026); ghi vào moderation_events giống review_warning(). seed.sql vẫn để chờ duyệt.
with admin as (
  select id from public.profiles where role = 'admin' order by created_at limit 1
), upd as (
  update public.safety_warnings w
     set status = 'approved', reviewed_by = (select id from admin), reviewed_at = now(),
         review_note = 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.24.0.'
   where w.status = 'pending_review'
     and w.id in ('wrn_i_camphor')
  returning w.id, w.reviewed_by
)
insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
select 'warning', id, 'pending_review', 'approved', reviewed_by, 'Quản trị viên duyệt khi bổ sung thư viện nguyên liệu v2.24.0.' from upd;
