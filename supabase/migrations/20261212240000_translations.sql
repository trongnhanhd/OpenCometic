-- Lô 18: bản dịch tiếng Anh cho trang /en.
--   * recipes.description_en, recipe_steps.text_en, safety_warnings.text_en (title_en đã có).
--   * save_recipe_translation(): tác giả hoặc ban quản trị lưu tiêu đề, mô tả và các bước tiếng Anh, kể cả khi công thức
--     đã xuất bản (chỉ đổi trường *_en, không đổi trạng thái hay nội dung tiếng Việt).
--   * translate_warning(): chỉ ban quản trị dịch cảnh báo an toàn (cảnh báo đã qua kiểm duyệt nên bản dịch cũng vậy).

alter table public.recipes add column description_en text check (char_length(description_en) <= 2000);
alter table public.recipe_steps add column text_en text check (char_length(text_en) <= 2000);
alter table public.safety_warnings add column text_en text check (char_length(text_en) <= 1000);

create or replace function public.save_recipe_translation(p_id text, p_title text, p_description text, p_steps jsonb)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  s jsonb;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or not (public.is_staff() or r.author_id = auth.uid()) then
    raise exception 'Bạn không dịch được công thức này';
  end if;
  if r.visibility = 'exclusive' then
    raise exception 'Công thức độc quyền không có bản tiếng Anh';
  end if;
  if char_length(btrim(coalesce(p_title, ''))) between 1 and 2 or char_length(p_title) > 200 then
    raise exception 'Tiêu đề tiếng Anh cần từ 3 đến 200 ký tự';
  end if;
  update public.recipes
     set title_en = nullif(btrim(p_title), ''), description_en = left(nullif(btrim(p_description), ''), 2000)
   where id = p_id;
  -- p_steps: [{"step_no": 1, "text_en": "..."}]; bước không có trong danh sách giữ nguyên
  for s in select * from jsonb_array_elements(coalesce(p_steps, '[]'::jsonb)) loop
    update public.recipe_steps
       set text_en = left(nullif(btrim(s ->> 'text_en'), ''), 2000)
     where recipe_id = p_id and step_no = (s ->> 'step_no')::int;
  end loop;
end $fn$;
revoke execute on function public.save_recipe_translation(text, text, text, jsonb) from public, anon;
grant execute on function public.save_recipe_translation(text, text, text, jsonb) to authenticated;

create or replace function public.translate_warning(p_id text, p_text text)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.is_staff() then
    raise exception 'Chỉ ban quản trị được dịch cảnh báo';
  end if;
  update public.safety_warnings set text_en = left(nullif(btrim(p_text), ''), 1000) where id = p_id;
  if not found then
    raise exception 'Không tìm thấy cảnh báo';
  end if;
end $fn$;
revoke execute on function public.translate_warning(text, text) from public, anon;
grant execute on function public.translate_warning(text, text) to authenticated;
