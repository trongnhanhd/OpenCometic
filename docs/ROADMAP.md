# Lộ trình phát triển OpenCosmetic

**Mục tiêu cuối:** một cộng đồng nguồn mở nơi người Việt tìm, tải về và tự làm công thức mỹ phẩm an toàn;
mọi rủi ro được điều hành viên kiểm duyệt; dữ liệu mở theo CC BY-SA 4.0 để ai cũng sao chép, cải tiến và chia sẻ lại.

Kiến trúc hiện tại: [ARCHITECTURE.md](ARCHITECTURE.md). Ký hiệu: ✅ đã xong · 🔜 làm tiếp theo · ⬜ chưa bắt đầu.
Cỡ công việc: **S** (vài giờ), **M** (một đến vài ngày), **L** (một tuần trở lên).

---

## Giai đoạn 0 – Nền móng ✅

| | Hạng mục |
|---|---|
| ✅ | Bộ dữ liệu v1.1: 8 công thức, 26 nguyên liệu, 23 cảnh báo, giới hạn EU + ASEAN, JSON Schema |
| ✅ | Lược đồ Supabase: bảng, RLS 3 vai trò, chặn xuất bản khi còn cảnh báo nguy hiểm, cấm tự duyệt, lịch sử kiểm duyệt |
| ✅ | Trang công thức: quy đổi gam theo mẻ, tải JSON, bản in/PDF, ghi nguồn CC BY-SA |
| ✅ | Cộng đồng: bình luận, đánh giá, đã làm thử, đề xuất cảnh báo |
| ✅ | Trang kiểm duyệt `/admin` |
| ✅ | Form soạn công thức, kiểm tra tự động khi gửi duyệt, trường tự sinh |
| ✅ | Repo GitHub, README cài đặt và triển khai |

---

## Giai đoạn 1 – Chạy thật, thử nghiệm kín

**Mục tiêu:** trang chạy trên Supabase + Vercel thật, 8 công thức mẫu được duyệt và xuất bản, 10 đến 20 người thử dùng.

| | Hạng mục | Cỡ | Ghi chú |
|---|---|---|---|
| ✅ | Tạo dự án Supabase, chạy migration và seed, cấp quyền admin | S | Làm theo README |
| ✅ | Triển khai Vercel, cấu hình URL đăng nhập | S | |
| ✅ | Đăng nhập bằng Google (Gmail) | S | Facebook làm sau |
| ✅ | Công thức độc quyền theo hồ sơ da, có tính phí: yêu cầu, báo giá, chuyển khoản VietQR + admin xác nhận, gắn công thức, kiểm duyệt an toàn, giao | L | Migration `20261211050000_exclusive_recipes.sql`, trang `/exclusive`, `/admin/requests` |
| ✅ | Hồ sơ da trong tài khoản: tài khoản thường lưu 1 hồ sơ, premium lưu tới 10; chỉ chủ tài khoản xem; điền sẵn khi đặt công thức độc quyền | M | Migration `20261212000000_skin_profiles.sql`, trang `/my/skin` |
| ✅ | Chấm tự động độ tương thích công thức với 5 loại da từ bảng thành phần (đặc tính nguyên liệu × liều × trọng số theo loại da, phạt bít tắc và pH thấp); lọc trang chủ theo loại da; gợi ý công thức theo hồ sơ da | M | Migration `20261212010000_skin_compatibility.sql`, mục `#loai-da` trên trang công thức, `/about#tuong-thich-da` |
| ✅ | Độ phù hợp với hồ sơ da trên trang công thức (điểm theo hồ sơ, xung đột ưu tiên / dị ứng / mang thai) và ghi nhận hợp – bình thường – không hợp của người dùng, tổng hợp ẩn danh theo loại da | M | Migration `20261212020000_profile_recipe_fit.sql`, mục `#hop-da` |
| ✅ | Ba gói độc quyền: Công thức (nghiên cứu, kèm ghi chú thiết kế) / Công thức + nguyên liệu (tự làm, kèm dụng cụ tuỳ chọn) / Sản phẩm (làm sẵn) | M | Migration `20261211060000`, `20261211070000` |
| ⬜ | Cổng thanh toán tự động (PayOS/VNPay/MoMo) và hoá đơn | M | Thay bước admin xác nhận tay |
| ⬜ | Thông báo email khi yêu cầu được báo giá, nhận tiền, giao công thức | S | Cần SMTP riêng |
| 🔜 | SMTP riêng cho email đăng nhập (Resend/Brevo) | S | Email mặc định của Supabase không đủ cho người dùng thật |
| ✅ | Kiểm thử tự động cho cơ sở dữ liệu (chặn xuất bản, tự duyệt, RLS, `validate_recipe`) | M | `scripts/test-db.sh`, hơn 110 kiểm thử |
| ✅ | Sửa lỗi sau review 11/12: giới hạn cộng dồn, hệ bảo quản phổ rộng, chặn ghi tắt qua API, kiểm tra lại khi xuất bản, đề xuất cảnh báo của thành viên, cấm tự duyệt/tự xuất bản, open redirect | M | Migration `20261211020000_review_fixes.sql` |
| ✅ | GitHub Actions: kiểm tra kiểu, build, kiểm thử SQL, `build_seed.py` cho mỗi PR | S | `.github/workflows/ci.yml` |
| ⬜ | Duyệt nội dung mẫu: đọc 23 cảnh báo mẫu, đối chiếu bản ASEAN Annex VI mới nhất, xuất bản 8 công thức | M | Việc chuyên môn của quản trị viên |
| ✅ | Trang chính sách quyền riêng tư và điều khoản sử dụng | S | `/privacy`, `/terms` |
| ✅ | Trang lỗi, trang 404, metadata chia sẻ mạng xã hội, sitemap, robots.txt | S | `app/not-found.tsx`, `app/error.tsx`, `app/sitemap.ts`, `app/robots.ts` |
| ✅ | Chống spam cơ bản: giới hạn tần suất bình luận (30/giờ), mẻ làm thử (20/ngày), bài và trả lời cộng đồng, đánh giá, báo cáo | M | CAPTCHA khi đăng nhập làm sau (cần khoá Turnstile/hCaptcha) |
| ✅ | Sao lưu định kỳ (`pg_dump` qua GitHub Actions) | S | `.github/workflows/backup.yml`: dữ liệu nội dung, không gồm tài khoản, mã hoá AES-256; hướng dẫn `docs/BACKUP.md`; cần cài 2 khoá bí mật |

