# Trang nhận công thức miễn phí

`/dat-cong-thuc-mien-phi` là nơi bài đăng và quảng cáo dẫn tới. Khách chọn nhu cầu, trả lời vài câu, điền tên và email, rồi gõ mã trong thư (hoặc bấm liên kết trong thư). Xác nhận email xong thì công thức mở ra ở `?xong=1`, được giữ trong tài khoản, và nút Pro 12 tháng mở mã thanh toán tại chỗ. Chưa xác nhận thì máy chủ không gửi công thức xuống trình duyệt, nên thư mã không tới là khách dừng lại ở đó: theo dõi hạn mức gửi thư ở mục dưới.

- Câu hỏi, lời mời, công thức đưa ra cho từng câu trả lời: `lib/campaign.ts`. Kiểm thử: `node scripts/check-campaign.mts`.
- Nơi lưu và số liệu: migration `20270220000000_campaign_leads.sql`.
- Khách đăng ký, tiền thu theo kênh, cài đặt: `/admin/chien-dich`.
- Sau khi nhận công thức: bàn làm việc ở `/workspace`, migration `20270221000000_workspace.sql`, mục “Bàn làm việc” bên dưới.

## Đường đi của khách và của số liệu

```mermaid
flowchart TD
  A["Quảng cáo, bài đăng<br>ttclid, utm, nhom"] --> B["/dat-cong-thuc-mien-phi<br>4 thẻ, 3 câu hỏi"]
  B --> C["Họ tên, Zalo, email"]
  C -->|"gửi biểu mẫu"| D[("campaign_leads<br>chưa xác nhận")]
  D --> E["Gõ mã trong thư<br>có tài khoản, đăng nhập luôn"]
  E -->|"khách"| G["Mở công thức,<br>giữ trong tài khoản"]
  E -->|"chuyên gia, xưởng"| H["/workspace: hồ sơ điền sẵn"]
  G -->|"một nút bấm ở /workspace"| I[("formula_orders<br>pending_match")]
  H -->|"quản trị xác nhận"| J[("maker_profiles<br>approved")]
  I --> K[("order_proposals")]
  J --> K
  K -->|"khách Pro chọn"| L["Hai bên thấy cách liên hệ,<br>bàn giao công thức"]
  C -.->|"SubmitForm"| T{"Khách đã bấm<br>Cho phép?"}
  E -.->|"CompleteRegistration<br>kèm giá trị theo nhóm"| T
  T -.->|"trình duyệt: Pixel"| U["TikTok gộp theo<br>tên sự kiện + event_id"]
  T -.->|"máy chủ: Events API v1.3"| U
```

Tầng sự kiện:

| Lúc nào | Sự kiện | Giá trị | `event_id` |
|---|---|---|---|
| Bấm Cho phép | lượt xem trang (`ttq.page`) | không | không có, chỉ gửi từ trình duyệt |
| Gửi biểu mẫu | `SubmitForm` | không | `<mã đăng ký>-form` |
| Xác nhận email | `CompleteRegistration` | Spa 100.000 đ, học pha 70.000 đ, hay mua mỹ phẩm 30.000 đ (`LEAD_VALUE` ở `lib/campaign.ts`) | `<mã đăng ký>-join` |

## Trước khi đưa lên

1. Dán hai mẫu thư trong `supabase/email-templates/` vào Supabase, **Authentication → Emails → Templates**. Làm bước này trước, vì trang hỏi mã số trong thư.
2. **Authentication → Rate Limits**: tăng số thư mỗi giờ (mặc định 30 sau khi gắn SMTP riêng), OTP và Verify (mặc định 30 lượt mỗi 5 phút, tính chung cho mọi khách).
3. Áp migration `20270220000000_campaign_leads.sql`, rồi `20270221000000_workspace.sql`. Áp trước khi đưa mã nguồn mới lên.
4. Gói Resend miễn phí gửi 100 thư mỗi ngày, tính chung mọi thư. Quảng cáo mang về hơn chừng đó khách thì phải nâng gói trước.

## Liên kết cho từng kênh

Tạo ở `/admin/chien-dich`. Liên kết có ghi kênh và tên bài; thêm `nhom` để trang mở đúng câu hỏi, thêm câu trả lời có sẵn (`da`, `sp`, `muc`…) để không hỏi lại câu đó:

| Tham số | Giá trị |
|---|---|
| `nhom` | `da` (hay mua mỹ phẩm), `hoc` (học pha chế), `spa` (Spa, thương hiệu riêng), `chuyen-gia` (chuyên gia, xưởng) |
| `da` | `oily`, `dry`, `combination`, `normal`, `sensitive`, `chua-ro`; chỉ đi với `nhom=da` |
| `sp` | `kem`, `serum`, `lam-sach`, `son`, `toc`, `tay`, `co-the`, tuỳ nhóm |
| `utm_source`, `utm_campaign` | kênh và mã bài đăng |

Liên kết không ghi kênh thì trang tự đoán theo trang giới thiệu, tên ứng dụng đang mở trang, rồi mã lượt bấm (`ttclid`, `fbclid`, `gclid`).

## Lối vào từ trong trang

Khách chưa đăng nhập thấy lời mời ở đầu trang chủ (`components/campaign/SkinStart.tsx`), ở thanh cuối màn hình khi chưa theo công thức nào (`components/journey/JourneyBar.tsx`), và một thẻ ở trang nguyên liệu, công thức, bài viết, bài học, nhãn mẫu (`components/campaign/Invite.tsx`). Trang nào đưa được khách sang: bảng “Từ trang nào trong web” ở `/admin/chien-dich`.

