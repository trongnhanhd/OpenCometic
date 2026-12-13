-- Lô 33: theo dõi nguyên liệu.
--   Thành viên theo dõi nguyên liệu mình hay dùng để được báo:
--     * price_alerts: có báo giá mới ở cửa hàng đã duyệt rẻ hơn giá thấp nhất trước đó (theo gam) từ 5% trở lên.
--     * local_alerts: có tin chia lẻ hoặc đợt mua chung mới ở tỉnh trong "khu vực của tôi".
--   Mỗi người theo dõi tối đa 100 nguyên liệu. Mỗi người nhận tối đa một báo giảm giá cho mỗi nguyên liệu mỗi ngày.
--   Danh sách theo dõi là riêng tư; người đăng tin không biết ai được báo.

create table public.ingredient_watches (
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  price_alerts   boolean not null default true,
  local_alerts   boolean not null default true,
  created_at     timestamptz not null default now(),
  primary key (user_id, ingredient_id)
);
create index ingredient_watches_ing_idx on public.ingredient_watches (ingredient_id);

create or replace function public.ingredient_watches_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.user_id := auth.uid();
  if (select count(*) from public.ingredient_watches where user_id = auth.uid()) >= 100 then
    raise exception 'Bạn đã theo dõi 100 nguyên liệu, hãy bỏ bớt trước khi thêm';
  end if;
  return new;
end $fn$;
create trigger ingredient_watches_guard before insert on public.ingredient_watches
  for each row execute function public.ingredient_watches_guard();

alter table public.ingredient_watches enable row level security;
create policy ingredient_watches_own on public.ingredient_watches for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.ingredient_watches from anon, authenticated;
grant select, delete on public.ingredient_watches to authenticated;
grant insert (ingredient_id, price_alerts, local_alerts), update (price_alerts, local_alerts) on public.ingredient_watches to authenticated;

-- Loại thông báo mới
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing', 'group_buy', 'watch'));

-- Báo người theo dõi ở cùng tỉnh khi có tin chia lẻ / mua chung mới
create or replace function public.watch_notify_local(p_ing text, p_province text, p_actor uuid, p_title text, p_link text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r record;
begin
  for r in
    select w.user_id
    from public.ingredient_watches w
    join public.member_areas a on a.user_id = w.user_id and a.province = p_province
    where w.ingredient_id = p_ing and w.local_alerts and w.user_id <> p_actor
    limit 200
  loop
    perform public.notify(r.user_id, 'watch', p_title, null, p_link);
  end loop;
end $fn$;
revoke execute on function public.watch_notify_local(text, text, uuid, text, text) from public, anon, authenticated;

create or replace function public.ingredient_offers_watch()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  ing text;
  prov text;
begin
  select name_vi into ing from public.ingredients where id = new.ingredient_id;
  select name_vi into prov from public.vn_provinces where code = new.province;
  perform public.watch_notify_local(new.ingredient_id, new.province, new.user_id,
    format('%s %s %s ở %s', case new.kind when 'share' then 'Có người chia lẻ' when 'give' then 'Có người tặng' else 'Có người đổi' end,
      trim(to_char(new.amount_g, 'FM999990.##')) || ' g', ing, prov),
    '/sharing/' || new.id);
  return null;
end $fn$;
create trigger ingredient_offers_watch after insert on public.ingredient_offers
  for each row execute function public.ingredient_offers_watch();

create or replace function public.group_buys_watch()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  ing text;
  prov text;
begin
  select name_vi into ing from public.ingredients where id = new.ingredient_id;
  select name_vi into prov from public.vn_provinces where code = new.province;
  perform public.watch_notify_local(new.ingredient_id, new.province, new.user_id,
    format('Đợt mua chung %s mới ở %s', ing, prov), '/group-buys/' || new.id);
  return null;
end $fn$;
create trigger group_buys_watch after insert on public.group_buys
  for each row execute function public.group_buys_watch();

-- Báo giảm giá: báo giá mới (hoặc sửa giá) rẻ hơn giá thấp nhất của các báo giá khác ít nhất 5%
create or replace function public.supplier_prices_watch()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  per_g numeric;
  prev numeric;
  ing text;
  shop text;
  v_link text;
  r record;
begin
  if new.status <> 'visible' then
    return null;
  end if;
  if tg_op = 'UPDATE' and new.price_vnd = old.price_vnd and new.pack_g = old.pack_g then
    return null;
  end if;
  if not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
    return null;
  end if;
  per_g := new.price_vnd / new.pack_g;
  select min(p.price_vnd / p.pack_g) into prev
  from public.supplier_prices p
  join public.suppliers s on s.id = p.supplier_id and s.status = 'visible'
  where p.ingredient_id = new.ingredient_id and p.status = 'visible' and p.reported_on > current_date - 365
    and not (p.supplier_id = new.supplier_id and p.user_id = new.user_id);
  if prev is null or per_g > prev * 0.95 then
    return null;
  end if;
  select name_vi into ing from public.ingredients where id = new.ingredient_id;
  select name into shop from public.suppliers where id = new.supplier_id;
  v_link := '/ingredients/' || new.ingredient_id || '#noi-mua';
  for r in
    select w.user_id from public.ingredient_watches w
    where w.ingredient_id = new.ingredient_id and w.price_alerts and w.user_id <> new.user_id
      and not exists (select 1 from public.notifications n
        where n.user_id = w.user_id and n.kind = 'watch' and n.link = v_link and n.created_at > now() - interval '1 day')
    limit 500
  loop
    perform public.notify(r.user_id, 'watch',
      format('Giá %s giảm còn %s đ / 100 g', ing, replace(to_char(round(per_g * 100, -2), 'FM999,999,999'), ',', '.')),
      format('Ở %s, rẻ hơn %s%% so với giá thấp nhất trước đó.', shop, round((1 - per_g / prev) * 100)),
      v_link);
  end loop;
  return null;
end $fn$;
create trigger supplier_prices_watch after insert or update of price_vnd, pack_g on public.supplier_prices
  for each row execute function public.supplier_prices_watch();