**Hoàn thành khi:** có địa chỉ công khai, đăng nhập được bằng email thật, ít nhất 8 công thức đã xuất bản, CI xanh, có bản sao lưu đầu tiên.

---

## Giai đoạn 2 – Mở cửa cho cộng đồng đóng góp

**Mục tiêu:** thành viên tự đăng công thức và nhận phản hồi từ điều hành viên; người mới tìm được công thức phù hợp.

| | Hạng mục | Cỡ | Ghi chú |
|---|---|---|---|
| ✅ | Thư viện nguyên liệu: trang xem từng nguyên liệu (công dụng, liều thường dùng, giới hạn, cảnh báo, công thức đang dùng) | M | `/ingredients`, `/ingredients/[id]`; tên nguyên liệu trên trang công thức nối sang |
| ✅ | Thành viên đề xuất nguyên liệu mới, điều hành viên duyệt (thêm thẳng vào thư viện) hoặc từ chối kèm lý do | M | `/ingredients/propose`, `/admin/ingredients`, `review_ingredient_proposal`; giới hạn pháp lý vẫn sửa qua Table Editor |
| ✅ | Quy trình “cần sửa”: người tạo thấy ghi chú duyệt, sửa và gửi lại cảnh báo / công thức | S | `recipe_review_notes`, trang `/my`, ghi chú trên trang công thức |
| ✅ | Thông báo trong trang: công thức / cảnh báo / bài / đánh giá được duyệt, trả về, ẩn; bình luận, trả lời, đánh giá mới; báo cáo đã xử lý | M | Migration `20261212120000_notifications_profiles.sql`, trang `/notifications`; email làm khi có SMTP riêng |
| ✅ | Hồ sơ công khai: công thức đã đăng, mẻ đã làm, số đánh giá, huy hiệu đóng góp, giới thiệu ngắn | M | `/u/[id]`, cột `profiles.bio`; tên thành viên trên trang công thức, cộng đồng, nguyên liệu dẫn tới hồ sơ |
| ✅ | Yêu thích công thức | S | Bảng `recipe_favorites`, nút trên trang công thức, trang `/my/favorites` |
| ✅ | Ảnh cho công thức và mẻ làm thử (Supabase Storage), ảnh cũng phải qua kiểm duyệt | M | Migration `20261212150000_recipe_photos.sql`, kho riêng tư `recipe-photos` (3 MB, JPEG/PNG/WebP, kiểm tra byte đầu tệp), 10 ảnh/ngày, hàng đợi `/admin/photos`, báo cáo ảnh |
| ✅ | Báo cáo vi phạm cho công thức, đánh giá, bình luận, bài / trả lời cộng đồng, đánh giá nguyên liệu; hàng đợi `/admin/reports`, ẩn nội dung ngay từ báo cáo | M | Migration `20261212110000_reports_search.sql`, `resolve_report`; báo cáo ảnh thêm ở `20261212150000` |
| ✅ | Phiên bản mới qua bản sao: bản cũ được lưu trữ, vẫn xem được, trỏ tới bản mới | – | `fork_recipe`, cột `forked_from`, `superseded_by` |
| ✅ | So sánh thay đổi giữa các phiên bản và với bản gốc | S | `/recipes/[slug]/compare`, `lib/compare.ts` |
| ✅ | Tìm kiếm không dấu (“duong am” ra “dưỡng ẩm”) trên trang chủ, thư viện nguyên liệu, cộng đồng; lọc theo loại da | M | Hàm `vn_fold`, cột `search_plain`; lọc nguyên liệu có / không có làm sau |
| ✅ | Hướng dẫn cho người mới: dụng cụ cơ bản, vệ sinh, cân, đo pH, chất bảo quản, thử kích ứng, bảo quản | S | `/guide` |

