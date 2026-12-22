-- Người soạn bấm “Kết thúc” khi công thức chỉ để dùng (hoặc chưa muốn làm tiếp hồ sơ): bản đồ thôi nhắc việc của công thức đó.
-- Mỗi người chỉ đọc, thêm và xoá dòng của chính mình; bấm “Mở lại” là xoá dòng.
create table public.recipe_finishes (
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipe_id   text not null references public.recipes (id) on delete cascade,
  finished_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index recipe_finishes_recipe_idx on public.recipe_finishes (recipe_id);

alter table public.recipe_finishes enable row level security;
create policy recipe_finishes_read on public.recipe_finishes for select to authenticated using (user_id = (select auth.uid()));
create policy recipe_finishes_add on public.recipe_finishes for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.recipes r where r.id = recipe_id and r.author_id = (select auth.uid())));
create policy recipe_finishes_remove on public.recipe_finishes for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.recipe_finishes from public, anon, authenticated;
grant select, insert, delete on public.recipe_finishes to authenticated;
