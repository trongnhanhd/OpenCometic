-- Tác giả ghi được mẻ thử của công thức chưa xuất bản (nháp, chờ duyệt, bị trả về) để làm thử trong lúc chờ duyệt.
-- Đi kèm: mẻ của công thức chưa xuất bản không lộ ra ngoài. Trước đây mọi mẻ đều đọc công khai vì chỉ có công thức
-- đã xuất bản mới có mẻ; nay chỉ đọc được mẻ của mình hoặc mẻ của công thức mà mình xem được (theo RLS của recipes).

drop policy makes_read on public.recipe_makes;
create policy makes_read on public.recipe_makes for select
  using (user_id = auth.uid() or exists (select 1 from public.recipes r where r.id = recipe_id));

drop policy makes_write on public.recipe_makes;
create policy makes_write on public.recipe_makes for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.recipes r
      where r.id = recipe_id
        and (r.status = 'published'
             or (r.author_id = auth.uid() and r.status in ('draft', 'pending_review', 'rejected')))
    )
  );
