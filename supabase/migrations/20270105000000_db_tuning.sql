-- Rà quyền và tốc độ cơ sở dữ liệu. Không đổi ai được xem hay sửa gì trên các bảng.

-- 1. View chỉ để đọc.
-- partner_suppliers chạy bằng quyền chủ sở hữu và Postgres cho phép ghi xuyên qua view đơn giản,
-- nên quyền ghi mặc định trên view sẽ bỏ qua RLS của bảng suppliers.
do $$
declare v record;
begin
  for v in
    select c.relname from pg_class c
    where c.relkind = 'v' and c.relnamespace = 'public'::regnamespace
  loop
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from public, anon, authenticated', v.relname);
  end loop;
end $$;

-- 2. RLS: auth.uid() tính một lần cho cả câu lệnh thay vì một lần cho mỗi dòng.
do $$
declare
  p record;
  q text;
  w text;
begin
  for p in
    select tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') || coalesce(with_check, '')) like '%auth.uid()%'
  loop
    -- Bỏ lớp select có sẵn trước, để không bọc hai lần.
    q := replace(regexp_replace(p.qual, '\( SELECT auth\.uid\(\) AS uid\)', 'auth.uid()', 'g'), 'auth.uid()', '(select auth.uid())');
    w := replace(regexp_replace(p.with_check, '\( SELECT auth\.uid\(\) AS uid\)', 'auth.uid()', 'g'), 'auth.uid()', '(select auth.uid())');
    execute format('alter policy %I on public.%I', p.policyname, p.tablename)
      || coalesce(' using (' || q || ')', '')
      || coalesce(' with check (' || w || ')', '');
  end loop;
end $$;