### Chia sẻ và đánh giá

Người dùng chia sẻ và đánh giá được **cả công thức lẫn nguyên liệu**. Mọi nhận xét có chữ đều chịu kiểm soát như bình luận (báo cáo, ẩn).

| | Hạng mục | Cỡ | Ghi chú |
|---|---|---|---|
| ✅ | Chấm sao công thức (1–5), số người đã làm thử | – | Đã có |
| ✅ | Nút chia sẻ công thức: sao chép liên kết, Facebook, chia sẻ hệ thống trên điện thoại (Web Share API, gồm Zalo, Messenger) | S | `components/ShareButtons.tsx`, chỉ hiện với công thức đã xuất bản, không độc quyền |
| ✅ | Ảnh xem trước khi chia sẻ (Open Graph): tên, loại, độ khó, điểm đánh giá, số lần làm thử | S | `app/recipes/[slug]/opengraph-image.tsx`, phông Be Vietnam Pro; nháp và công thức độc quyền không có thẻ chia sẻ, đặt noindex |
| ✅ | Đánh giá công thức chi tiết: sao kèm nhận xét và tiêu chí (dễ làm, cảm giác trên da/tóc, độ ổn định sau vài tuần), lọc theo loại da của người đánh giá | M | Migration `20261212100000_recipe_reviews_favorites.sql`, `components/RecipeReviews.tsx` |
| ✅ | Đánh giá nguyên liệu: sao và nhận xét về chất lượng, mùi, độ dễ dùng, nơi mua; điểm trung bình hiện trên trang nguyên liệu | M | Migration `20261212090000_ingredient_reviews.sql`, view `ingredient_review_stats` |
| ✅ | Chia sẻ nguyên liệu: liên kết, nút chia sẻ, thành viên gợi ý nguyên liệu thay thế tương đương | S | Migration `20261212160000_ingredient_substitutes.sql`, gợi ý chờ duyệt, hàng đợi ở `/admin/ingredients#thay-the` |
| ✅ | Đánh dấu nhận xét hữu ích, sắp xếp nhận xét theo độ hữu ích | S | Bảng `review_votes`, hàm `helpful_counts` |
| ✅ | Chống gian lận đánh giá: chỉ người đã đăng nhập, một đánh giá mỗi người, ưu tiên người đã ghi “đã làm thử” | S | Nhãn “Đã làm thử”, xếp trước; điều hành viên ẩn đánh giá (`moderate_rating`), đánh giá bị ẩn không tính điểm |
| ✅ | Bảng xếp hạng: công thức được đánh giá cao, làm thử nhiều, nguyên liệu được dùng và ưa chuộng nhất | S | `/top`, view `ingredient_usage` |

**Hoàn thành khi:** có ít nhất 20 công thức do thành viên đăng được xuất bản, thời gian duyệt trung bình dưới 72 giờ, ít nhất 3 điều hành viên hoạt động, ít nhất 10 nguyên liệu có đánh giá của thành viên.

