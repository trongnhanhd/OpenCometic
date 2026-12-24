-- Mức hoa hồng riêng. Thứ tự chọn: mức của bộ kit, rồi mức của người tiếp thị, rồi mức chung của cửa hàng.
-- Mức của bộ kit đứng trước để cửa hàng giữ được lãi ở bộ kit giá thấp, kể cả với người tiếp thị có mức cao.
-- Đơn chốt mức lúc đặt như trước; đổi mức không ảnh hưởng đơn đã đặt.

alter table public.shop_affiliates add column commission_pct int check (commission_pct between 1 and 50);
comment on column public.shop_affiliates.commission_pct is 'Mức riêng cho người này; trống thì theo mức chung';

create table public.shop_kit_rates (
  kit_id         bigint primary key references public.recipe_kits (id) on delete cascade,
  owner_id       uuid not null references public.profiles (id) on delete cascade,
  commission_pct int not null check (commission_pct between 1 and 50),
  updated_at     timestamptz not null default now()
);
create index shop_kit_rates_owner_idx on public.shop_kit_rates (owner_id);
alter table public.shop_kit_rates enable row level security;
-- Người tiếp thị xem mức qua affiliate_shops và my_kit_link; ghi qua set_kit_rate
create policy shop_kit_rates_read on public.shop_kit_rates for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.shop_kit_rates from public, anon, authenticated;
grant select on public.shop_kit_rates to authenticated;

create function public.affiliate_pct(p_affiliate bigint, p_kit bigint)
returns int language sql stable security definer set search_path = '' as $fn$
  select coalesce((select r.commission_pct from public.shop_kit_rates r where r.kit_id = p_kit and r.owner_id = a.owner_id), a.commission_pct, g.commission_pct)
    from public.shop_affiliates a join public.shop_programs g on g.owner_id = a.owner_id where a.id = p_affiliate
$fn$;
revoke execute on function public.affiliate_pct(bigint, bigint) from public, anon, authenticated;

create or replace function public.kit_requests_offer()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  k public.recipe_kits;
  c public.shop_promos;
  d record;
begin
  if tg_op = 'UPDATE' then
    if new.quantity <> old.quantity then
      select * into c from public.shop_promos where id = old.promo_id;
      new.discount_vnd := public.shop_promo_value(c, new.unit_price_vnd::bigint * new.quantity);
    end if;
    return new;
  end if;
  select * into k from public.recipe_kits where id = new.kit_id;
  -- Khoá rồi mới đếm lượt, để hai người không cùng lấy lượt cuối
  perform 1 from public.shop_promos where owner_id = k.seller_id and channel = 'kits' and active order by id for update;
  select * into d from public.kit_discount(k, new.quantity, new.promo_code, new.user_id);
  new.promo_id := d.promo;
  new.discount_vnd := d.discount;
  new.discount_label := d.label;
  new.affiliate_id := null;
  new.commission_pct := 0;
  -- Mã liên kết sai, đã khoá hoặc của chính người mua thì bỏ qua, không chặn đơn
  select a.id, public.affiliate_pct(a.id, k.id) into new.affiliate_id, new.commission_pct
    from public.shop_affiliates a join public.shop_programs g on g.owner_id = a.owner_id
   where a.code = new.affiliate_code and a.owner_id = k.seller_id and a.status = 'active' and a.member_id <> new.user_id
     and g.enabled and public.user_has_business(a.owner_id);
  new.commission_pct := coalesce(new.commission_pct, 0);
  if new.affiliate_id is null then
    new.affiliate_code := null;
  end if;
  return new;
end $fn$;

-- Đặt mức cho một người tiếp thị, hoặc bỏ mức riêng (p_pct trống). Người đó được báo khi mức đổi.
create function public.set_affiliate_rate(p_id bigint, p_pct int)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  a public.shop_affiliates;
  v_general int;
begin
  select * into a from public.shop_affiliates where id = p_id and owner_id = auth.uid() for update;
  if not found then
    raise exception 'Không tìm thấy người tiếp thị này';
  end if;
  if p_pct is not null and p_pct not between 1 and 50 then
    raise exception 'Hoa hồng từ 1 đến 50%%';
  end if;
  if p_pct is not null and not public.is_business() then
    raise exception 'Cần gói Business còn hạn để đặt mức riêng';
  end if;
  update public.shop_affiliates set commission_pct = p_pct where id = p_id;
  select commission_pct into v_general from public.shop_programs where owner_id = a.owner_id;
  if coalesce(p_pct, v_general) is distinct from coalesce(a.commission_pct, v_general) then
    perform public.notify(a.member_id, 'sharing', format('%s đổi mức hoa hồng của bạn thành %s%%', public.shop_name(a.owner_id), coalesce(p_pct, v_general)),
      format('Mức cũ %s%%. Áp dụng cho đơn đặt từ bây giờ, trừ bộ kit có mức riêng.', coalesce(a.commission_pct, v_general)), '/my/tiep-thi');
  end if;
