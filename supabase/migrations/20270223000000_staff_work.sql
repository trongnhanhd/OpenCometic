-- Việc đang chờ ban quản trị, đếm một lượt. Dùng cho chuông, trang Thông báo, menu khu quản trị và /admin (lib/admin-work.ts).
-- Đếm thẳng từ dữ liệu nên việc xử lý xong là tự hết báo, không phải đánh dấu đã đọc.
-- Mỗi khoá khớp với danh sách ở trang đích. Người không thuộc ban quản trị nhận {}; điều hành viên chỉ nhận mục họ vào được.
create function public.staff_work()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v jsonb;
begin
  if not public.is_staff() then
    return '{}';
  end if;
  v := jsonb_build_object(
    'recipes', (select count(*) from public.recipes where status = 'pending_review' and published_at is null),
    'taken_down', (select count(*) from public.recipes where status = 'pending_review' and published_at is not null),
    'warnings', (select count(*) from public.safety_warnings where status in ('pending_review', 'needs_changes')),
    'reports', (select count(*) from public.content_reports where status = 'open'),
    'photos', (select count(*) from public.recipe_photos where status = 'pending'),
    'proposals', (select count(*) from public.ingredient_proposals where status = 'pending'),
    'substitutes', (select count(*) from public.ingredient_substitutes where status = 'pending'),
    'suppliers', (select count(*) from public.suppliers where status = 'pending'),
    'claims', (select count(*) from public.supplier_claims where status = 'pending'),
    'posts', (select count(*) from public.forum_posts where status = 'pending'),
    'disputes', (select count(*) from public.kit_disputes where status = 'open'),
    -- Đã báo giá và đang giao thì chờ khách, không phải việc của ban quản trị
    'requests', (select count(*) from public.custom_requests where status in ('submitted', 'paid', 'in_progress')),
    'errors', (select count(*) from public.error_reports where status = 'open')
  );
  if public.is_admin() then
    v := v || jsonb_build_object(
      -- Cùng điều kiện với TO_SHIP trong lib/kit-orders.ts
      'kit_orders', (select count(*) from public.kit_orders where kind <> 'made' and (status = 'PAID' or (status = 'PENDING_PAYMENT' and payment_method = 'COD'))),
      'made_orders', (select count(*) from public.kit_orders where kind = 'made' and (status = 'PAID' or (status = 'PENDING_PAYMENT' and payment_method = 'COD'))),
      'receipts', (select count(*) from public.payment_receipts where status = 'pending'),
      'maker_payouts', (select count(*) from public.made_payouts p join public.kit_orders o on o.id = p.order_id where p.paid_at is null and o.status = 'COMPLETED'),
      'referral_payouts', (select count(*) from public.referral_payouts where status = 'requested'),
      'makers', (select count(*) from public.made_makers where status = 'pending'),
      'experts', (select count(*) from public.maker_profiles where status = 'pending'),
      'formula_orders', (select count(*) from public.formula_orders o where o.status = 'pending_match' and not exists (select 1 from public.order_proposals p where p.order_id = o.id)),
      -- Khách để lại số và đồng ý cho gọi; 90 ngày là khoảng dài nhất trang Khách đăng ký hiện
      'leads', (select count(*) from public.campaign_leads where status = 'new' and contact_ok and phone is not null and created_at > now() - interval '90 days'),
      'appeals', (select count(*) from public.appeals where status = 'open'),
      'nominations', (select count(*) from public.moderator_nominations where status = 'open')
    );
  end if;
  return v;
end $$;
revoke execute on function public.staff_work() from public, anon;
grant execute on function public.staff_work() to authenticated;

notify pgrst, 'reload schema';
