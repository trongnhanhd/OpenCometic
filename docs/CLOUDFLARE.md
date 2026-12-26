# Chạy trang trên Cloudflare

Trang chạy trên **Cloudflare Workers**, không phải Cloudflare Pages: Pages chỉ còn nhận trang tĩnh, còn OpenCosmetic có
đăng nhập, lưu công thức và thanh toán nên cần máy chủ. Cơ sở dữ liệu, đăng nhập và ảnh vẫn ở Supabase, không phải chuyển.

- `open-next.config.ts`: đổi bản dựng Next.js sang dạng chạy được trên Workers, bộ đệm trang để ở R2
- `wrangler.jsonc`: tên Worker, bộ đệm, các phần gắn kèm
- `npm run cf:build`, `npm run cf:preview` (chạy thử trên máy), `npm run cf:deploy`

## Cần gói Workers Paid

Gói miễn phí chỉ cho mỗi lượt xem 10 mili giây xử lý. Trên Vercel, trang dùng trung bình khoảng 40 mili giây mỗi lượt
(4 giờ 57 phút cho 453.000 lượt trong 30 ngày, tháng 12/2026), nên gói miễn phí sẽ báo lỗi ở nhiều trang.
Gói **Workers Paid** từ 5 USD mỗi tháng, gồm 10 triệu lượt và 30 triệu mili giây xử lý
([bảng giá](https://developers.cloudflare.com/workers/platform/pricing/)). Mức dùng ở trên là khoảng 18 triệu mili giây.

## Cài đặt (làm một lần)

### 1. Đưa tên miền về Cloudflare

1. Cloudflare → **Domains → Add a domain**: `opencometic.com`, gói **Free**.
2. Ở bước xem lại DNS, kiểm tra đủ các bản ghi gửi thư dưới đây. Phần quét tự động của Cloudflare bỏ sót bốn bản ghi đầu nên phải thêm tay, để **DNS only** (đám mây xám).
   Giá trị đầy đủ xem ở <https://resend.com/domains>.

   | Loại | Tên | Giá trị |
   |---|---|---|
   | TXT | `resend._domainkey.mail` | khoá DKIM, bắt đầu bằng `p=` |
   | MX (10) | `send.mail` | `feedback-smtp.ap-northeast-1.amazonses.com` |
   | TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` |
   | CNAME | `rsend.mail` | `send.forge.rmta.net` |
   | MX (10) | `mail` | `receive-apne1.forge.rmta.net` |
   | TXT | `_dmarc.mail` | `v=DMARC1; p=none;` |

3. Xoá bản ghi `A` của `opencometic.com` và bản ghi `www` đang trỏ về Vercel. Cloudflare tự tạo bản ghi mới ở bước 4.
4. Ở nơi mua tên miền (Nhân Hòa), đổi máy chủ tên miền (nameserver) sang hai địa chỉ Cloudflare đưa. Chờ Cloudflare báo **Active**.

### 2. Bật gói và bộ đệm

1. **Compute → Workers plans**: chọn **Workers Paid**.
2. **Storage & databases → R2**: bật R2, tạo kho tên `opencosmetic-cache`, vị trí **Asia-Pacific**.

### 3. Nối với GitHub

**Compute → Workers & Pages → Create → Import a repository**, chọn `OpenCometic`:

| Ô | Giá trị |
|---|---|
| Tên Worker | `opencosmetic` (phải đúng tên trong `wrangler.jsonc`) |
| Nhánh | `main` |
| Build command | `npm run cf:build` |
| Deploy command | `npm run cf:deploy` |
| Build cho nhánh khác | tắt |

**Biến lúc dựng** (Settings → Build → Build variables and secrets), chép nguyên từ Vercel:
`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_AUTH_PROVIDERS`,
`NEXT_PUBLIC_PAYMENT_BANK_ID`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME`,
`NEXT_PUBLIC_PAYMENT_MEMO_PREFIX`, `NEXT_PUBLIC_SEPAY_ENABLED`. Biến nào Vercel không có thì bỏ qua.

**Khoá lúc chạy** (Settings → Variables and Secrets, loại **Secret**): `RESEND_API_KEY`. Không để khoá này ở biến lúc dựng.

### 4. Thử rồi gắn tên miền

1. Mở địa chỉ `opencosmetic.<tài khoản>.workers.dev`, xem trang chủ, một công thức, một nguyên liệu, blog.
2. Settings → **Domains & Routes → Add → Custom domain**: `opencometic.com`, rồi `www.opencometic.com` (tự chuyển về tên miền chính).
3. Khi tên miền chính chạy ổn: Settings → Domains & Routes → tắt **workers.dev** để không có hai bản trang trên mạng.
4. Thử đăng nhập, lưu một bản nháp, và gửi lại một thông báo giao dịch ở SePay.

Địa chỉ đăng nhập ở Supabase, Google, Facebook và địa chỉ webhook SePay giữ nguyên vì tên miền không đổi.

### 5. Dọn Vercel

Giữ dự án Vercel ít nhất một tuần để có đường quay lại, rồi ngắt GitHub hoặc xoá dự án.
`vercel.json` không ảnh hưởng tới Cloudflare.

## Quay lại Vercel

Gỡ hai tên miền khỏi Worker, tạo lại bản ghi `A` `@` và `CNAME` `www` theo Vercel → Settings → Domains.
Vercel phải đang chạy (không bị tạm dừng vì hết hạn mức).

## Giới hạn cần biết

- Bộ đếm chặn truy cập dồn dập (`lib/bot-guard.ts`) nằm trong bộ nhớ của từng máy, nên chỉ là lớp chặn thô.
  Nên thêm một luật ở **Security → Security rules → Rate limiting rules**.
- OpenNext còn ghi nhận phần `proxy.ts` là tính năng thử nghiệm. Sau mỗi lần nâng Next.js hoặc OpenNext, chạy `npm run cf:preview`
  và thử đăng nhập, vào trang quản trị trước khi hợp nhất.
