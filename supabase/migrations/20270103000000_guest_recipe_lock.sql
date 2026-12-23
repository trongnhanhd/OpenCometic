-- Khách chưa đăng nhập chỉ đọc được phần giới thiệu của công thức. Trước đây trang đã ẩn tỷ lệ và cách làm,
-- nhưng ai có khoá công khai của trang vẫn đọc thẳng được từ CSDL.
-- Quyền theo cột: thành viên (authenticated) và RLS giữ nguyên.

revoke all on public.recipe_items, public.recipe_steps, public.recipe_phases from anon;

-- Có nguyên liệu nào, ở pha nào; không có percentage và note
grant select (id, recipe_id, phase_code, position, ingredient_id, is_qs, is_optional) on public.recipe_items to anon;
-- Có bao nhiêu bước; không có lời các bước
grant select (recipe_id, step_no) on public.recipe_steps to anon;
-- Tên pha; không có nhiệt độ
grant select (recipe_id, code, name_vi, position) on public.recipe_phases to anon;

-- Kiểm tra tự động nêu tỷ lệ trong thông báo; chỉ tác giả và điều hành viên dùng tới
revoke execute on function public.validate_recipe(text), public.validate_recipe_core(text) from public, anon;
grant execute on function public.validate_recipe(text), public.validate_recipe_core(text) to authenticated;

-- Bài giới thiệu công thức của nhóm biên tập trên trang cộng đồng (ai cũng đọc được) chép sẵn tỷ lệ:
-- bỏ con số ở các dòng "• Pha …", giữ tên nguyên liệu. Tỷ lệ vẫn còn nguyên trong công thức đính kèm.
update public.forum_posts p
set body = replace(
  (select string_agg(
            case when l.line like '• Pha %' then regexp_replace(l.line, ' [0-9]+(,[0-9]+)?%(?=,| \(vừa đủ\)|\s*$)', '', 'g') else l.line end,
            e'\n' order by l.n)
   from regexp_split_to_table(p.body, e'\n') with ordinality as l(line, n)),
  'Bấm vào công thức đính kèm để xem từng bước, tính lại theo mẻ của bạn, tải JSON/CSV',
  'Đăng nhập rồi bấm vào công thức đính kèm để xem tỷ lệ, từng bước, tính lại theo mẻ của bạn, tải bảng CSV')
where p.category = 'recipe' and p.recipe_id is not null
  and p.body like '%Đây là khung phổ thông của nhóm biên tập%';
