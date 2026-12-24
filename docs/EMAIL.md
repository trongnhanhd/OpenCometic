# Thư nhắc hạn

Mỗi ngày khoảng 8:15 giờ Việt Nam, tác vụ `.github/workflows/reminders.yml` gửi thư cho:

- **Cửa hàng**: hoa hồng tới hạn trả (mỗi tuần một lần), khiếu nại chờ trả lời quá một ngày, gói Business còn dưới 7 ngày.
- **Người tiếp thị**: khoản cửa hàng báo đã chuyển mà chưa trả lời (sau 2 ngày, sau 10 ngày, và khi đã tự xác nhận).

Mỗi người nhận nhiều nhất một thư mỗi ngày, mỗi việc chỉ gửi một lần. Người nhận tắt ở trang Tài khoản hoặc bằng liên kết cuối thư.
Chưa cài khoá thì tác vụ bỏ qua và không gửi gì.

## Cài đặt

1. **Tạo tài khoản** ở https://resend.com. Gói miễn phí cho 100 thư mỗi ngày, 3.000 thư mỗi tháng (kiểm tra 12/2026).
2. **Domains → Add Domain**: nhập `opencometic.com`. Thêm các bản ghi DNS mà Resend đưa ra ở nơi quản lý tên miền, rồi bấm Verify.
3. **API Keys → Create API Key**: quyền *Sending access*, chọn đúng tên miền trên. Khoá chỉ hiện một lần. Không gửi khoá cho ai, không đưa vào repo.
4. **GitHub → Settings → Secrets and variables → Actions → New repository secret**:
   - `RESEND_API_KEY`: khoá ở bước 3
   - `EMAIL_FROM`: ví dụ `OpenCosmetic <nhac@opencometic.com>`
   - `EMAIL_TEST_TO`: email của bạn, để nhận thư mẫu
5. **Thử**: GitHub → Actions → *Thư nhắc hạn* → Run workflow. Chọn `dem` để đếm số thư đang chờ, `thu` để nhận một thư mẫu.

Từ hôm sau thư tự gửi. Muốn dừng, xoá `RESEND_API_KEY` hoặc bấm Disable workflow.

GitHub tắt tác vụ hẹn giờ của repo công khai khi 60 ngày không có thay đổi nào; khi đó vào Actions bấm Enable workflow.

Repo công khai nên nhật ký tác vụ ai cũng đọc được: chương trình chỉ in số lượng và mã lỗi, không in địa chỉ email hay nội dung thư.
