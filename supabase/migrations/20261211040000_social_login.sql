-- Đăng nhập bằng Google / Facebook: lấy tên hiển thị từ hồ sơ nhà cung cấp
-- (Google và Facebook trả về full_name hoặc name thay vì display_name).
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
      'Thành viên ' || substr(new.id::text, 1, 6)
    )
  );
  return new;
end $$;
