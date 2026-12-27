# Thư nhắc hạn

Mỗi ngày khoảng 8:15 giờ Việt Nam, tác vụ `.github/workflows/reminders.yml` gửi thư cho:

- **Cửa hàng**: hoa hồng tới hạn trả (mỗi tuần một lần), khiếu nại chờ trả lời quá một ngày, gói Business còn dưới 7 ngày.
- **Người tiếp thị**: khoản cửa hàng báo đã chuyển mà chưa trả lời (sau 2 ngày, sau 10 ngày, và khi đã tự xác nhận).
- **Người tự bật nhắc hạn ở trang Kho mỹ phẩm**: tên các lọ quá hạn hoặc còn dưới 30 ngày, mỗi tuần một lần.

Mỗi người nhận nhiều nhất một thư mỗi ngày, mỗi việc chỉ gửi một lần. Người nhận tắt ở trang Tài khoản hoặc bằng liên kết cuối thư.
Chưa cài khoá thì tác vụ bỏ qua và không gửi gì.

## Cài đặt

1. Tên miền gửi `mail.opencometic.com` dùng chung với email đơn hàng (`lib/email.ts`). Kiểm tra ở https://resend.com/domains là đã *Verified*.
2. Hạn mức gói miễn phí của Resend là 100 thư mỗi ngày, 3.000 thư mỗi tháng (kiểm tra 12/2026), tính chung với liên kết đăng nhập và email đơn hàng. Vì vậy thư nhắc gửi nhiều nhất 50 thư mỗi ngày, phần còn lại sang hôm sau.
3. **API Keys → Create API Key**: quyền *Sending access*, chọn tên miền trên. Khoá chỉ hiện một lần. Không gửi khoá cho ai, không đưa vào repo.
4. **GitHub → Settings → Secrets and variables → Actions → New repository secret**:
   - `RESEND_API_KEY`: khoá ở bước 3
   - `EMAIL_FROM` (không bắt buộc): mặc định `Open Cosmetic <nhac@mail.opencometic.com>`
   - `EMAIL_TEST_TO` (không bắt buộc): email của bạn, để nhận thư mẫu. Bỏ trống thì thư mẫu tới hộp giả lập của Resend.
5. **Thử**: GitHub → Actions → *Thư nhắc hạn* → Run workflow. Chọn `dem` để đếm số thư đang chờ, `thu` để nhận một thư mẫu.

Từ hôm sau thư tự gửi. Muốn dừng, xoá `RESEND_API_KEY` hoặc bấm Disable workflow.

GitHub tắt tác vụ hẹn giờ của repo công khai khi 60 ngày không có thay đổi nào; khi đó vào Actions bấm Enable workflow.

Repo công khai nên nhật ký tác vụ ai cũng đọc được: chương trình chỉ in số lượng và mã lỗi, không in địa chỉ email hay nội dung thư.

# Bản tin

Thành viên tự đăng ký ở trang Tài khoản (mục *Bản tin*) hoặc ở cuối bài viết (ô đồng ý để trống sẵn), mặc định không ai nhận. Danh sách nằm ở bảng `newsletter_subscriptions`, kèm bằng chứng đồng ý: thời điểm (`created_at`), nơi (`place`) và câu đã hiện ra (`wording`). Web chưa tự gửi bản tin.

Khi gửi một bản tin bằng Resend Broadcasts:

1. Lấy danh sách mới nhất trong SQL Editor, ngay trước khi gửi:
   ```sql
   select u.email from public.newsletter_subscriptions s join auth.users u on u.id = s.user_id;
   ```
2. Làm cho nhóm người nhận (segment) trong Resend khớp đúng danh sách này: thêm người mới, gỡ người đã huỷ ở web hoặc đã xoá tài khoản.
   Không bật lại người đã huỷ bằng liên kết trong thư, và xoá dòng của họ khỏi bảng trên để trang Tài khoản hiện đúng.
3. Thư phải có liên kết huỷ `{{{RESEND_UNSUBSCRIBE_URL}}}`. Gửi thử cho mình trước.

Không thêm người chưa tự đăng ký, kể cả khách đã mua hàng.
