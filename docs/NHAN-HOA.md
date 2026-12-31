# Chạy trang trên Nhân Hòa (Vibe Hosting)

Trang là ứng dụng Next.js có máy chủ, nên cần gói **Vibe Hosting** hoặc VPS. Các gói NVMe Hosting, WordPress Hosting chỉ dành cho web PHP.
Cơ sở dữ liệu, đăng nhập và ảnh vẫn ở Supabase (Singapore), không phải chuyển.

Trang chính thức chạy ở đây từ 26/12/2026, quản lý tại <https://vibe.nhanhoa.com>.

## Cấu hình dự án

| Ô | Giá trị |
|---|---|
| Kho mã | `trongnhanhd/OpenCometic`, nhánh `main` |
| Phiên bản Node.js | 24, Nhân Hòa đọc từ `engines.node` trong `package.json` |
| Lệnh cài | `npm ci` (phải cài cả devDependencies) |
| Lệnh dựng | `npm run build` |
| Lệnh chạy | `npm run start` (nghe cổng ở biến `PORT`, mặc định 3000) |

Đo tháng 12/2026: lúc dựng cần khoảng 1,2 GB RAM khi đặt `SKIP_TYPECHECK=1`, không đặt thì cần gần 4 GB. Lúc chạy khoảng 300 MB.
Thư mục cài đặt và bản dựng khoảng 1 GB ổ đĩa.

Nhân Hòa dựng trang trên một máy riêng nên RAM của gói chỉ dùng để chạy. Đo trên gói Starter (1 vCPU, 2 GB RAM): chạy hết 280 đến 360 MB RAM,
phục vụ 6 đến 9 trang mỗi giây. Next.js chủ yếu dùng một nhân, nên khi thiếu sức hãy tối ưu trang chậm trước khi mua thêm nhân.

## Biến môi trường

Phải có trước khi dựng, vì biến `NEXT_PUBLIC_*` được gắn lúc dựng. Đổi xong phải dựng lại.

- `SKIP_TYPECHECK` = `1` (bỏ bước kiểm tra kiểu dữ liệu khi dựng; GitHub Actions đã kiểm tra trước khi hợp nhất)
- `NEXT_PUBLIC_SITE_URL` = `https://opencometic.com`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_AUTH_PROVIDERS`
- `NEXT_PUBLIC_PAYMENT_BANK_ID`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME`, `NEXT_PUBLIC_PAYMENT_MEMO_PREFIX`
- `NEXT_PUBLIC_SEPAY_ENABLED`
- `RESEND_API_KEY` (khoá riêng, không đưa vào mã nguồn). Đổi khoá thì vào `/admin/premium` bấm lại **Bật email thông báo**.
- `TIKTOK_EVENTS_ACCESS_TOKEN` (chỉ khi chạy quảng cáo TikTok, xem [PHEU-DANG-KY.md](PHEU-DANG-KY.md))

## Cập nhật trang

Mỗi lần nhánh `main` có thay đổi, GitHub gọi webhook của Nhân Hòa để dựng lại. Mất khoảng 5 phút, bản cũ vẫn phục vụ cho tới khi bản mới chạy.

1. Vibe Hosting → dự án → **Git Source** → bật **Auto Deploy**, sao chép **Webhook URL**.
2. GitHub → kho mã → **Settings → Webhooks → Add webhook**: dán vào Payload URL, Content type `application/json`, để trống Secret, chọn **Just the push event**.

Giữ kín đường dẫn webhook: ai có nó đều bấm dựng lại được. Trang không tự cập nhật thì xem **Recent Deliveries** của webhook, hoặc bấm **Deploy** trong dự án.
Chỉ hợp nhất khi GitHub Actions đã xanh, vì Nhân Hòa không chờ kết quả kiểm tra.

## Quét bảo mật

Sau mỗi lần dựng, Nhân Hòa tự quét bảo mật khoảng 8 phút (xem ở mục **Security Scan**). Trong lúc quét, trang dùng hết 1 vCPU và có thể mở chậm tới vài giây, nên tránh hợp nhất vào giờ đông khách.

Cảnh báo về các gói đi kèm Node.js/npm là của công cụ dựng, không phải thư viện của trang. Muốn hết thì nâng `engines.node` và `node-version` trong `.github/workflows`, thử lại rồi dựng lại.
Tháng 12/2026: Node.js 22 bị báo 9 gói. Node.js 24.24.0 còn gói `tar` vì npm chưa phát hành bản dùng `tar` 8.

## Tên miền

1. Trong trang quản lý Vibe Hosting, thêm `opencometic.com` và `www.opencometic.com` vào dự án, xem địa chỉ IP họ đưa.
2. Trong phần DNS của tên miền ở Nhân Hòa, sửa bản ghi `A` của `@` sang IP đó, và bản ghi `www` cũng vậy. `www` tự chuyển về tên miền chính.
3. **Giữ nguyên** mọi bản ghi có chữ `mail` (`mail`, `send.mail`, `rsend.mail`, `resend._domainkey.mail`, `_dmarc.mail`): thư đăng nhập và thư đơn hàng cần chúng.
4. Chờ có chứng chỉ SSL rồi thử đăng nhập, lưu một bản nháp, và gửi lại một thông báo giao dịch ở SePay.

Địa chỉ đăng nhập ở Supabase, Google, Facebook và webhook SePay giữ nguyên vì tên miền không đổi.

## Kiểm tra sau khi chuyển

- Bộ đếm chặn truy cập dồn dập (`lib/bot-guard.ts`) nhận ra từng người bằng header `x-real-ip` do máy chủ phía trước ghi.
  Đã thử 26/12/2026: máy chủ của Nhân Hòa ghi đúng IP của từng người và bỏ giá trị do người gọi tự đặt. Đổi nơi chạy thì thử lại, vì thiếu header này mọi người bị đếm chung và dễ gặp lỗi 429.
- Công cụ tự động và bot cào dữ liệu bị chặn (403) khi khoá ở `/admin/khoa-may` đang đóng, là trạng thái mặc định. Cần cho công cụ kiểm tra trang thật thì mở khoá, xong thì đóng lại.
  Khoá mở thì giới hạn tần suất, đăng nhập và quyền xem vẫn giữ nguyên (`lib/bot-lock.ts`).
- Bộ đệm trang nằm trên ổ đĩa của máy chủ, nên chỉ chạy **một bản** của ứng dụng.
- Sau mỗi lần lên bản mới, bộ đệm này trống. `lib/shared-cache.ts` gộp các lượt cùng hỏi một dữ liệu thành một lần đọc. Trước khi có phần gộp (30/12/2026, 0:10), hơn 100 lượt cùng đọc lại cả thư viện làm trang chậm 20–40 giây và báo lỗi khoảng 4 phút.

## Quay lại

Trỏ hai bản ghi DNS về nơi cũ. Cách chạy trên Cloudflare Workers nằm ở nhánh `claude/cloudflare` (PR 316).