---

## Giai đoạn 3 – Nguồn mở thật sự

**Mục tiêu:** dữ liệu sống ngoài ứng dụng; ai cũng phái sinh, đóng góp qua GitHub hoặc dùng dữ liệu cho dự án khác.

| | Hạng mục | Cỡ | Ghi chú |
|---|---|---|---|
| ✅ | Phái sinh công thức (fork): sao chép công thức, tự ghi nguồn bản gốc | – | `fork_recipe` |
| ✅ | Hiển thị cây phái sinh: bản gốc, bản phái sinh và phiên bản mới trên trang công thức | S | Dựa trên `forked_from`, RLS quyết định nút nào hiện |
| ⬜ | Đồng bộ ra repo dữ liệu: mỗi lần xuất bản ghi JSON vào repo `opencosmetic-data` (lịch sử bằng git) | M | GitHub Actions + `/api/export` |
| ⬜ | Nhận đóng góp ngược: PR vào repo dữ liệu được nhập thành bản nháp chờ duyệt | L | Không bao giờ nhập thẳng thành `published` |
| ✅ | Tài liệu API công khai và JSON Schema cho `opencosmetic.recipe` v1 | S | Trang `/developers`, `public/schema/opencosmetic.recipe.v1.json` |
| ✅ | Xuất CSV / bảng tính, nhãn dán chai có INCI, ngày làm, hạn dùng | S | `/api/recipes/[slug]/csv`, `/recipes/[slug]/label` |
| ✅ | CONTRIBUTING.md, quy tắc ứng xử, mẫu issue / PR | S | Nhãn “good first issue” gắn dần trên GitHub |

**Hoàn thành khi:** có người ngoài nhóm gửi PR được chấp nhận vào mã hoặc dữ liệu; dữ liệu được dùng lại ở ít nhất một nơi khác.

---

## Giai đoạn 4 – An toàn và chuyên môn nâng cao

**Mục tiêu:** tăng độ tin cậy của công thức đến mức người làm nhỏ lẻ có thể dựa vào.

| | Hạng mục | Cỡ | Ghi chú |
|---|---|---|---|
| ⬜ | Mở rộng giới hạn pháp lý: thêm chất bảo quản phổ biến, chất cấm/hạn chế, tinh dầu (tiêu chuẩn IFRA), quy định Việt Nam và US | L | Mỗi giới hạn cần nguồn trích dẫn |
| ⬜ | Tính dị ứng hương liệu theo từng chất (EU 2023/1545) thay vì ước tính thận trọng | M | Cần thành phần tinh dầu |
| ✅ | Vai trò “chuyên gia thẩm định”: duyệt chuyên môn tách khỏi kiểm duyệt cộng đồng, ghi tên người thẩm định trên công thức | M | Migration `20261212170000_experts_transparency.sql`: `profiles.expert_title` (quản trị viên cấp ở `/admin`), `recipe_endorsements` |
| ✅ | Nhật ký mẻ chi tiết: pH đo được, theo dõi sau 1/4/12 tuần (tách lớp, mùi, màu, mốc); tổng hợp thành dữ liệu độ ổn định cộng đồng | L | Bảng `make_checks`, view `recipe_stability`, trang `/my/batches` |
| ✅ | Công cụ: ước tính chi phí (bảng giá cá nhân `/my/prices`), thay thế tương đương, hướng dẫn chỉnh pH từng bước, tủ nguyên liệu `/my/pantry` gợi ý công thức làm được | L | Migration `20261212180000_prices_appeals.sql`, `20261212190000_pantry.sql` |
| ✅ | Nội dung tiếng Anh: trang `/en`, `/en/recipes/[slug]` (INCI, tỷ lệ, pha, thông số; hreflang); tác giả / ban quản trị dịch tiêu đề, mô tả, các bước (`/recipes/[slug]/translate`), ban quản trị dịch cảnh báo; JSON xuất thêm `description_en`, `steps_en` | M | Giao diện tiếng Anh toàn site để sau |

**Hoàn thành khi:** mọi công thức có nước đã xuất bản có ít nhất một nhật ký mẻ theo dõi 4 tuần; toàn bộ chất bảo quản dùng trong công thức đều có giới hạn EU, ASEAN và Việt Nam.

---

