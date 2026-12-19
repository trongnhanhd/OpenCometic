# Thanh toán tự động qua SePay

SePay theo dõi tài khoản ngân hàng nhận tiền và gọi webhook của trang mỗi khi có tiền vào.
Webhook đối chiếu mã đơn trong nội dung chuyển khoản và tự xác nhận:

- **Đơn gói Pro** (mã `PR` + 8 ký tự): đủ tiền thì kích hoạt hoặc cộng thêm thời hạn gói Pro.
- **Yêu cầu công thức độc quyền** (mã `OC` + 8 ký tự) đã báo giá: đủ tiền thì chuyển sang "đã thanh toán".
- Chuyển nhiều lần cho cùng mã thì cộng dồn. Giao dịch không có mã, thiếu tiền, hoặc đơn đã huỷ được ghi lại ở
  `/admin/premium#giao-dich` và báo cho admin.
- Bộ kit không đi qua SePay: người mua chuyển thẳng cho người bán.

Không bật SePay thì mọi thứ chạy như cũ: ban quản trị bấm "Đã nhận tiền" bằng tay.

## Cài đặt

1. **Tài khoản SePay**: đăng ký ở https://my.sepay.vn, liên kết tài khoản ngân hàng nhận tiền
   (đúng tài khoản trong `NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`). Một số ngân hàng (ví dụ BIDV, OCB, KienLongBank) bắt buộc dùng
   tài khoản ảo VA: khi đó điền số VA vào `NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`.
2. **Cấu trúc mã thanh toán** (Công ty → Cấu hình chung): thêm tiền tố `PR` và `OC`, phần sau là 8 ký tự chữ và số.
   Không bắt buộc (webhook tự tìm mã trong nội dung) nhưng giúp SePay tách trường `code` chính xác hơn.
3. **Tạo khoá API ngẫu nhiên** dài ít nhất 32 ký tự, ví dụ `openssl rand -hex 32`. Không đưa khoá vào repo.
4. **Lưu khoá trong Supabase**: SQL Editor, chạy
   `select public.set_sepay_api_key('<khoá>');`
   (chỉ lưu bản băm SHA-256; đổi khoá thì chạy lại lệnh này).
5. **Tạo webhook ở SePay** (Tích hợp WebHooks → Thêm webhook):
   - Sự kiện: *Có tiền vào*
   - Tài khoản: tài khoản ngân hàng ở bước 1
   - Gọi đến URL: `https://opencometic.com/api/sepay/webhook`
   - Kiểu chứng thực: *API Key*, dán khoá ở bước 3
   - Content type: `application/json`, bỏ qua nếu nội dung không có mã thanh toán: *Không* (để admin thấy cả giao dịch lạ)
6. **Vercel → Environment Variables (Production)**: đặt `NEXT_PUBLIC_SEPAY_ENABLED=1`, rồi deploy lại.
   Khi bật, mã QR trên trang thanh toán được tạo bằng trình tạo QR của SePay (`vietqr.app/img`) với số tiền và nội dung có sẵn.
   `NEXT_PUBLIC_PAYMENT_BANK_ID` nên là mã BIN của ngân hàng (VietinBank: `970415`) để dùng được với cả hai trình tạo QR.
   Nếu ngân hàng bắt buộc tiền tố nội dung (VietinBank cá nhân / hộ kinh doanh: `SEVQR`), đặt thêm
   `NEXT_PUBLIC_PAYMENT_MEMO_PREFIX=SEVQR`.
7. **Thử**: tạo một đơn gói Pro, chuyển đúng số tiền và nội dung, hoặc dùng "Gửi thử webhook" của SePay với nội dung
   chứa mã đơn. Kết quả hiện ở `/admin/premium#giao-dich`; lịch sử gọi webhook xem ở SePay.

Webhook trả `{"success": true}` khi đã ghi (kể cả giao dịch trùng hoặc không khớp đơn), `401` khi sai khoá,
`500` khi lỗi tạm thời để SePay tự gửi lại.
