-- Đổi tên gói hiển thị: "thường" -> "Miễn phí", "premium" -> "Pro".
-- Chỉ đổi câu thông báo trong các hàm; tên cột, giá trị visibility = 'premium' và hàm is_premium() giữ nguyên.
-- Viết lại thân hàm bằng pg_get_functiondef + replace để không phải chép tay từng hàm (create or replace giữ nguyên quyền).
do $$
declare
  r record;
  d text;
begin
  for r in
    select p.oid
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and (p.prosrc ilike '%thành viên premium%' or p.prosrc ilike '%đăng ký premium%' or p.prosrc ilike '%Công thức premium%'
        or p.prosrc ilike '%Nâng cấp premium%' or p.prosrc ilike '%Thời hạn premium%' or p.prosrc ilike '%Tài khoản thường%')
  loop
    d := pg_get_functiondef(r.oid);
    d := replace(d, 'thành viên premium', 'thành viên gói Pro');
    d := replace(d, 'đăng ký premium', 'nâng cấp gói Pro');
    d := replace(d, 'Công thức premium', 'Công thức Pro');
    d := replace(d, 'Nâng cấp premium', 'Nâng cấp gói Pro');
    d := replace(d, 'Thời hạn premium', 'Thời hạn gói Pro');
    d := replace(d, 'Tài khoản thường', 'Gói Miễn phí');
    execute d;
  end loop;
end $$;

notify pgrst, 'reload schema';
