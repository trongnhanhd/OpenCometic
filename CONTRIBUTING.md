# Đóng góp cho OpenCosmetic

Cảm ơn bạn quan tâm! Có ba cách đóng góp, không cần biết lập trình cho hai cách đầu.

## 1. Đóng góp nội dung trên trang web

- **Công thức**: đăng nhập, bấm “Đăng công thức”. Công thức qua kiểm tra tự động (giới hạn pháp lý, chất bảo quản, chất cấm) rồi chờ điều hành viên duyệt.
- **Cảnh báo an toàn**: cuối mỗi trang công thức có mục “Đề xuất cảnh báo an toàn”. Kèm nguồn nếu có.
- **Nguyên liệu mới**: đề xuất tại `/ingredients/propose`, kèm tên INCI và nguồn tham khảo.
- **Đánh giá, “đã làm thử”, bình luận, bài cộng đồng**: giúp người khác biết công thức nào ổn định và hợp loại da nào.

## 2. Báo lỗi và góp ý

Mở [issue](../../issues/new/choose) theo mẫu: báo lỗi, đề xuất tính năng, hoặc sửa dữ liệu (sai giới hạn pháp lý, sai INCI, sai cảnh báo).
Với dữ liệu an toàn và pháp lý, **luôn kèm nguồn** (văn bản pháp luật, CosIng, tài liệu nhà sản xuất, bài báo khoa học).

## 3. Đóng góp mã nguồn

Ngăn xếp: Next.js (App Router), Supabase (Postgres + RLS), Vercel. Xem [README](README.md) để cài đặt và [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) để hiểu kiến trúc. Việc cần làm ở [docs/ROADMAP.md](docs/ROADMAP.md); issue gắn nhãn `good first issue` hợp cho người mới.

Quy trình:

1. Fork repo, tạo nhánh từ `main`.
2. Thay đổi cơ sở dữ liệu: thêm migration mới trong `supabase/migrations/` (không sửa migration cũ) kèm kiểm thử trong `supabase/tests/`.
3. Chạy kiểm tra trước khi mở PR:
   ```bash
   npx tsc --noEmit
   npx eslint .
   npm run build
   DATABASE_URL=postgres://…/oc_test scripts/test-db.sh   # CSDL PostgreSQL trống, không phải dự án Supabase thật
   ```
4. Mở pull request theo mẫu, mô tả thay đổi và cách kiểm thử. CI chạy kiểm tra kiểu, build, kiểm thử SQL và `build_seed.py`.

Nguyên tắc:

- **An toàn trước tiên**: quy tắc chặn xuất bản, phân quyền, kiểm duyệt nằm ở tầng cơ sở dữ liệu (RLS, trigger, hàm security definer), không chỉ ở giao diện.
- Không bao giờ dùng service role key ở phía trình duyệt; không commit `.env` hay khoá bí mật.
- Giao diện và nội dung bằng tiếng Việt; tên cột, hàm, biến bằng tiếng Anh.
- Dữ liệu đóng góp được chia sẻ theo giấy phép CC BY-SA 4.0.

Mọi người tham gia cần tuân thủ [Quy tắc ứng xử](CODE_OF_CONDUCT.md).