## Giai đoạn 5 – Bền vững

| | Hạng mục |
|---|---|
| ✅ | Công thức premium: bộ tiêu chuẩn bắt buộc (công thức, quy trình, công dụng, đối tượng), gói thành viên chuyển khoản + admin xác nhận |
| ✅ | Tra cứu pháp lý 6 khu vực cho thành viên premium; công thức độc quyền chỉ dành cho premium |
| ✅ | Pháp lý và chức năng: phân tích công thức theo INCI (nồng độ tối đa theo khu vực, khoảng tối ưu theo tác dụng, pH, chất kết hợp, hiệu lực bảo quản) |
| ✅ | Dữ liệu khoảng tối ưu và hướng dẫn cho toàn bộ 26 nguyên liệu của thư viện |
| ✅ | Kho INCI v1.2: thêm 48 nguyên liệu hay dùng (74 tổng), giới hạn EU / ASEAN cho benzyl alcohol, axit dehydroacetic, chlorphenesin, axit salicylic, retinol, alpha-arbutin; phân tích pháp lý mỗi lần một khu vực |
| ✅ | Danh mục INCI 1000 chất phổ biến nhất (CosIng, xếp hạng theo Open Beauty Facts): nhận diện tên, chức năng, phụ lục hạn chế EU, chất dị ứng hương liệu phải ghi nhãn |
| ✅ | Bổ sung quy định EU cho danh mục: 810 mục Phụ lục II–VI (CosIng 13/10/2026), mức tối đa theo dạng sản phẩm, 1016 chất bị quản lý ngoài top 1000, danh sách dị ứng hương liệu theo 2023/1545 |
| ✅ | Khoảng dùng và cách dùng cho danh mục: 34 chất biên tập riêng (1964 chất đã chuyển vào thư viện ở v2.4.0–v2.34.0) (9 đợt, gồm 756 chất phổ biến ngoài top 1000 và chất bảo quản, lọc UV, chất hạn chế theo Phụ lục III–VI), các chất còn lại theo nhóm chức năng CosIng, cắt theo mức tối đa EU |
| ⬜ | Giới hạn ASEAN / Việt Nam, Trung Quốc, Hàn Quốc… cho các chất chỉ có trong danh mục; mở rộng hướng dẫn biên tập riêng | L | |
| ✅ | Dữ liệu mỹ phẩm chức năng Hàn Quốc: danh mục 45 hoạt chất MFDS (bảng kr_functional_actives, chưa hiển thị trên trang) |
| ⬜ | Mỹ phẩm chức năng Hàn Quốc: thêm nhóm nhuộm tóc, tẩy lông, da khô / viêm da cơ địa, rạn da; theo dõi bản sửa đổi Phụ lục 4 |
| 🔜 | ~~Giao diện admin sửa hướng dẫn nguyên liệu~~ (`/admin/guides`, có lịch sử và khôi phục); còn thay các khoảng "theo hướng dẫn biên tập" bằng nguồn đã công bố |
| ⬜ | Pháp lý: nhập giới hạn chất bảo quản Trung Quốc (STSC Bảng 4) và mức rửa trôi của Hàn Quốc từ văn bản gốc; thêm phụ lục chất cấm / hạn chế |
| ⬜ | Premium: tự đối soát chuyển khoản (webhook ngân hàng / Casso / SePay) thay cho xác nhận tay; nhắc gia hạn qua email |
| ✅ | Quy chế điều hành: trang `/governance` (vai trò, kháng nghị, bầu điều hành viên); kháng nghị (`/my/appeals`, `/admin/appeals`); đề cử / tự ứng cử, nhận lời, phiếu công khai 14 ngày, quản trị viên quyết định (`/admin/nominations`) |
| ✅ | Giám sát lỗi tự quản: lỗi trình duyệt và máy chủ (`instrumentation.ts`) gộp theo dấu vân tay, trang `/admin/errors`; hiệu năng (Sentry hoặc tương đương) để sau |
| ✅ | Danh bạ nơi mua nguyên liệu do cộng đồng đóng góp (`/suppliers`): duyệt trước khi hiện, ghi nguyên liệu có bán, đánh giá 1–5 sao; mục "Nơi mua" trên trang nguyên liệu |
| ✅ | Cửa hàng liên kết (`/suppliers/lien-ket`, dành cho gói Pro): chủ cửa hàng xác minh bằng mã, tự cập nhật thông tin, đăng bảng giá niêm yết kèm link mua, xem lượt bấm 30 ngày; hết Pro thì tạm ẩn; không ảnh hưởng thứ hạng |
| ✅ | Công cụ kiểm tra kết hợp nguyên liệu (`/ingredients/check`): cấu trúc công thức (thiếu bảo quản / nhũ hoá), giới hạn pháp lý; premium: khoảng pH chung, cặp nên dùng, điều cần tránh, nồng độ theo tác dụng |
| ✅ | Giao diện mới: thanh menu gọn (menu "Khám phá", menu tài khoản, chuông thông báo, menu điện thoại), chân trang chia cột |
| ✅ | Chế độ tối (theo máy hoặc tự chọn) và cài như ứng dụng (PWA): manifest, biểu tượng, xem lại công thức / nguyên liệu đã mở khi mất mạng (`public/sw.js`) |
| ✅ | Theo dõi tác giả (thông báo khi xuất bản công thức mới) và bộ sưu tập công thức riêng tư / công khai | Migration `20261212200000_follows_collections.sql`, `/my/collections`, `/collections/[id]` |
| ✅ | Bảng tin cá nhân `/feed`: công thức mới của tác giả đang theo dõi, ảnh và thẩm định mới trên công thức yêu thích |
| ✅ | Báo cáo minh bạch kiểm duyệt: trang `/transparency` (quyết định 30 ngày, thời gian duyệt, hàng đợi) |
| ⬜ | Nguồn lực: tài trợ cộng đồng (Open Collective/GitHub Sponsors), nâng gói Supabase khi cần |
| ✅ | Trang cộng đồng riêng thay cho Discourse: thảo luận, hỏi đáp, hoạt chất, sản phẩm, tin luật và tin tức có nguồn, kiểm duyệt (`/community`, `/admin/community`) |

