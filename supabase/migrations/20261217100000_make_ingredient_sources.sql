-- OpenCosmetic – Nguồn nguyên liệu của từng mẻ.
--
--  * make_ingredient_sources: với mỗi mẻ (recipe_makes), thành viên ghi nguyên liệu nào lấy từ đâu:
--    nguồn tự làm trong sổ (my_ingredient_sources), cửa hàng trong danh bạ (suppliers), kèm ghi chú lô.
--  * Mục đích: so kết quả theo dõi mẻ (tách lớp, mốc, pH…) giữa nguồn tự làm và hàng mua, giữa các cửa hàng,
--    để biết nguồn nào đáng giữ khi cải tiến công thức.
--  * Riêng tư: chỉ chủ mẻ đọc và ghi (khác recipe_makes là công khai để tổng hợp độ ổn định).

create table public.make_ingredient_sources (
  make_id       bigint not null references public.recipe_makes (id) on delete cascade,
  ingredient_id text not null check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  source_id     bigint references public.my_ingredient_sources (id) on delete set null,
  supplier_id   bigint references public.suppliers (id) on delete set null,
  lot_note      text check (char_length(lot_note) <= 200),
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  updated_at    timestamptz not null default now(),
  primary key (make_id, ingredient_id)
);
create index make_ingredient_sources_source on public.make_ingredient_sources (source_id) where source_id is not null;

-- Chỉ gắn vào mẻ của mình và nguồn trong sổ của mình
create or replace function public.make_ingredient_sources_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.user_id := auth.uid();
  new.updated_at := now();
  if not exists (select 1 from public.recipe_makes m where m.id = new.make_id and m.user_id = auth.uid()) then
    raise exception 'Chỉ ghi nguồn cho mẻ của bạn' using errcode = '42501';
  end if;
  if new.source_id is not null and not exists (
    select 1 from public.my_ingredient_sources s where s.id = new.source_id and s.user_id = auth.uid()
  ) then
    raise exception 'Nguồn không có trong sổ của bạn' using errcode = '42501';
  end if;
  return new;
end $fn$;
create trigger make_ingredient_sources_guard before insert or update on public.make_ingredient_sources
  for each row execute function public.make_ingredient_sources_guard();

alter table public.make_ingredient_sources enable row level security;
create policy make_ingredient_sources_own on public.make_ingredient_sources for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.make_ingredient_sources from anon, authenticated;
grant select, delete on public.make_ingredient_sources to authenticated;
grant insert (make_id, ingredient_id, source_id, supplier_id, lot_note) on public.make_ingredient_sources to authenticated;
grant update (source_id, supplier_id, lot_note) on public.make_ingredient_sources to authenticated;
