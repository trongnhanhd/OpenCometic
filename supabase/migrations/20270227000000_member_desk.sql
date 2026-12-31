-- Quản lý thành viên (/admin/thanh-vien): ai đang chờ ban quản trị thì lên trên, theo mức cấp thiết.
--   * member_tasks(): mỗi dòng là một việc của một thành viên. Mức 3 là gấp, 2 là cần sớm, 1 là thường; chờ quá số ngày cho phép thì tăng một mức.
--     Tên việc và trang đích nằm ở lib/member-tasks.ts, khớp từng loại (scripts/check-member-tasks.mts).
--   * admin_members(): danh sách thành viên theo nhóm, có tìm và chia trang. Quản trị viên nằm ở /admin/quan-tri-vien.
--   * message_member(): quản trị viên nhắn một thành viên, tin tới trang Thông báo của người đó.

create function public.member_tasks()
returns table (member uuid, kind text, ref text, level int, since timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.member, t.kind, t.ref, least(3, t.base + (t.since < now() - make_interval(days => t.days))::int), t.since
    from (
      -- Tiền và khiếu nại của khách
      select user_id as member, 'refund' as kind, payment_code as ref, 3 as base, 0 as days, created_at as since from public.refund_claims where status = 'pending'
      union all select r.user_id, 'dispute', d.id::text, 3, 0, d.created_at from public.kit_disputes d join public.kit_requests r on r.id = d.order_id where d.status = 'open'
      union all select user_id, 'receipt', payment_code, 2, 1, created_at from public.payment_receipts where status = 'pending'
      union all select member_id, 'payout', id::text, 2, 3, created_at from public.referral_payouts where status = 'requested'
      -- Vi phạm: người gửi báo cáo, và người có nội dung bị báo cáo
      union all select reporter_id, 'report_sent', id::text, 2, 3, created_at from public.content_reports where status = 'open'
      union all select o.owner, 'reported', c.id::text, case when c.reason in ('unsafe', 'offensive') then 3 else 2 end, 3, c.created_at
                  from public.content_reports c cross join lateral public.appeal_target(c.entity_type, c.entity_id) o where c.status = 'open'
      union all select user_id, 'appeal', id::text, 2, 7, created_at from public.appeals where status = 'open'
      -- Đơn và yêu cầu; cùng điều kiện với staff_work()
      union all select user_id, case when kind = 'made' then 'made_order' else 'kit_order' end, payment_code, 2, 3, coalesce(paid_at, created_at)
                  from public.kit_orders where status = 'PAID' or (status = 'PENDING_PAYMENT' and payment_method = 'COD')
      union all select member_id, 'request', id::text, 2, 3, coalesce(paid_at, created_at) from public.custom_requests where status in ('submitted', 'paid', 'in_progress')
      union all select o.user_id, 'formula_order', o.id::text, 1, 3, o.created_at
                  from public.formula_orders o where o.status = 'pending_match' and not exists (select 1 from public.order_proposals p where p.order_id = o.id)
      union all select user_id, 'lead', id::text, 1, 3, created_at
                  from public.campaign_leads where status = 'new' and contact_ok and phone is not null and created_at > now() - interval '90 days'
      -- Đóng góp chờ duyệt
      union all select author_id, 'recipe', id, 1, 7, updated_at from public.recipes where status = 'pending_review'
      union all select user_id, 'photo', id::text, 1, 7, created_at from public.recipe_photos where status = 'pending'
      union all select author_id, 'post', id::text, 1, 7, created_at from public.forum_posts where status = 'pending'
      union all select user_id, 'proposal', id::text, 1, 7, created_at from public.ingredient_proposals where status = 'pending'
      union all select user_id, 'claim', id::text, 1, 7, created_at from public.supplier_claims where status = 'pending'
      union all select user_id, 'maker', id::text, 1, 7, created_at from public.made_makers where status = 'pending'
      union all select user_id, 'expert', user_id::text, 1, 7, created_at from public.maker_profiles where status = 'pending'
      union all select nominee_id, 'nomination', id::text, 1, 7, created_at from public.moderator_nominations where status = 'open' and accepted
    ) t
   where t.member is not null
$$;
revoke execute on function public.member_tasks() from public, anon, authenticated;

create function public.admin_members(p_group text default 'tat-ca', p_q text default null, p_page int default 1, p_per int default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(replace(replace(replace(public.vn_fold(btrim(p_q)), '\', '\\'), '%', '\%'), '_', '\_'), '');
  v_per int := least(greatest(coalesce(p_per, 20), 1), 100);
  v_out jsonb;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được danh sách thành viên';
  end if;
  with task as materialized (
    select member, kind, max(level) as level, min(since) as since, count(*)::int as n,
           (array_agg(ref order by level desc, since))[1] as ref
      from public.member_tasks() group by member, kind
  ), todo as (
    select member, max(level) as level, min(since) as since, bool_or(kind in ('refund', 'dispute', 'report_sent', 'appeal')) as complaint,
           jsonb_agg(jsonb_build_object('kind', kind, 'level', level, 'ref', ref, 'since', since, 'count', n) order by level desc, since) as tasks
      from task group by member
  ), given as (
    select member, count(*)::int as n from (
      select author_id as member from public.recipes where status = 'published' and visibility = 'public'
      union all select author_id from public.forum_posts where status = 'visible'
      union all select author_id from public.forum_replies where status = 'visible'
      union all select user_id from public.comments where status = 'visible'
      union all select user_id from public.ratings where status = 'visible'
      union all select user_id from public.ingredient_reviews where status = 'visible') g
     where member is not null group by member
  ), base as (
    select p.id, p.display_name, u.email::text as email, p.role, p.expert_title, p.created_at, p.premium_until, p.business_until,
           greatest(u.last_sign_in_at, (select max(greatest(s.created_at, s.refreshed_at at time zone 'UTC')) from auth.sessions s where s.user_id = p.id)) as seen,
           -- Gói còn hạn thì lấy hạn xa nhất
           nullif(greatest(p.premium_until, p.business_until, now()), now()) as plan_until,
           coalesce(t.level, 0) as level, t.since, coalesce(t.complaint, false) as complaint, coalesce(t.tasks, '[]') as tasks, coalesce(g.n, 0) as given
      from public.profiles p
      join auth.users u on u.id = p.id
      left join todo t on t.member = p.id
      left join given g on g.member = p.id
     where p.role <> 'admin' and (v_q is null or public.vn_fold(p.display_name) like '%' || v_q || '%' or lower(u.email) like '%' || v_q || '%')
  ), sorted as (
    select b.*, m.grp
      from base b cross join lateral (values
        ('tat-ca', true), ('can-xu-ly', b.level > 0), ('khieu-nai', b.complaint), ('moi', b.created_at > now() - interval '7 days'),
        ('sap-het-goi', b.plan_until < now() + interval '14 days'), ('dong-gop', b.given >= 3),
        ('vang', coalesce(b.seen, b.created_at) < now() - interval '30 days')) m(grp, ok)
     where m.ok
  )
  select jsonb_build_object(
    'counts', (select coalesce(jsonb_object_agg(grp, n), '{}') from (select grp, count(*) as n from sorted group by grp) c),
    'rows', (select coalesce(jsonb_agg(to_jsonb(r) - 'grp' - 'complaint' - 'since' - 'premium_until' - 'k' order by r.k), '[]') from (
      select s.*, s.business_until > now() as business,
             row_number() over (order by s.level desc, s.since, case when p_group = 'sap-het-goi' then s.plan_until end, case when p_group = 'dong-gop' then s.given end desc, s.created_at desc, s.id) as k
        from sorted s where s.grp = p_group
       order by k limit v_per offset (greatest(coalesce(p_page, 1), 1) - 1) * v_per) r)
  ) into v_out;
  return v_out;
end $$;

-- Tin nhắn của ban quản trị là một loại thông báo riêng
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing', 'group_buy', 'watch', 'payment', 'reminder', 'staff'));

create function public.message_member(p_user uuid, p_title text, p_body text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_title text := btrim(coalesce(p_title, ''));
  v_body text := btrim(coalesce(p_body, ''));
  v_name text;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên nhắn được cho thành viên';
  end if;
  if char_length(v_title) not between 3 and 120 or char_length(v_body) not between 3 and 500 then
    raise exception 'Hãy ghi tiêu đề từ 3 tới 120 chữ và nội dung từ 3 tới 500 chữ';
  end if;
  select display_name into v_name from public.profiles where id = p_user;
  if v_name is null or p_user = auth.uid() then
    raise exception 'Không tìm thấy thành viên này';
  end if;
  perform public.notify(p_user, 'staff', v_title, v_body, null);
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('profile', p_user::text, null, 'messaged', auth.uid(), 'Nhắn thành viên: ' || v_title);
  return v_name;
end $$;

revoke execute on function public.admin_members(text, text, int, int), public.message_member(uuid, text, text) from public, anon;
grant execute on function public.admin_members(text, text, int, int), public.message_member(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