-- 3. Chỉ mục cho khoá ngoại: tra theo cột và xoá dòng cha không phải quét cả bảng.
create index if not exists appeals_decided_by_fk_idx on public.appeals (decided_by);
create index if not exists bank_transactions_custom_request_id_fk_idx on public.bank_transactions (custom_request_id);
create index if not exists bank_transactions_premium_order_id_fk_idx on public.bank_transactions (premium_order_id);
create index if not exists comments_user_id_fk_idx on public.comments (user_id);
create index if not exists content_reports_reporter_id_fk_idx on public.content_reports (reporter_id);
create index if not exists content_reports_resolved_by_fk_idx on public.content_reports (resolved_by);
create index if not exists custom_requests_designer_id_fk_idx on public.custom_requests (designer_id);
create index if not exists custom_requests_paid_confirmed_by_fk_idx on public.custom_requests (paid_confirmed_by);
create index if not exists custom_requests_recipe_id_fk_idx on public.custom_requests (recipe_id);
create index if not exists error_reports_last_user_id_fk_idx on public.error_reports (last_user_id);
create index if not exists error_reports_resolved_by_fk_idx on public.error_reports (resolved_by);
create index if not exists exchange_feedback_from_user_fk_idx on public.exchange_feedback (from_user);
create index if not exists guide_revisions_actor_id_fk_idx on public.guide_revisions (actor_id);
create index if not exists ingredient_offers_ingredient_id_fk_idx on public.ingredient_offers (ingredient_id);
create index if not exists ingredient_proposals_ingredient_id_fk_idx on public.ingredient_proposals (ingredient_id);
create index if not exists ingredient_proposals_reviewed_by_fk_idx on public.ingredient_proposals (reviewed_by);
create index if not exists ingredient_proposals_user_id_fk_idx on public.ingredient_proposals (user_id);
create index if not exists ingredient_substitutes_user_id_fk_idx on public.ingredient_substitutes (user_id);
create index if not exists ingredient_wanted_ingredient_id_fk_idx on public.ingredient_wanted (ingredient_id);
create index if not exists kit_requests_province_fk_idx on public.kit_requests (province);
create index if not exists make_checks_user_id_fk_idx on public.make_checks (user_id);
create index if not exists make_ingredient_sources_supplier_id_fk_idx on public.make_ingredient_sources (supplier_id);
create index if not exists make_ingredient_sources_user_id_fk_idx on public.make_ingredient_sources (user_id);
create index if not exists member_areas_province_fk_idx on public.member_areas (province);
create index if not exists moderator_nominations_decided_by_fk_idx on public.moderator_nominations (decided_by);
create index if not exists moderator_nominations_nominated_by_fk_idx on public.moderator_nominations (nominated_by);
create index if not exists my_ingredient_prices_ingredient_id_fk_idx on public.my_ingredient_prices (ingredient_id);
create index if not exists my_pantry_ingredient_id_fk_idx on public.my_pantry (ingredient_id);
create index if not exists nomination_votes_voter_id_fk_idx on public.nomination_votes (voter_id);
create index if not exists pif_dossiers_recipe_id_fk_idx on public.pif_dossiers (recipe_id);
create index if not exists pif_dossiers_stability_make_id_fk_idx on public.pif_dossiers (stability_make_id);
create index if not exists premium_orders_confirmed_by_fk_idx on public.premium_orders (confirmed_by);
create index if not exists premium_orders_plan_id_fk_idx on public.premium_orders (plan_id);
create index if not exists ratings_user_id_fk_idx on public.ratings (user_id);
create index if not exists recipe_equipment_equipment_id_fk_idx on public.recipe_equipment (equipment_id);
create index if not exists recipe_items_recipe_id_phase_code_fk_idx on public.recipe_items (recipe_id, phase_code);
create index if not exists recipe_kits_province_fk_idx on public.recipe_kits (province);
create index if not exists recipe_makes_user_id_fk_idx on public.recipe_makes (user_id);
create index if not exists recipe_photos_make_id_fk_idx on public.recipe_photos (make_id);
create index if not exists recipe_photos_user_id_fk_idx on public.recipe_photos (user_id);
create index if not exists recipe_skin_feedback_profile_id_fk_idx on public.recipe_skin_feedback (profile_id);
create index if not exists recipe_tags_tag_id_fk_idx on public.recipe_tags (tag_id);
create index if not exists recipes_author_id_fk_idx on public.recipes (author_id);
create index if not exists recipes_request_id_fk_idx on public.recipes (request_id);
create index if not exists recipes_reviewed_by_fk_idx on public.recipes (reviewed_by);
create index if not exists recipes_superseded_by_fk_idx on public.recipes (superseded_by);
create index if not exists regulatory_limits_ingredient_id_fk_idx on public.regulatory_limits (ingredient_id);
create index if not exists regulatory_limits_source_id_fk_idx on public.regulatory_limits (source_id);
create index if not exists review_votes_user_id_fk_idx on public.review_votes (user_id);
create index if not exists safety_warnings_created_by_fk_idx on public.safety_warnings (created_by);
create index if not exists safety_warnings_reviewed_by_fk_idx on public.safety_warnings (reviewed_by);
create index if not exists skin_check_ins_user_id_fk_idx on public.skin_check_ins (user_id);
create index if not exists skin_concern_traits_trait_fk_idx on public.skin_concern_traits (trait);
create index if not exists skin_routine_items_ingredient_id_fk_idx on public.skin_routine_items (ingredient_id);
create index if not exists skin_routine_items_user_id_fk_idx on public.skin_routine_items (user_id);
create index if not exists stability_checks_user_id_fk_idx on public.stability_checks (user_id);
create index if not exists stability_samples_user_id_fk_idx on public.stability_samples (user_id);
create index if not exists supplier_claims_reviewed_by_fk_idx on public.supplier_claims (reviewed_by);
create index if not exists supplier_claims_user_id_fk_idx on public.supplier_claims (user_id);
create index if not exists supplier_ingredients_added_by_fk_idx on public.supplier_ingredients (added_by);
create index if not exists supplier_prices_user_id_fk_idx on public.supplier_prices (user_id);
create index if not exists supplier_reviews_user_id_fk_idx on public.supplier_reviews (user_id);
create index if not exists suppliers_created_by_fk_idx on public.suppliers (created_by);
create index if not exists user_equipment_equipment_id_fk_idx on public.user_equipment (equipment_id);
create index if not exists wanted_replies_offer_id_fk_idx on public.wanted_replies (offer_id);