---

## Chỉ số theo dõi

| Chỉ số | Vì sao |
|---|---|
| Số công thức đã xuất bản / đang chờ duyệt | Sức khỏe nội dung và tải của điều hành viên |
| Thời gian duyệt trung vị (cảnh báo, công thức) | Trải nghiệm người đóng góp |
| Số mẻ “đã làm thử” mỗi tháng | Mục tiêu thật: người dùng có tự làm không |
| Tỷ lệ công thức bị từ chối và lý do | Chất lượng đóng góp, chỗ cần hướng dẫn |
| Số lượt tải JSON / bản in | Giá trị của tính “nguồn mở” |
| Số lượt chia sẻ, số đánh giá công thức và nguyên liệu | Mức độ cộng đồng lan tỏa và tham gia |
| Số báo cáo vi phạm và thời gian xử lý | An toàn cộng đồng |

## Rủi ro chính

| Rủi ro | Giảm thiểu |
|---|---|
| Người dùng bị kích ứng hoặc nhiễm khuẩn do làm theo công thức | Cảnh báo bắt buộc, chặn xuất bản ở tầng cơ sở dữ liệu, miễn trừ rõ ràng, nhật ký mẻ (giai đoạn 4) |
| Quá ít điều hành viên, hàng đợi duyệt ùn lại | Tuyển điều hành viên từ giai đoạn 2, chỉ số thời gian duyệt, ưu tiên duyệt cảnh báo nguy hiểm trước |
| Giới hạn pháp lý lỗi thời | Mỗi giới hạn ghi nguồn và ngày truy cập; rà soát định kỳ |
| Người dùng bán sản phẩm tự làm trái quy định | Cảnh báo pháp lý toàn cục, trang giới thiệu nêu yêu cầu công bố mỹ phẩm |
| Spam, nội dung quảng cáo | CAPTCHA, giới hạn tần suất, báo cáo vi phạm, ẩn bình luận |
| Phụ thuộc gói miễn phí (tạm dừng dự án, giới hạn email) | Sao lưu định kỳ, dữ liệu mở trong repo, kế hoạch nâng gói |

## Việc tiếp theo ngay

1. Tạo dự án Supabase, triển khai Vercel và cấu hình SMTP (giai đoạn 1, cần tài khoản của chủ dự án).
2. Duyệt 23 cảnh báo mẫu và xuất bản 8 công thức đầu tiên.
3. Đánh dấu nhận xét hữu ích, bảng xếp hạng công thức và nguyên liệu (tiếp mục “Chia sẻ và đánh giá”).
