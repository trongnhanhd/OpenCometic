# Chạy trang trên Nhân Hòa (Vibe Hosting)

Trang là ứng dụng Next.js có máy chủ, nên cần gói **Vibe Hosting** hoặc VPS. Các gói NVMe Hosting, WordPress Hosting chỉ dành cho web PHP.
Cơ sở dữ liệu, đăng nhập và ảnh vẫn ở Supabase (Singapore), không phải chuyển.

## Cấu hình dự án

| Ô | Giá trị |
|---|---|
| Kho mã | `trongnhanhd/OpenCometic`, nhánh `main` |
| Phiên bản Node.js | 22 |
| Lệnh cài | `npm ci` (phải cài cả devDependencies) |
| Lệnh dựng | `npm run build` |
| Lệnh chạy | `npm run start` (nghe cổng ở biến `PORT`, mặc định 3000) |

Đo tháng 12/2026: lúc dựng cần khoảng 1,2 GB RAM khi đặt `SKIP_TYPECHECK=1`, không đặt thì cần gần 4 GB. Lúc chạy khoảng 300 MB.
Thư mục cài đặt và bản dựng khoảng 1 GB ổ đĩa.

## Biến môi trường

Phải có trước khi dựng, vì biến `NEXT_PUBLIC_*` được gắn lúc dựng. Đổi xong phải dựng lại.

- `SKIP_TYPECHECK` = `1` (bỏ bước kiểm tra kiểu dữ liệu khi dựng; GitHub Actions đã kiểm tra trước khi hợp nhất)
- `NEXT_PUBLIC_SITE_URL` = `https://opencometic.com`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_AUTH_PROVIDERS`
- `NEXT_PUBLIC_PAYMENT_BANK_ID`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME`, `NEXT_PUBLIC_PAYMENT_MEMO_PREFIX`
- `NEXT_PUBLIC_SEPAY_ENABLED`
- `RESEND_API_KEY` (khoá riêng, không đưa vào mã nguồn)

## Tên miền

1. Trong trang quản lý Vibe Hosting, thêm `opencometic.com` và `www.opencometic.com` vào dự án, xem địa chỉ IP họ đưa.
2. Trong phần DNS của tên miền ở Nhân Hòa, sửa bản ghi `A` của `@` sang IP đó, và bản ghi `www` cũng vậy. `www` tự chuyển về tên miền chính.
3. **Giữ nguyên** mọi bản ghi có chữ `mail` (`mail`, `send.mail`, `rsend.mail`, `resend._domainkey.mail`, `_dmarc.mail`): thư đăng nhập và thư đơn hàng cần chúng.
4. Chờ có chứng chỉ SSL rồi thử đăng nhập, lưu một bản nháp, và gửi lại một thông báo giao dịch ở SePay.

Địa chỉ đăng nhập ở Supabase, Google, Facebook và webhook SePay giữ nguyên vì tên miền không đổi.

## Kiểm tra sau khi chuyển

- Bộ đếm chặn truy cập dồn dập (`lib/bot-guard.ts`) nhận ra từng người bằng header `x-real-ip` do máy chủ phía trước ghi.
  Nếu máy chủ của Nhân Hòa không ghi header này, mọi người sẽ bị đếm chung và dễ gặp lỗi 429.
- Bộ đệm trang nằm trên ổ đĩa của máy chủ, nên chỉ chạy **một bản** của ứng dụng.

## Quay lại

Trỏ hai bản ghi DNS về nơi cũ. Cách chạy trên Cloudflare Workers nằm ở nhánh `claude/cloudflare` (PR 316).
