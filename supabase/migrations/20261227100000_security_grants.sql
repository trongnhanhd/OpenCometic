-- Thu hẹp quyền gọi hàm qua API (cảnh báo bảo mật của Supabase).
-- 1. Hàm trigger không bao giờ cần gọi trực tiếp: bỏ quyền EXECUTE của public, anon, authenticated.
--    Trigger vẫn chạy bình thường vì Postgres chỉ kiểm tra quyền này lúc tạo trigger.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype)
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- 2. Tên nguyên liệu tự nhập của một công thức bất kỳ (kể cả nháp, Pro, độc quyền) không được lộ cho người ngoài.
--    Chỉ validate_recipe (security definer, đã kiểm tra quyền xem công thức) gọi hàm này.
revoke execute on function public.recipe_custom_ingredients(text) from public, anon, authenticated;