Đăng nhập rồi thì mã giảm giá đang quảng bá tự trừ vào giá gói (`bestQuotes` ở `lib/promotions.ts`), khách không phải gõ mã. Tắt bằng cách bỏ quảng bá mã đó ở `/admin/promotions`.

## Bàn làm việc

`/workspace` là một trang, đổi theo người mở:

- **Khách** (ba nhóm đầu): việc nên làm tiếp theo nhóm, gửi yêu cầu công thức riêng, đọc đề xuất, chọn chuyên gia, nhận công thức bàn giao rồi mở ở phòng pha chế.
- **Chuyên gia, xưởng** (`?vai=chuyen-gia`): hồ sơ, danh sách yêu cầu đang chờ lọc theo nhóm khách, đề xuất đã gửi, bàn giao công thức.
- **Ban quản trị**: hồ sơ chờ xác nhận và yêu cầu đang chờ nằm ở `/admin/chien-dich`.

Luật nằm trong các hàm ở migration, trang không tự quyết:

- Chỉ hồ sơ đã được xác nhận mới thấy yêu cầu. Chuyên gia không thấy tên, email, số Zalo của khách cho tới khi được chọn, và ngược lại.
- Mỗi khách có một yêu cầu đang mở. Gửi và đọc đề xuất miễn phí, chọn chuyên gia cần gói Pro (`answer_proposal`).
- Trang không thu tiền hộ: giá trong đề xuất do hai bên tự thoả thuận.
- Công thức bàn giao được chép lại lúc giao. Chuyên gia sửa bản gốc sau đó thì bản của khách không đổi.
- Chưa có chuyên gia nào được xác nhận thì yêu cầu vẫn được nhận, ban quản trị có thông báo. OpenCosmetic có thể tự trả lời bằng cách lập một hồ sơ chuyên gia cho mình.

Kiểm thử: `supabase/tests/99_…_workspace.test.sql`.

## Đo quảng cáo TikTok

Biến môi trường trên máy chủ:

| Biến | Dùng để | Bắt buộc |
|---|---|---|
| `TIKTOK_EVENTS_ACCESS_TOKEN` | khoá Events API, lấy trong Pixel → Settings → Events API | có, nếu muốn gửi từ máy chủ |
| `TIKTOK_TEST_EVENT_CODE` | mã ở thẻ Test events, đẩy sự kiện vào khung thử | chỉ lúc thử, xong thì xoá |

Mã Pixel không nằm trong biến môi trường mà điền ở `/admin/chien-dich`. Không dán khoá vào mã nguồn hay cuộc trò chuyện.

1. TikTok Ads Manager → Events Manager → tạo Pixel, tắt **Automatic Advanced Matching** (trang đã tự băm và chỉ gửi khi khách cho phép). Điền mã Pixel ở `/admin/chien-dich`.
2. Đặt `TIKTOK_EVENTS_ACCESS_TOKEN` rồi khởi động lại trang.

### Thử việc gộp hai nguồn

1. Lấy mã ở thẻ **Test events**, đặt `TIKTOK_TEST_EVENT_CODE`, khởi động lại trang.
2. Mở trang từ thẻ đó (nút mở trong trình duyệt, hoặc mã QR nếu thử trên điện thoại) với địa chỉ `/dat-cong-thuc-mien-phi?utm_source=tiktok&ttclid=thu-1`, bấm **Cho phép**, chọn nhóm, điền biểu mẫu bằng một email chưa có tài khoản, gõ mã.
3. Trong Test events phải thấy `SubmitForm` và `CompleteRegistration`, mỗi loại một dòng từ trình duyệt và một dòng từ máy chủ, cùng `event_id`. `CompleteRegistration` có `value` đúng nhóm và `currency` là `VND`.
4. Xoá `TIKTOK_TEST_EVENT_CODE`, khởi động lại. Khi đã có khách thật, phần chi tiết sự kiện ở thẻ **Overview** của Pixel cho biết tình trạng gộp. Đối chiếu với số khách theo kênh TikTok ở `/admin/chien-dich`: TikTok báo gần gấp đôi là việc gộp đang hỏng.

TikTok giữ sự kiện đến trước và gộp sự kiện đến sau khi trùng cả tên lẫn `event_id`, trong vòng 48 giờ ([tài liệu của TikTok](https://ads.tiktok.com/help/article/event-deduplication?lang=en)). Không gộp được thì xem ba chỗ: tên sự kiện khác nhau, `event_id` khác nhau, hoặc hai nguồn cách nhau quá 48 giờ.

### Dữ liệu gửi đi

Chỉ gửi sau khi khách bấm Cho phép: mã lượt bấm (`ttclid`, `_ttp`), địa chỉ IP, loại trình duyệt, nhóm đã chọn, email và số điện thoại đã băm SHA-256. Email bỏ khoảng trắng và viết thường trước khi băm, số điện thoại đổi về dạng `+84…`. Trình duyệt băm bằng Web Crypto (`adsIdentify` ở `lib/ads-client.ts`), máy chủ băm bằng `node:crypto` (`hashWho` ở `lib/tiktok-events.ts`), hai bên ra cùng một chuỗi. Họ tên và câu trả lời không được gửi.

Khách không bấm Cho phép thì không có gì được gửi, nên số trong TikTok luôn thấp hơn số ở `/admin/chien-dich`.
