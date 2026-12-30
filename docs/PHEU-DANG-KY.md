# Trang nhận công thức miễn phí

`/dat-cong-thuc-mien-phi` là nơi bài đăng và quảng cáo dẫn tới. Khách chọn nhu cầu, trả lời vài câu, điền tên và email, rồi gõ mã trong thư (hoặc bấm liên kết trong thư). Xác nhận email xong thì công thức mở ra ở `?xong=1`, được giữ trong tài khoản, và nút Pro 12 tháng mở mã thanh toán tại chỗ. Chưa xác nhận thì máy chủ không gửi công thức xuống trình duyệt, nên thư mã không tới là khách dừng lại ở đó: theo dõi hạn mức gửi thư ở mục dưới.

- Câu hỏi, lời mời, công thức đưa ra cho từng câu trả lời: `lib/campaign.ts`. Kiểm thử: `node scripts/check-campaign.mts`.
- Nơi lưu và số liệu: migration `20270220000000_campaign_leads.sql`.
- Khách đăng ký, tiền thu theo kênh, cài đặt: `/admin/chien-dich`.

## Trước khi đưa lên

1. Dán hai mẫu thư trong `supabase/email-templates/` vào Supabase, **Authentication → Emails → Templates**. Làm bước này trước, vì trang hỏi mã số trong thư.
2. **Authentication → Rate Limits**: tăng số thư mỗi giờ (mặc định 30 sau khi gắn SMTP riêng), OTP và Verify (mặc định 30 lượt mỗi 5 phút, tính chung cho mọi khách).
3. Áp migration `20270220000000_campaign_leads.sql`.
4. Gói Resend miễn phí gửi 100 thư mỗi ngày, tính chung mọi thư. Quảng cáo mang về hơn chừng đó khách thì phải nâng gói trước.

## Liên kết cho từng kênh

Tạo ở `/admin/chien-dich`. Liên kết có ghi kênh và tên bài; thêm `nhom` để trang mở đúng câu hỏi, thêm câu trả lời có sẵn (`da`, `sp`, `muc`…) để không hỏi lại câu đó:

| Tham số | Giá trị |
|---|---|
| `nhom` | `da` (hay mua mỹ phẩm), `hoc` (học pha chế), `spa` (Spa, thương hiệu riêng) |
| `da` | `oily`, `dry`, `combination`, `normal`, `sensitive`, `chua-ro`; chỉ đi với `nhom=da` |
| `sp` | `kem`, `serum`, `lam-sach`, `son`, `toc`, `tay`, `co-the`, tuỳ nhóm |
| `utm_source`, `utm_campaign` | kênh và mã bài đăng |

Liên kết không ghi kênh thì trang tự đoán theo trang giới thiệu, tên ứng dụng đang mở trang, rồi mã lượt bấm (`ttclid`, `fbclid`, `gclid`).

## Lối vào từ trong trang

Khách chưa đăng nhập thấy lời mời ở đầu trang chủ (`components/campaign/SkinStart.tsx`), ở thanh cuối màn hình khi chưa theo công thức nào (`components/journey/JourneyBar.tsx`), và một thẻ ở trang nguyên liệu, công thức, bài viết, bài học, nhãn mẫu (`components/campaign/Invite.tsx`). Trang nào đưa được khách sang: bảng “Từ trang nào trong web” ở `/admin/chien-dich`.

Đăng nhập rồi thì mã giảm giá đang quảng bá tự trừ vào giá gói (`bestQuotes` ở `lib/promotions.ts`), khách không phải gõ mã. Tắt bằng cách bỏ quảng bá mã đó ở `/admin/promotions`.

## Đo quảng cáo TikTok

1. TikTok Ads Manager → Events Manager → tạo Pixel, tắt **Automatic Advanced Matching**. Điền mã Pixel ở `/admin/chien-dich`.
2. Trong Pixel → Settings → Events API, tạo Access Token. Đặt vào biến `TIKTOK_EVENTS_ACCESS_TOKEN` trên máy chủ. Không dán khoá vào mã nguồn hay cuộc trò chuyện.
3. Lấy mã ở thẻ Test events, đặt tạm `TIKTOK_TEST_EVENT_CODE`, mở trang từ một liên kết có `?utm_source=tiktok`, bấm Cho phép rồi điền thử. Phải thấy `SubmitForm` và `CompleteRegistration` mỗi loại một lần từ trình duyệt, một lần từ máy chủ, và được gộp làm một. Xong thì xoá biến này.

Khách không bấm Cho phép thì không có gì được gửi, nên số trong TikTok luôn thấp hơn số ở `/admin/chien-dich`.
