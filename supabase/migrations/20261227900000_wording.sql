-- Thống nhất cách dùng từ trong dữ liệu hiển thị:
--   lô hội → nha đam; rượu béo → cồn béo; thử thách vi sinh → thử hiệu lực bảo quản;
--   hạnh nhân mơ, nhân hạt mơ → hạt mơ (Prunus Armeniaca Kernel Oil, không phải hạnh nhân);
--   lau khô dụng cụ → để khô tự nhiên (khớp hướng dẫn ở trang Dụng cụ).
-- Không đổi đường dẫn công thức. Không đụng cảnh báo an toàn: đổi chữ sẽ đưa cảnh báo về chờ duyệt.
-- Chỉ thay chữ nên chạy lại nhiều lần vẫn cho cùng kết quả.

create function pg_temp.wording(t text) returns text language sql immutable as $$
  select replace(replace(replace(replace(replace(replace(replace(replace(replace(t,
    'lô hội', 'nha đam'), 'Lô hội', 'Nha đam'),
    'rượu béo', 'cồn béo'), 'Rượu béo', 'Cồn béo'),
    'thử thách vi sinh', 'thử hiệu lực bảo quản'), 'Thử thách vi sinh', 'Thử hiệu lực bảo quản'),
    'thử thách hệ bảo quản', 'thử hiệu lực bảo quản'),
    'hạnh nhân mơ', 'hạt mơ'), 'nhân hạt mơ', 'hạt mơ')
$$;

update public.ingredients
   set name_vi = pg_temp.wording(name_vi), notes = pg_temp.wording(notes)
 where concat_ws(' ', name_vi, notes) ~* 'lô hội|rượu béo|hạnh nhân mơ|nhân hạt mơ|thử thách (vi sinh|hệ bảo quản)';

update public.ingredient_guides
   set role_vi = pg_temp.wording(role_vi), add_phase_vi = pg_temp.wording(add_phase_vi),
       ph_note_vi = pg_temp.wording(ph_note_vi), pairs_note_vi = pg_temp.wording(pairs_note_vi),
       protection_vi = pg_temp.wording(protection_vi), avoid_vi = pg_temp.wording(avoid_vi),
       notes_vi = pg_temp.wording(notes_vi)
 where concat_ws(' ', role_vi, add_phase_vi, ph_note_vi, pairs_note_vi, protection_vi, avoid_vi, notes_vi)
       ~* 'lô hội|rượu béo|hạnh nhân mơ|nhân hạt mơ|thử thách (vi sinh|hệ bảo quản)';

update public.ingredient_hlb set note_vi = pg_temp.wording(note_vi) where note_vi ~* 'rượu béo';

update public.inci_catalog_guides
   set role_vi = pg_temp.wording(role_vi), notes_vi = pg_temp.wording(notes_vi)
 where concat_ws(' ', role_vi, notes_vi) ~* 'lô hội|rượu béo|hạnh nhân mơ|nhân hạt mơ|thử thách (vi sinh|hệ bảo quản)';

-- Chỉ công thức của ban biên tập, không sửa bài của thành viên
update public.recipes
   set title_vi = pg_temp.wording(title_vi), description_vi = pg_temp.wording(description_vi),
       search_text = pg_temp.wording(search_text)
 where author_name = 'Nhóm biên tập OpenCosmetic'
   and concat_ws(' ', title_vi, description_vi, search_text) ~* 'lô hội|rượu béo|hạnh nhân mơ|nhân hạt mơ';

update public.recipe_steps s
   set text_vi = pg_temp.wording(
         regexp_replace(regexp_replace(regexp_replace(regexp_replace(s.text_vi,
           '^Sát khuẩn và lau thật khô dụng cụ;', 'Sát khuẩn dụng cụ, để khô tự nhiên hoàn toàn;'),
           '^Sát khuẩn và lau khô dụng cụ\.', 'Sát khuẩn dụng cụ, để khô tự nhiên.'),
           '^Sát khuẩn và lau thật khô dụng cụ, ([^.]+)\.', 'Sát khuẩn dụng cụ, \1; để khô tự nhiên hoàn toàn.'),
           '^Sát khuẩn và lau khô dụng cụ, ([^.]+)\.', 'Sát khuẩn dụng cụ, \1; để khô tự nhiên.'))
  from public.recipes r
 where r.id = s.recipe_id and r.author_name = 'Nhóm biên tập OpenCosmetic'
   and s.text_vi ~* 'lô hội|lau (thật )?khô dụng cụ';
