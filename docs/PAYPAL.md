# Thanh toán quốc tế qua PayPal

Khách ở nước ngoài mua gói Pro, Business bằng ví PayPal hoặc thẻ quốc tế, tính bằng USD. Chuyển khoản VietQR (docs/SEPAY.md) chạy như cũ.
Chưa đặt đủ năm biến môi trường, hoặc gói chưa có giá USD, thì trang không hiện PayPal.

| Phần | Nằm ở |
|---|---|
| Bảng `payment_transactions`, hàm `fn_complete_paypal_payment` | `supabase/migrations/20270301000000_paypal_payments.sql` |
| Tạo lệnh, thu tiền, webhook | `app/api/payments/paypal/{create-order,capture-order,webhook}/route.ts` |
| Gọi PayPal, xác minh chữ ký | `lib/paypal.ts`, `lib/paypal-settle.ts` |
| Nút và trang trả tiền | `components/pay/PayPalCheckoutButton.tsx`, `app/nang-cap/paypal/page.tsx` |

## Cài đặt trên Sandbox

1. **Áp migration** `20270301000000_paypal_payments.sql` (Actions → "Áp migration lên cơ sở dữ liệu thật").
2. **Ứng dụng PayPal**: vào https://developer.paypal.com/dashboard, chọn *Sandbox*, mục *Apps & Credentials*, tạo app loại *Merchant*. Lấy Client ID và Secret.
3. **Webhook**: trong app vừa tạo, bấm *Add Webhook*, điền `https://sfpvladjsubecaplrggh.supabase.co/functions/v1/paypal-webhook` (trạm chuyển tiếp, xem cuối trang) và chọn:
   `Checkout order approved`, `Payment capture completed`, `Payment capture denied`, `Payment capture declined`, `Payment capture refunded`, `Payment capture reversed`. Lấy Webhook ID.
4. **Khoá cơ sở dữ liệu**: tạo chuỗi ngẫu nhiên (`openssl rand -hex 32`), chạy trong SQL Editor của Supabase: `select public.set_paypal_db_key('<khoá>');`
5. **Biến môi trường** ở nơi chạy trang, rồi triển khai lại: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_API_BASE=https://api-m.sandbox.paypal.com`, `PAYPAL_DB_KEY` (khoá ở bước 4).
6. **Giá USD**: điền cho từng gói ở `/admin/premium#gia`.
7. **Thử**: mua một gói bằng tài khoản *Personal* ở nước khác (ví dụ United States) trong mục *Sandbox accounts*. Người mua Việt Nam trả cho người bán Việt Nam thì PayPal từ chối với lời báo "To comply with international regulations". Kết quả hiện ở `/admin/premium#paypal`.

Sandbox bật trên trang thật thì ai cũng dùng được tiền giả để mở gói. Hãy thử trên bản xem trước có cơ sở dữ liệu riêng,
hoặc chỉ điền giá USD trong lúc thử rồi xoá đi.

## Chuyển sang chạy thật

Làm lại bước 2, 3 ở chế độ *Live* với tài khoản PayPal Business đã xác minh. Thay ba mã PayPal, đặt `PAYPAL_API_BASE=https://api-m.paypal.com`, triển khai lại.

## Vì sao làm như vậy

- **Giá**: trình duyệt chỉ gửi mã gói. `paypal_begin()` tính số USD từ `premium_plans.price_usd`, và giảm cùng tỉ lệ nếu đơn có mã giảm giá.
  Khi tiền về, số tiền PayPal báo được so lại với số đã ghi; lệch thì không kích hoạt mà báo quản trị viên.
- **Chống trùng**: bấm nhiều lần thì dùng lại đơn và lệnh đang mở; `PayPal-Request-Id` chặn tạo trùng phía PayPal;
  `fn_complete_paypal_payment` khoá dòng giao dịch, đã `COMPLETED` thì bỏ qua.
- **Khoá cơ sở dữ liệu**: máy chủ web không giữ service role. Nếu để ai cũng gọi được `fn_complete_paypal_payment` thì ai cũng tự mở gói cho mình,
  nên hàm này bị khoá, máy chủ đi qua `paypal_complete()` có kiểm khoá.
- **Khách tắt trình duyệt**: duyệt xong mà chưa kịp thu tiền thì webhook `CHECKOUT.ORDER.APPROVED` thu hộ. Đã thu mà chưa kích hoạt thì `PAYMENT.CAPTURE.COMPLETED` kích hoạt.
- **Hoàn tiền**: hoàn ở trang PayPal. Webhook ghi `REFUNDED` và báo quản trị viên; hạn gói không tự rút.
- **Script PayPal** chỉ được tải ở `/nang-cap/paypal` (CSP trong `next.config.ts`), nên liên kết tới trang này dùng thẻ `<a>`.

## Gỡ lỗi

Nhật ký máy chủ có dòng bắt đầu bằng `paypal`. Lỗi từ PayPal ghi kèm mã lỗi và `debug_id` để gửi cho PayPal hỗ trợ.

| Thấy | Nghĩa là |
|---|---|
| `forbidden` | `PAYPAL_DB_KEY` khác khoá đã đặt bằng `set_paypal_db_key` |
| `PayPal lấy token: HTTP 401` | Sai Client ID, Secret, hoặc mã Live đi với địa chỉ Sandbox |
| `chữ ký không hợp lệ` | Sai `PAYPAL_WEBHOOK_ID`. Sự kiện từ *Webhook simulator* cũng bị từ chối vì không thuộc webhook nào |
| `INSTRUMENT_DECLINED` | Thẻ bị từ chối, khách chọn nguồn tiền khác được |

## Trạm chuyển tiếp webhook

PayPal không gọi thẳng vào máy chủ Nhân Hòa được: ngày 02/01/2027 PayPal gửi hai tin, tin nào cũng lỗi mà máy chủ không nhận được yêu cầu nào, chưa rõ vì tường lửa hay vì chứng chỉ.
Nên PayPal gọi vào Edge Function `paypal-webhook` ở Supabase (mã ở `supabase/functions/paypal-webhook`), hàm này gửi nguyên văn sang `/api/payments/paypal/webhook`.
Hàm không giữ khoá nào. Trang vẫn tự xác minh chữ ký, nên ai gọi thẳng vào hàm cũng không làm được gì.

Sửa hàm thì triển khai lại với `verify_jwt = false`, vì PayPal không gửi kèm JWT: `supabase functions deploy paypal-webhook --no-verify-jwt`.
Xem nhật ký ở Supabase → Edge Functions → paypal-webhook: mỗi tin ghi một dòng kèm mã trang trả về. Đổi tên miền thì sửa `TARGET` trong hàm.
