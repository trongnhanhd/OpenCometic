# Chuyển cơ sở dữ liệu từ Tokyo sang Singapore

Supabase không đổi vùng của dự án có sẵn được, nên phải chép sang một dự án mới (`opencosmetic-singapore`, `ap-southeast-1`).
Web và cơ sở dữ liệu phải chuyển cùng lúc: nếu ở hai vùng khác nhau, mỗi truy vấn sẽ tốn thêm khoảng 70 ms.

## Chuẩn bị (web vẫn chạy bình thường)

1. Supabase → dự án **opencosmetic-singapore** → Database → Settings: đặt lại mật khẩu cơ sở dữ liệu (chỉ gồm chữ và số).
   Bấm **Connect → Session pooler**, sao chép chuỗi kết nối và thay mật khẩu vào.
2. GitHub → Settings → Secrets and variables → Actions: tạo `SUPABASE_DB_URL_SG` với chuỗi đó. Không dán vào issue, PR hay khung chat.
3. Actions → **Chép cơ sở dữ liệu sang Singapore** → Run workflow. Chạy lại bao nhiêu lần cũng được.
4. Trong dự án Singapore → Authentication:
   - URL Configuration: chép Site URL và Redirect URLs từ dự án cũ.
   - Providers: bật Google và Facebook với cùng Client ID và Secret như dự án cũ; chép các cài đặt Email nếu đã đổi.
5. Google Cloud Console và Facebook Developers: **thêm** địa chỉ callback `https://sfpvladjsubecaplrggh.supabase.co/auth/v1/callback`,
   giữ nguyên địa chỉ cũ.

## Chuyển thật (chọn lúc ít người dùng)

1. Chạy lại workflow chép để lấy dữ liệu mới nhất. Thay đổi trên web từ lúc này đến hết bước 3 sẽ không có ở dự án mới.
2. Vercel → Settings → Environment Variables (Production): đổi `NEXT_PUBLIC_SUPABASE_URL` và khoá publishable/anon sang dự án
   Singapore. Nếu có dùng khoá bí mật nào khác của Supabase thì đổi luôn.
3. Hợp nhất PR đổi `vercel.json` sang `sin1`; Vercel sẽ dựng lại và dùng cả hai thay đổi cùng lúc.
4. Đăng nhập thử, mở trang công thức, thư viện nguyên liệu. Mọi người sẽ phải đăng nhập lại.
5. Đổi secret `SUPABASE_DB_URL` sang chuỗi của Singapore để sao lưu và migration chạy trên dự án mới.

Giữ dự án Tokyo ít nhất một tuần. Muốn quay lại: trả biến môi trường và vùng như cũ rồi deploy lại.
