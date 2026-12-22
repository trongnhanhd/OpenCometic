-- Thiết kế công thức: báo giá nguyên liệu theo nhà cung cấp và kế hoạch giá vốn / bộ kit.
--   * my_supplier_quotes: mỗi thành viên ghi nhiều báo giá cho một nguyên liệu (mỗi nơi mua một giá) để so sánh nơi mua.
--     Khác my_ingredient_prices (một nguyên liệu một giá đang dùng). Chỉ chủ sở hữu đọc được.
--   * recipe_designs: yêu cầu thiết kế, giá vốn mục tiêu và kế hoạch bộ kit của một công thức. Chỉ chủ sở hữu đọc được,
--     vì giá vốn và mức lãi không phải phần công khai của công thức.

create table public.my_supplier_quotes (
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id text not null references public.ingredients (id) on delete cascade,
  supplier      text not null check (char_length(supplier) between 1 and 120 and supplier = btrim(supplier)),
  price_vnd     int not null check (price_vnd > 0 and price_vnd <= 1000000000),
  pack_g        numeric(10,2) not null check (pack_g > 0 and pack_g <= 1000000),
  updated_at    timestamptz not null default now(),
  primary key (user_id, ingredient_id, supplier)
);
create index my_supplier_quotes_ingredient_idx on public.my_supplier_quotes (ingredient_id);

create or replace function public.my_quote_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
  end if;
  new.updated_at := now();
  if tg_op = 'INSERT' and (select count(*) from public.my_supplier_quotes q where q.user_id = new.user_id) >= 5000 then
    raise exception 'Mỗi thành viên lưu tối đa 5000 báo giá';
  end if;
  return new;
end $fn$;
revoke execute on function public.my_quote_before_write() from public, anon, authenticated;
create trigger my_supplier_quotes_before_write before insert or update on public.my_supplier_quotes
  for each row execute function public.my_quote_before_write();

alter table public.my_supplier_quotes enable row level security;
create policy my_quotes_all on public.my_supplier_quotes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.my_supplier_quotes from anon, authenticated;
grant select, delete on public.my_supplier_quotes to authenticated;
grant insert (ingredient_id, supplier, price_vnd, pack_g), update (ingredient_id, supplier, price_vnd, pack_g)
  on public.my_supplier_quotes to authenticated;

create table public.recipe_designs (
  recipe_id  text not null references public.recipes (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and char_length(data::text) <= 10000),
  updated_at timestamptz not null default now(),
  primary key (recipe_id, user_id)
);
create index recipe_designs_user_idx on public.recipe_designs (user_id);

create or replace function public.recipe_design_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end $fn$;
revoke execute on function public.recipe_design_before_write() from public, anon, authenticated;
create trigger recipe_designs_before_write before insert or update on public.recipe_designs
  for each row execute function public.recipe_design_before_write();

alter table public.recipe_designs enable row level security;
-- Chỉ ghi được cho công thức mà người dùng xem được (RLS của recipes áp dụng trong câu exists)
create policy recipe_designs_all on public.recipe_designs for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id));
revoke all on public.recipe_designs from anon, authenticated;
grant select, delete on public.recipe_designs to authenticated;
grant insert (recipe_id, data), update (recipe_id, data) on public.recipe_designs to authenticated;
