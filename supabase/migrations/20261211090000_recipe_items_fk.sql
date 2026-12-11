-- recipe_items chỉ có khoá ngoại ghép (recipe_id, phase_code) → recipe_phases nên Data API (PostgREST)
-- không nhận ra quan hệ recipes → recipe_items khi nạp lại schema cache. Thêm khoá ngoại trực tiếp tới recipes.
alter table public.recipe_items
  add constraint recipe_items_recipe_id_fkey foreign key (recipe_id) references public.recipes (id) on delete cascade;

notify pgrst, 'reload schema';
