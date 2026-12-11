-- Tạo 2 tài khoản quản trị đầu tiên cho OpenCosmetic.
-- KHÔNG ghi email thật vào file này rồi commit. Sao chép nội dung vào Supabase → SQL Editor, thay email rồi chạy.
--
-- Bước 1. Mỗi người mở trang /login của site, nhập email của mình và bấm liên kết trong thư
--         (tài khoản được tạo tự động, không có mật khẩu).
-- Bước 2. Chạy hai dòng dưới trong SQL Editor (SQL Editor chạy không có người dùng đăng nhập,
--         nên được phép cấp quyền; gọi qua API sẽ bị từ chối).
-- Bước 3. Kiểm tra bằng câu select cuối.
--
-- Cần ít nhất hai người có vai trò moderator/admin vì không ai được tự duyệt cảnh báo
-- hay tự xuất bản công thức của chính mình.

select public.grant_role_by_email('admin1@example.com', 'admin');
select public.grant_role_by_email('admin2@example.com', 'admin');

select u.email, p.display_name, p.role
from public.profiles p join auth.users u on u.id = p.id
where p.role in ('admin', 'moderator')
order by u.email;
