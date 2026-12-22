# Sao lưu và khôi phục

Gói miễn phí của Supabase không có sao lưu theo thời điểm, nên repo có workflow
[`.github/workflows/backup.yml`](../.github/workflows/backup.yml) chạy mỗi ngày lúc 2:00 (giờ Việt Nam).

- Chỉ sao lưu **dữ liệu nội dung**: schema `public` (công thức, nguyên liệu, hồ sơ, đánh giá, cộng đồng…) và danh mục ảnh
  `storage.buckets`, `storage.objects`. Cấu trúc bảng nằm trong `supabase/migrations`.
- **Không** sao lưu bảng tài khoản (`auth.users`, mật khẩu, email) để dữ liệu đăng nhập không rời Supabase.
- **Tệp ảnh** (nội dung trong Supabase Storage) không nằm trong cơ sở dữ liệu nên không có trong bản sao lưu.
- Bản sao lưu được **mã hoá AES-256** trước khi tải lên mục Artifacts của GitHub Actions, giữ 14 ngày.
  Repo công khai nên không bao giờ tải bản chưa mã hoá lên.

## Cài đặt (làm một lần)

1. Supabase → Project → **Connect** → chọn **Session pooler** (GitHub Actions chỉ có IPv4), sao chép chuỗi
   `postgresql://postgres.<mã dự án>:[YOUR-PASSWORD]@...pooler.supabase.com:5432/postgres` và thay mật khẩu cơ sở dữ liệu.
2. Tạo một mật khẩu mã hoá dài, ngẫu nhiên (ví dụ từ trình quản lý mật khẩu). **Lưu nó ngoài GitHub**: mất mật khẩu này thì
   không mở được bản sao lưu.
3. GitHub → repo → **Settings → Secrets and variables → Actions → New repository secret**, tạo:
   - `SUPABASE_DB_URL_SG`: chuỗi ở bước 1
   - `BACKUP_PASSPHRASE`: mật khẩu ở bước 2
4. Tab **Actions → Sao lưu cơ sở dữ liệu → Run workflow** để chạy thử; xem tệp ở mục Artifacts của lần chạy.

Không dán hai giá trị này vào issue, PR hay khung chat.

## Khôi phục

```bash
# 1. Giải mã (hỏi mật khẩu mã hoá)
gpg --decrypt opencosmetic-YYYYMMDDTHHMMZ.dump.gpg > backup.dump

# 2. Xem nội dung, hoặc nạp lại từng bảng bị mất / hỏng vào chính dự án hiện tại
pg_restore --list backup.dump
pg_restore --data-only --disable-triggers --no-owner --table=recipes -d "$SUPABASE_DB_URL" backup.dump
```

Vì không có bảng tài khoản, bản sao lưu dùng để **khôi phục nội dung trong cùng dự án Supabase** (tài khoản vẫn còn).
Hồ sơ `profiles` gắn với tài khoản: khi nạp sang một dự án mới, các dòng của người chưa có tài khoản ở dự án đó sẽ bị
từ chối; công thức của họ cần gán lại tác giả hoặc để trống.

Nên thử khôi phục vào một dự án Supabase riêng vài tháng một lần để chắc bản sao lưu dùng được.
