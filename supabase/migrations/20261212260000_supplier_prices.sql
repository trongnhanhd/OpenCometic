-- Lô 20: giá tham khảo theo cửa hàng do cộng đồng báo.
--   * supplier_prices: mỗi thành viên ghi một giá hiện tại (giá gói, khối lượng gói) cho mỗi cặp cửa hàng – nguyên liệu.
--     Báo giá lần nữa thì thay bản cũ. Cửa hàng phải đã duyệt; nếu cửa hàng chưa được ghi là bán nguyên liệu đó thì
--     tự thêm vào supplier_ingredients. Tối đa 50 báo giá mỗi người mỗi ngày. Ban quản trị ẩn được báo giá sai.
--   * supplier_price_stats: thống kê công khai (trung vị giá mỗi gam, thấp nhất, số báo giá, ngày gần nhất) trên các
--     báo giá đang hiện trong 365 ngày qua.

create table public.supplier_prices (
  supplier_id    bigint not null references public.suppliers (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  price_vnd      integer not null check (price_vnd between 1000 and 100000000),
  pack_g         numeric(10, 2) not null check (pack_g > 0 and pack_g <= 100000),
  note           text check (char_length(note) <= 200),
  status         text not null default 'visible' check (status in ('visible', 'hidden')),
  reported_on    date not null default current_date,
  updated_at     timestamptz not null default now(),
  primary key (supplier_id, ingredient_id, user_id)
);
create index supplier_prices_ing_idx on public.supplier_prices (ingredient_id);

create or replace function public.supplier_price_before_write()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.status := 'visible';
      if not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
        raise exception 'Cửa hàng chưa được duyệt';
      end if;
      if (select count(*) from public.supplier_prices where user_id = auth.uid() and updated_at > now() - interval '1 day') >= 50 then
        raise exception 'Bạn đã báo 50 giá trong 24 giờ qua';
      end if;
    else
      if old.status = 'hidden' then
        raise exception 'Báo giá đã bị ẩn, không sửa được';
      end if;
      new.status := old.status;
      new.user_id := old.user_id;
      new.supplier_id := old.supplier_id;
      new.ingredient_id := old.ingredient_id;
    end if;
    new.reported_on := current_date;
  end if;
  new.note := nullif(btrim(new.note), '');
  new.updated_at := now();
  return new;
end $fn$;
create trigger supplier_prices_before_write before insert or update on public.supplier_prices
  for each row execute function public.supplier_price_before_write();

-- Báo giá cho nguyên liệu chưa ghi ở cửa hàng thì ghi luôn
create or replace function public.supplier_price_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  insert into public.supplier_ingredients (supplier_id, ingredient_id, added_by)
  values (new.supplier_id, new.ingredient_id, new.user_id)
  on conflict do nothing;
  return null;
end $fn$;
create trigger supplier_prices_after_insert after insert on public.supplier_prices
  for each row execute function public.supplier_price_after_insert();

alter table public.supplier_prices enable row level security;
create policy supplier_prices_read on public.supplier_prices for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
create policy supplier_prices_insert on public.supplier_prices for insert to authenticated with check (user_id = auth.uid());
create policy supplier_prices_update on public.supplier_prices for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy supplier_prices_delete on public.supplier_prices for delete to authenticated
  using (user_id = auth.uid() or public.is_staff());
revoke all on public.supplier_prices from anon, authenticated;
grant select on public.supplier_prices to anon, authenticated;
grant insert (supplier_id, ingredient_id, price_vnd, pack_g, note), update (price_vnd, pack_g, note, status), delete
  on public.supplier_prices to authenticated;

-- Thống kê công khai: không lộ ai báo giá
create view public.supplier_price_stats with (security_invoker = true) as
select p.supplier_id,
       p.ingredient_id,
       count(*)::int                                                              as reports,
       round(percentile_cont(0.5) within group (order by p.price_vnd / p.pack_g)::numeric, 2) as median_vnd_per_g,
       round(min(p.price_vnd / p.pack_g), 2)                                       as min_vnd_per_g,
       (array_agg(p.pack_g order by p.reported_on desc, p.updated_at desc))[1]    as last_pack_g,
       (array_agg(p.price_vnd order by p.reported_on desc, p.updated_at desc))[1] as last_price_vnd,
       max(p.reported_on)                                                          as last_reported_on
from public.supplier_prices p
join public.suppliers s on s.id = p.supplier_id and s.status = 'visible'
where p.status = 'visible' and p.reported_on > current_date - 365
group by p.supplier_id, p.ingredient_id;
grant select on public.supplier_price_stats to anon, authenticated;