end $fn$;

create function public.set_kit_rate(p_kit bigint, p_pct int)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not exists (select 1 from public.recipe_kits where id = p_kit and seller_id = auth.uid()) then
    raise exception 'Không tìm thấy bộ kit này trong cửa hàng của bạn';
  end if;
  if p_pct is null then
    delete from public.shop_kit_rates where kit_id = p_kit;
    return;
  end if;
  if p_pct not between 1 and 50 then
    raise exception 'Hoa hồng từ 1 đến 50%%';
  end if;
  if not public.is_business() then
    raise exception 'Cần gói Business còn hạn để đặt mức riêng';
  end if;
  insert into public.shop_kit_rates (kit_id, owner_id, commission_pct) values (p_kit, auth.uid(), p_pct)
  on conflict (kit_id) do update set commission_pct = excluded.commission_pct, owner_id = excluded.owner_id, updated_at = now();
end $fn$;

-- Liên kết của tôi cho một bộ kit và mức hoa hồng của bộ kit đó. Chương trình đang đóng thì không có dòng nào.
create function public.my_kit_link(p_kit bigint)
returns table (code text, commission_pct int) language sql stable security definer set search_path = '' as $fn$
  select a.code, public.affiliate_pct(a.id, k.id)
    from public.recipe_kits k
    join public.shop_affiliates a on a.owner_id = k.seller_id and a.member_id = (select auth.uid()) and a.status = 'active'
    join public.shop_programs g on g.owner_id = a.owner_id and g.enabled
   where k.id = p_kit and public.user_has_business(a.owner_id)
$fn$;
revoke execute on function public.set_affiliate_rate(bigint, int), public.set_kit_rate(bigint, int), public.my_kit_link(bigint) from public, anon;
grant execute on function public.set_affiliate_rate(bigint, int), public.set_kit_rate(bigint, int), public.my_kit_link(bigint) to authenticated;

-- commission_pct là mức của chính người xem khi có mức riêng (own_rate); kit_rates là các bộ kit đang bán có mức khác
drop function public.affiliate_shops();
create function public.affiliate_shops()
returns table (owner_id uuid, shop text, open boolean, commission_pct int, hold_days int, terms text, kits int, paid_vnd bigint, overdue int,
               code text, status text, payout_info text, clicks int, orders int, holding_vnd bigint, due_vnd bigint, sent_vnd bigint, received_vnd bigint,
               own_rate boolean, kit_rates jsonb)
language sql stable security definer set search_path = '' as $fn$
  select g.owner_id, public.shop_name(g.owner_id), x.open, coalesce(a.commission_pct, g.commission_pct), g.hold_days, g.terms,
    (select count(*)::int from public.recipe_kits k where k.seller_id = g.owner_id and k.status = 'open'),
    t.paid, t.overdue, a.code, a.status, a.payout_info, a.clicks,
    (select count(*)::int from public.kit_requests r where r.affiliate_id = a.id and r.status not in ('declined', 'withdrawn', 'returned')),
    t.holding, t.due, t.sent, t.received, a.commission_pct is not null,
    (select jsonb_agg(jsonb_build_object('id', q.id, 'title', q.title, 'pct', q.commission_pct) order by q.commission_pct desc, q.id)
       from (select k.id, k.title, r.commission_pct from public.shop_kit_rates r join public.recipe_kits k on k.id = r.kit_id
              where r.owner_id = g.owner_id and k.status = 'open' order by r.commission_pct desc, k.id limit 20) q)
  from public.shop_programs g
  cross join lateral (select g.enabled and public.user_has_business(g.owner_id) as open) x
  left join public.shop_affiliates a on a.owner_id = g.owner_id and a.member_id = (select auth.uid())
  cross join lateral (
    select coalesce(sum(c.amount_vnd) filter (where c.status in ('paid', 'confirmed')), 0)::bigint as paid,
      count(*) filter (where c.status = 'pending' and c.available_at < now() - interval '7 days')::int as overdue,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at > now()), 0)::bigint as holding,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'pending' and c.available_at <= now()), 0)::bigint as due,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and c.status = 'paid' and not public.commission_received(c.status, c.paid_at, c.denied_at)), 0)::bigint as sent,
      coalesce(sum(c.amount_vnd) filter (where c.member_id = a.member_id and public.commission_received(c.status, c.paid_at, c.denied_at)), 0)::bigint as received
    from public.shop_commissions c where c.owner_id = g.owner_id) t
  where (select auth.uid()) is not null and g.owner_id <> (select auth.uid()) and (x.open or a.id is not null)
  order by a.id is null, coalesce(a.commission_pct, g.commission_pct) desc limit 200
$fn$;
revoke execute on function public.affiliate_shops() from public, anon;
grant execute on function public.affiliate_shops() to authenticated;

notify pgrst, 'reload schema';
