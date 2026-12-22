# Vùng máy chủ: Singapore

Web (Vercel, `sin1`) và cơ sở dữ liệu (Supabase `opencosmetic-singapore`, `ap-southeast-1`) chạy ở Singapore từ 22/12/2026.
Hai bên phải ở cùng vùng: nếu khác vùng, mỗi truy vấn tốn thêm khoảng 70 ms.

- Sao lưu và migration dùng secret `SUPABASE_DB_URL_SG` (chuỗi Session pooler của dự án Singapore).
- Dự án cũ ở Tokyo được giữ ít nhất một tuần, không còn nhận dữ liệu mới. Secret cũ `SUPABASE_DB_URL` trỏ tới dự án này.
- Công cụ chép vùng đã gỡ để không ghi đè nhầm dữ liệu thật; bản cũ nằm ở PR 174.
- Nếu chép cơ sở dữ liệu lần nữa bằng `pg_restore`/`psql`, chạy `notify pgrst, 'reload schema';` ở dự án đích trước khi chuyển web.
  Thiếu bước này, API trả 404 cho mọi bảng.

Muốn quay lại Tokyo: trả `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` và `regions` trong `vercel.json` như cũ rồi
deploy lại. Dữ liệu ghi ở Singapore sau khi chuyển sẽ không có ở Tokyo.
