-- Ngày sửa của nguyên liệu, cho <lastmod> trong sitemap.xml.
--
-- Nguyên liệu đang có để trống: không biết ngày sửa thật, mà ghi ngày hôm nay cho cả nghìn trang thì Google coi ngày trong
-- sitemap là không đáng tin. Từ giờ thêm mới hoặc sửa nội dung hiện trên trang thì ngày tự ghi; chạy lại seed với nội dung
-- y hệt hoặc cập nhật giá tham khảo thì không đổi ngày.
alter table public.ingredients add column updated_at timestamptz;
alter table public.ingredients alter column updated_at set default now();

create function public.ingredients_touch()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  new.updated_at := now();
  return new;
end $fn$;
revoke execute on function public.ingredients_touch() from public, anon, authenticated;

create trigger ingredients_touch before update on public.ingredients
  for each row when (
    (old.name_vi, old.name_en, old.inci_name, old.is_blend, old.inci_components, old.functions, old.phase_hint, old.typical_use_min,
     old.typical_use_max, old.allergens, old.notes, old.origin, old.is_vegan, old.status, old.source_ids)
    is distinct from
    (new.name_vi, new.name_en, new.inci_name, new.is_blend, new.inci_components, new.functions, new.phase_hint, new.typical_use_min,
     new.typical_use_max, new.allergens, new.notes, new.origin, new.is_vegan, new.status, new.source_ids))
  execute function public.ingredients_touch();
