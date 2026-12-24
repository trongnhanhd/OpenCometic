-- Mở công thức miễn phí cho khách và máy tìm kiếm: đọc được tỷ lệ, ghi chú, nhiệt độ pha và lời các bước
-- (đảo lại phần khoá theo cột của 20270103000000_guest_recipe_lock).
-- RLS giữ nguyên: công thức Pro, công thức độc quyền và bản chưa đăng vẫn không có dòng nào cho khách.
grant select (percentage, note) on public.recipe_items to anon;
grant select (text_vi, text_en) on public.recipe_steps to anon;
grant select (temp_min, temp_max) on public.recipe_phases to anon;

-- Form đăng nhập không còn hỏi tên. Tài khoản mới tạo bằng email lấy phần trước @ (bỏ đuôi +nhãn) làm tên hiển thị;
-- đăng nhập Google vẫn lấy tên của tài khoản Google. Trang nhắc đổi tên trong tuần đầu.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 80), ''),
      nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 80), ''),
      nullif(left(trim(new.raw_user_meta_data ->> 'name'), 80), ''),
      nullif(left(split_part(split_part(new.email, '@', 1), '+', 1), 80), ''),
      'Thành viên ' || substr(new.id::text, 1, 6)
    )
  );
  return new;
end $$;
