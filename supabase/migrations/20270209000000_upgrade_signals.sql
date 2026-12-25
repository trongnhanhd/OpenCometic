-- Số liệu để chỉnh giới hạn ba gói: người dùng chạm mức nào, bấm vào tính năng Pro nào.
--   * upgrade_asks: mỗi người mở hộp nâng cấp từ tính năng nào, mỗi ngày tính một lần. Khách chưa đăng nhập không ghi.
--   * note_upgrade_ask(tính năng): trang web gọi khi hộp nâng cấp mở ra.
--   * plan_limit_stats(số ngày): bảng tổng hợp cho quản trị viên, chỉ có số người, không có tên ai.

create table public.upgrade_asks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day     date not null,
  ask     text not null check (ask in ('optimize', 'compare', 'label', 'recipe', 'legal', 'guide', 'skin', 'history', 'print', 'pif', 'kit', 'pro')),
  primary key (user_id, day, ask)
);
comment on table public.upgrade_asks is 'Tính năng Pro mà người dùng bấm vào khi chưa có gói; chỉ ghi qua note_upgrade_ask(), giữ 180 ngày';
create index upgrade_asks_day_idx on public.upgrade_asks (day);
alter table public.upgrade_asks enable row level security;
create policy upgrade_asks_own on public.upgrade_asks for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.upgrade_asks from anon, authenticated;
grant select on public.upgrade_asks to authenticated;

create function public.note_upgrade_ask(p_ask text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if auth.uid() is null or public.is_premium() then return; end if;
  insert into public.upgrade_asks (user_id, day, ask) values (auth.uid(), v_day, p_ask) on conflict do nothing;
  delete from public.upgrade_asks where user_id = auth.uid() and day < v_day - 180;
end $$;
revoke execute on function public.note_upgrade_ask(text) from public, anon;
grant execute on function public.note_upgrade_ask(text) to authenticated;

-- kind 'limit': số người chạm mức của gói đang dùng. Phân tích nhãn và gửi duyệt xét từng ngày trong khoảng xem,
-- hồ sơ da, bộ kit và PIF xét số đang có. Gói tính theo hôm nay, không tính ban quản trị.
-- kind 'ask': số người bấm vào tính năng Pro trong khoảng xem.
create function public.plan_limit_stats(p_days integer default 30)
returns table (kind text, key text, plan text, cap integer, people integer, times integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_from date := (now() at time zone 'Asia/Ho_Chi_Minh')::date - least(greatest(coalesce(p_days, 30), 1), 180) + 1;
begin
  if not public.is_admin() then raise exception 'Chỉ quản trị viên'; end if;
  return query
  with tier as (
    select p.id, case when p.business_until > now() then 'business' when p.premium_until > now() then 'pro' else 'free' end as plan
      from public.profiles p where p.role = 'member'
  ),
  caps (key, plan, cap) as (
    values ('labels', 'free', 3), ('labels', 'pro', 30), ('reviews', 'free', 1), ('reviews', 'pro', 3), ('reviews', 'business', 3),
           ('skin', 'free', 3), ('skin', 'pro', 10), ('skin', 'business', 10), ('kits', 'pro', 10), ('pif', 'pro', 10), ('pif', 'business', 50)
  ),
  uses (key, user_id, n) as (
    select 'labels', l.user_id, l.uses from public.label_usage l where l.day >= v_from
    union all
    select 'reviews', e.actor_id, count(*)::int from public.moderation_events e
     where e.entity_type = 'recipe' and e.to_status = 'pending_review' and e.created_at >= v_from::timestamp at time zone 'Asia/Ho_Chi_Minh'
     group by e.actor_id, (e.created_at at time zone 'Asia/Ho_Chi_Minh')::date
    union all
    select 'skin', s.user_id, count(*)::int from public.skin_profiles s group by s.user_id
    union all
    select 'kits', k.seller_id, count(*)::int from public.recipe_kits k where k.status = 'open' group by k.seller_id
    union all
    select 'pif', d.owner_id, count(*)::int from public.pif_dossiers d group by d.owner_id
  )
  select 'limit', c.key, c.plan, c.cap, count(distinct u.user_id)::int, count(u.user_id)::int
    from caps c
    left join (select x.key, x.user_id, x.n, t.plan from uses x join tier t on t.id = x.user_id) u
      on u.key = c.key and u.plan = c.plan and u.n >= c.cap
   group by c.key, c.plan, c.cap
  union all
  select 'ask', a.ask, 'free', null, count(distinct a.user_id)::int, count(*)::int
    from public.upgrade_asks a where a.day >= v_from group by a.ask;
end $$;
revoke execute on function public.plan_limit_stats(integer) from public, anon;
grant execute on function public.plan_limit_stats(integer) to authenticated;
