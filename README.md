# OpenCosmetic – ứng dụng web (bản khởi đầu)

Diễn đàn công thức mỹ phẩm nguồn mở: người dùng xem, quy đổi theo khối lượng mẻ, tải về (JSON hoặc bản in/PDF) và tự làm.
Mọi cảnh báo an toàn phải được điều hành viên duyệt, và **công thức không thể xuất bản khi còn cảnh báo “Nguy hiểm” chưa duyệt**.

- **Web:** Next.js 16 (App Router, Server Actions)
- **Cơ sở dữ liệu, đăng nhập, phân quyền:** Supabase (PostgreSQL + Auth + Row Level Security)
- **Triển khai:** Nhân Hòa Vibe Hosting ([hướng dẫn](docs/NHAN-HOA.md))
- **Giấy phép:** mã nguồn MIT (`LICENSE`), công thức và cảnh báo CC BY-SA 4.0

Tài liệu: [Kiến trúc](docs/ARCHITECTURE.md) · [Lộ trình phát triển](docs/ROADMAP.md) · [Kiểm duyệt công thức](docs/MODERATION.md)

## Có gì trong bản này

| Trang | Chức năng |
|---|---|
| `/` | Công thức mở (cộng đồng đóng góp, CC BY-SA 4.0) đã xuất bản, tìm theo tên/nguyên liệu/INCI, lọc theo nhóm, độ khó, tag |
| `/recipes/[slug]` | Cảnh báo an toàn, bảng thành phần có máy tính quy đổi gam theo mẻ, cách làm, dụng cụ, nhãn INCI, giấy phép và dòng ghi nguồn. Bình luận, đánh giá chi tiết (sao, dễ làm, cảm giác trên da / tóc, độ ổn định, số tuần đã dùng, loại da của người đánh giá, nhận xét; lọc theo loại da; người đã làm thử có nhãn và được xếp trước; điều hành viên ẩn đánh giá), “Tôi đã làm thử”, lưu công thức yêu thích, đề xuất cảnh báo mới (migration `20261212100000_recipe_reviews_favorites.sql`) |
| `/recipes/[slug]/print` | Bản in có ô đánh dấu đã cân, dùng “In / Lưu PDF” của trình duyệt |
| `/api/recipes?category=&skinType=&region=&difficulty=&tags=&isPro=&search=&sort=&page=&limit=` | Lọc và tìm công thức đang đăng, dạng JSON |
| `/api/ingredients/top` | Top 10 nguyên liệu, dạng JSON, lưu đệm 2 giờ |
| `/api/recipes/[slug]/csv?batch=50` | Tải bảng thành phần dạng CSV |
| `/recipes/new`, `/recipes/[slug]/edit` | Thành viên soạn công thức: pha, nguyên liệu, %, nút “Tính nước vừa đủ”, các bước, dụng cụ, tag. Lưu thành nháp |
| Bản đồ tạo công thức | 9 chặng từ yêu cầu tới hồ sơ, hiện với người soạn ở trình soạn, trang công thức, đi chợ, làm từng bước, nhật ký mẻ và hồ sơ, kết thúc ở trang Hoàn thành; chờ duyệt hoặc chờ ngày kiểm tra không chặn chặng sau, hồ sơ dẫn tới từng mục còn thiếu, mục phải chờ thì đặt ngày hẹn và báo lại ở chuông thông báo (`lib/reminders.ts`); luôn nêu một việc nên làm tiếp theo; “Lưu hồ sơ” cất công thức đang làm rồi làm mới bản đồ (`lib/journey.ts`, `components/journey/`) |
| `/my` | Công thức của tôi và trạng thái; công thức bị trả về hiện ghi chú của người duyệt và nút “Sửa và gửi lại”; cảnh báo tôi đề xuất (sửa cảnh báo “cần sửa” rồi gửi lại) |
| `/my/favorites` | Công thức yêu thích của tôi (chỉ mình xem) |
| `/ingredients`, `/ingredients/[id]` | **Thư viện nguyên liệu**: tìm theo tên / INCI, lọc theo chức năng; từng nguyên liệu có chức năng, pha thêm vào, liều thường dùng, nguồn gốc, đặc tính với da, giới hạn pháp lý theo khu vực, cảnh báo an toàn, công thức đã xuất bản đang dùng, bài thảo luận liên quan; hướng dẫn dùng (pH, khoảng tối ưu) cho premium. Thành viên chấm sao (kèm chất lượng, dễ dùng, mùi tuỳ chọn), ghi nơi mua và nhận xét; điều hành viên ẩn / hiện (migration `20261212090000_ingredient_reviews.sql`). Tên nguyên liệu trên trang công thức nối sang trang này. |
| `/sitemap.xml`, `/robots.txt` | Sơ đồ trang cho máy tìm kiếm: công thức đã xuất bản (mở và premium), nguyên liệu đã duyệt, bài cộng đồng đang hiện; dựng lại mỗi giờ. Trang 404 và trang lỗi riêng |
| `/premium` | Công thức premium, bộ tiêu chuẩn premium, đăng ký gói (chuyển khoản VietQR), đơn của tôi và hạn premium |
| `/skin-research` | **Nghiên cứu hồ sơ da**: hoạt chất trong thư viện theo từng vấn đề da (nồng độ, pH, mức bằng chứng, thận trọng, giới hạn EU) và cách dựng khung công thức theo hồ sơ (`lib/skin-research.ts`). Trang Hồ sơ da hiện kế hoạch hoạt chất và khung công thức 100 g riêng cho từng hồ sơ (độ tuổi, khí hậu, mức nắng, mang thai, dị ứng, ưu tiên). |
| `/community` | **Cộng đồng**: thảo luận, hỏi đáp, bàn về công thức, hoạt chất, sản phẩm mỹ phẩm; tin luật và tin tức (bắt buộc dẫn nguồn, thành viên đăng thì chờ điều hành viên duyệt tại `/admin/community`). Ghim, khoá, ẩn bài / trả lời có ghi lịch sử; giới hạn 5 bài và 30 trả lời mỗi giờ (migration `20261212080000_community_forum.sql`). |
| `/legal`, `/recipes/[slug]/legal` | **Pháp lý và chức năng**: nhập hoặc tải công thức theo INCI, chọn khu vực để xem nồng độ tối đa, khoảng tối ưu theo tác dụng, khoảng pH, chất nên kết hợp, hiệu lực bảo quản; nhận diện thêm khoảng 2750 tên INCI (1741 chất phổ biến và các chất bị quản lý ở EU) qua danh mục CosIng: chức năng, mức tối đa và điều kiện theo Phụ lục II–VI của EU, chất dị ứng hương liệu phải ghi nhãn, khoảng dùng và cách dùng (34 chất biên tập riêng ngoài thư viện, còn lại theo nhóm chức năng); tóm tắt pháp lý 6 khu vực và tra cứu từng công thức (premium). Cảnh báo chất cấm (Phụ lục II), phối hợp có thể tạo chất cấm (nitrosamin, benzen, hydroquinon, formaldehyd) và giới hạn cộng dồn (flo, paraben, benzoat, sorbat, retinoid…); bảng quy tắc công khai ở `/legal#quy-tac-cam`, cảnh báo cũng hiện trong trình soạn và trang công thức; mục "Cấm" chặn gửi duyệt và xuất bản (`recipe_hazard_errors`, `validate_recipe`). |
| `/admin/premium` | Ban quản trị xác nhận đơn premium, xem thành viên premium; quản trị viên sửa tên, giá, bật/tắt gói |
| `/admin` | Điều hành viên: duyệt/từ chối/yêu cầu sửa cảnh báo, xuất bản công thức, xem lịch sử kiểm duyệt. Quản trị viên: thêm phân vai trò |
| `/login` | Đăng nhập bằng liên kết gửi qua email (không mật khẩu) |

### Quy tắc kiểm duyệt (được cơ sở dữ liệu tự thi hành)

- Mọi cảnh báo mới đều vào trạng thái `pending_review`, kể cả khi quản trị viên tạo. Không có đường tự động duyệt.
- Chỉ `moderator` và `admin` được duyệt. Người tạo cảnh báo không thể tự duyệt cảnh báo của mình, tác giả không tự duyệt cảnh báo hay tự xuất bản công thức của mình (cần ít nhất hai người có vai trò điều hành). Ngoại lệ: khi chỉ có đúng một `admin`, người đó tự xuất bản được công thức của mình và chấp nhận (không từ chối) được cảnh báo của công thức đó; có từ hai `admin` thì ngoại lệ tự tắt (`is_sole_admin`).
- Bảng `recipes` chỉ ghi được qua các hàm `save_recipe`, `fork_recipe`, `set_recipe_status`; khi chuyển sang `published`, trigger chạy lại `validate_recipe` và đòi cảnh báo bảo quản đã duyệt cho công thức có nước.
- Sửa nội dung một cảnh báo đã duyệt sẽ đưa nó về `pending_review`.
- Trigger `recipes_guard` chặn chuyển công thức sang `published` khi `recipe_publish_blockers()` còn phần tử, kể cả khi sửa thẳng bằng SQL.
  Cảnh báo bị chặn gồm cảnh báo `danger` gắn với công thức hoặc với nguyên liệu trong công thức, đang ở `pending_review` hoặc `needs_changes`.
  Cảnh báo đã `rejected` không còn chặn (điều hành viên đã kết luận nó không đúng).
- Công khai chỉ thấy cảnh báo đã duyệt. Riêng cảnh báo nguy hiểm đang chờ duyệt vẫn hiện, kèm nhãn “Đang chờ kiểm duyệt”, để không giấu rủi ro.
- Mọi lần chuyển trạng thái (cảnh báo, công thức, ẩn/hiện bình luận, bài cộng đồng, đánh giá nguyên liệu) được ghi vào `moderation_events`.
  Tác giả đọc ghi chú duyệt công thức của mình qua hàm `recipe_review_notes`; bảng `moderation_events` vẫn chỉ điều hành viên xem.
- Công thức bị trả về (`rejected`): tác giả sửa thì công thức về nháp, rồi gửi duyệt lại. Cảnh báo “cần sửa” (`needs_changes`): người đề xuất sửa nội dung thì cảnh báo về `pending_review`.
- Chỉ admin được đổi vai trò người dùng.

### Kiểm tra tự động khi gửi duyệt (`validate_recipe`)

Chuyển từ `data/tools/build_seed.py` vào cơ sở dữ liệu. Lỗi chặn “Gửi duyệt” và “Xuất bản”; lưu ý chỉ hiển thị.

| Mức | Quy tắc |
|---|---|
| Lỗi | Tổng phần trăm phải bằng 100% |
| Lỗi | Có nguyên liệu gốc nước thì phải đánh dấu “Chứa nước” |
| Lỗi | Có nước thì bắt buộc có chất bảo quản và pH mục tiêu |
| Lỗi | Natri benzoat / kali sorbat (giới hạn tính theo axit) cần pH tối đa ≤ 5,5 |
| Lỗi | Vượt giới hạn pháp lý EU hoặc ASEAN theo loại sản phẩm (lưu trên da / rửa trôi), có quy đổi muối → axit |
| Lỗi | Nguyên liệu pha nguội nằm trong pha đun từ 60 °C |
| Lỗi | Nguyên liệu tùy chọn mà không có nước “vừa đủ” để bù |
| Lỗi | Chưa có nguyên liệu, có pha trống, hoặc chưa có bước nào |
| Lưu ý | Liều dùng ngoài khoảng thường dùng của nguyên liệu |

Khi gửi duyệt một công thức có nước, hệ thống tự thêm cảnh báo bảo quản mức “Nguy hiểm” (nếu chưa có), nên công thức chỉ xuất bản được sau khi cảnh báo này được duyệt.
Nhãn INCI, dị ứng, thuần chay, hệ bảo quản và các tag tự động được tính lại mỗi lần lưu (`refresh_recipe_derived`), cho kết quả trùng với `build_seed.py` trên 8 công thức mẫu.
Công thức đã xuất bản không sửa trực tiếp. Tác giả bấm “Tạo phiên bản mới”: hệ thống tạo bản sao nháp với phiên bản + 1; khi bản đó được duyệt và xuất bản, bản cũ chuyển sang “Lưu trữ” (vẫn xem được) và trỏ tới bản mới. Người khác bấm “Tạo bản phái sinh”: bản sao thuộc về họ, phiên bản 1, tự ghi nguồn bản gốc theo CC BY-SA.
Trang công thức hiện mục “Cây phái sinh” khi có bản gốc hoặc bản phái sinh: bản gốc xa nhất người xem thấy được, các nhánh phái sinh và phiên bản mới, đánh dấu công thức đang xem (`loadForkTree` trong `lib/recipes.ts`, mỗi tầng một truy vấn, RLS ẩn bản nháp và công thức độc quyền của người khác).
Trang `/recipes/[slug]/compare?with=<slug>` so sánh hai công thức (mặc định với bản gốc): thành phần thêm, bỏ, đổi tỷ lệ hoặc đổi pha (gộp theo nguyên liệu), thông số khác nhau, quy trình và nhãn INCI theo dòng (`lib/compare.ts`). Công thức premium chỉ so sánh thành phần và quy trình cho thành viên premium.

### Phân quyền

| Vai trò | Được làm |
|---|---|
| Khách | Xem và tải công thức đã xuất bản, xem bình luận, đánh giá |
| `member` | Thêm: bình luận, đánh giá, ghi “đã làm thử”, đề xuất cảnh báo, tạo, sửa công thức nháp và gửi duyệt |
| `moderator` | Thêm: duyệt cảnh báo và công thức, ẩn/hiện bình luận, xem bản nháp và lịch sử kiểm duyệt |
| `admin` | Toàn quyền, gồm sửa dữ liệu tham chiếu và đổi vai trò |

## Cấu trúc thư mục

```
supabase/migrations/20261211000000_init.sql   Bảng, trigger, hàm kiểm duyệt, RLS
supabase/migrations/20261211010000_recipe_editor.sql  Lưu công thức, kiểm tra tự động, trường tự sinh
supabase/seed.sql                             Dữ liệu mẫu (sinh tự động, đừng sửa tay)
scripts/generate_seed_sql.py                  Sinh seed.sql từ data/json/seed_all.json
data/                                         Bộ dữ liệu gốc v1.1 (SCHEMA.md, JSON, CSV, JSON Schema)
app/                                          Các trang Next.js
lib/recipes.ts                                Đọc công thức đầy đủ và định dạng tải về
lib/supabase/                                 Supabase client cho server và proxy
proxy.ts                                      Làm mới phiên đăng nhập ở mỗi request
```

## 1. Tạo dự án Supabase

1. Đăng ký tại <https://supabase.com>, tạo một project mới (gói Free là đủ). Chọn region gần người dùng, ví dụ Singapore.
2. Vào **SQL Editor**, lần lượt dán và **Run** từng file trong `supabase/migrations/` theo thứ tự tên file:
   `20261211000000_init.sql`, `20261211010000_recipe_editor.sql`, `20261211020000_review_fixes.sql`, `20261211030000_hardening.sql`, `20261211040000_social_login.sql`, `20261211050000_exclusive_recipes.sql`, `20261211060000_exclusive_products.sql`, `20261211070000_exclusive_three_tiers.sql`, `20261211080000_premium_recipes.sql`, `20261211090000_recipe_items_fk.sql`, `20261211100000_legal_lookup_premium_exclusive.sql`, `20261211110000_recipe_target_regions.sql`, `20261211120000_ingredient_guides.sql`, `20261211130000_ingredient_guides_library.sql`, `20261211140000_kr_functional_actives.sql`, `20261211150000_inci_library_expansion.sql`, `20261211160000_inci_catalog.sql` (danh mục 1000 INCI phổ biến), `20261211170000_inci_catalog_eu_rules.sql` (quy định EU Phụ lục II–VI cho danh mục), `20261211180000_inci_catalog_guides.sql` (khoảng dùng và cách dùng cho danh mục), `20261211190000_inci_catalog_guides_batch2.sql` (đợt 2: 170 chất), `20261211200000_inci_catalog_guides_batch3.sql` (đợt 3: 222 chất), `20261211210000_inci_catalog_guides_batch4.sql` (đợt 4: 220 chất), `20261211220000_inci_catalog_guides_batch5.sql` (đợt 5: 247 chất, thêm 207 chất vào danh mục), `20261211230000_inci_catalog_guides_batch6.sql` (đợt 6: 303 chất mới vào danh mục kèm hướng dẫn), `20261212030000_inci_catalog_guides_batch7.sql`, `20261212040000_inci_catalog_guides_batch8.sql`, `20261212050000_publish_hazard_block.sql`, `20261212060000_inci_catalog_guides_batch9.sql`, `20261212070000_skin_profile_research.sql` (đợt 7: 290 chất, thêm 188 chất vào danh mục), `20261212000000_skin_profiles.sql` (hồ sơ da của tài khoản), `20261212010000_skin_compatibility.sql` (chấm độ tương thích công thức theo loại da), rồi `20261212020000_profile_recipe_fit.sql` (độ phù hợp với hồ sơ da và ghi nhận của người dùng).
3. Mở tiếp `supabase/seed.sql`, dán và **Run**. Bạn sẽ có 8 công thức, 4391 nguyên liệu, 1111 cảnh báo, tất cả ở trạng thái chờ duyệt.

Cách khác, dùng Supabase CLI:

```bash
npx supabase login
npx supabase init            # giữ nguyên thư mục supabase/ đã có
npx supabase link --project-ref <mã-project>
npx supabase db push         # chạy migration
psql "<connection string>" -f supabase/seed.sql
```

### Cấu hình đăng nhập

Trong **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` khi phát triển, đổi thành địa chỉ thật sau khi triển khai.
- **Redirect URLs:** thêm `http://localhost:3000/auth/callback` và `https://<tên-miền-của-bạn>/auth/callback`.

Dịch vụ email có sẵn của Supabase chỉ dùng để thử nghiệm: giới hạn rất ít email mỗi giờ và có thể chỉ gửi tới thành viên trong tổ chức Supabase của bạn.
Trước khi mời người dùng thật, hãy cấu hình SMTP riêng trong **Authentication → Emails → SMTP Settings** (ví dụ Resend, Brevo, Amazon SES).
Bản chính thức dùng Resend với tên miền `mail.opencometic.com`; mẫu email tiếng Việt nằm ở `supabase/email-templates/` (dán vào **Authentication → Emails → Templates**: `magic-link.html` vào mẫu Magic Link, `confirm-signup.html` vào mẫu Confirm sign up).
Thư có mã số `{{ .Token }}` và liên kết. Người dùng gõ mã ngay trên trang, vì liên kết mở từ trình duyệt trong TikTok, Facebook, Zalo thì không vào được. Chưa dán mẫu mới thì thư không có mã.
Gắn SMTP riêng xong, Supabase vẫn chỉ cho gửi 30 thư mỗi giờ: tăng ở **Authentication → Rate Limits** trước khi chạy quảng cáo, cùng với mức OTP và Verify (mặc định 30 lượt mỗi 5 phút, tính chung vì máy chủ web gọi thay cho mọi khách).

### Email thông báo đơn (Resend)

Web gửi email khi gói được kích hoạt và khi yêu cầu độc quyền được báo giá, nhận tiền, gửi hàng, hoàn tất (`lib/email.ts`, bảng `email_outbox`).

1. Áp migration `20270116000000_email_outbox.sql`.
2. Tạo khoá Resend với quyền **Sending access** cho tên miền `mail.opencometic.com`, lưu vào biến môi trường của nơi chạy trang với tên `RESEND_API_KEY`.
3. Triển khai lại, rồi admin mở `/admin/premium` và bấm **Bật email thông báo**. Đổi khoá Resend thì làm lại bước này.

Chưa làm xong các bước trên thì web chạy bình thường nhưng không gửi email.

### Đăng nhập bằng Google (Gmail) và Facebook (tuỳ chọn)

Callback chung của Supabase là `https://<mã-project>.supabase.co/auth/v1/callback`.

**Google**

1. Vào <https://console.cloud.google.com> → tạo project → **Google Auth Platform** → điền tên ứng dụng, email hỗ trợ, chọn đối tượng **External**.
2. **Clients → Create client** → loại **Web application**.
   - Authorized JavaScript origins: `https://<tên-miền-của-bạn>`
   - Authorized redirect URIs: callback Supabase ở trên.
3. Sao chép Client ID và Client Secret vào Supabase **Authentication → Sign In / Providers → Google**, bật **Enable** rồi Save.
4. Trong **Audience**, bấm **Publish app** để ai cũng đăng nhập được (khi còn "Testing" chỉ người trong danh sách test mới vào được).

**Facebook**

1. Vào <https://developers.facebook.com/apps> → **Create app** → chọn trường hợp sử dụng **Authenticate and request data from users with Facebook Login**.
2. Trong **Use cases → Facebook Login → Customize**, thêm quyền `email`. Trong **Settings** của Facebook Login, điền callback Supabase vào **Valid OAuth Redirect URIs**.
3. **App settings → Basic**: sao chép App ID và App Secret vào Supabase **Authentication → Sign In / Providers → Facebook**, bật **Enable** rồi Save. Điền Privacy Policy URL (có thể dùng `https://<tên-miền-của-bạn>/about`).
4. Chuyển ứng dụng sang chế độ **Live** để người ngoài đăng nhập được.

Cuối cùng đặt biến môi trường `NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook` (ở nơi chạy trang và trong `.env.local`) rồi triển khai lại. Nút chỉ hiện với nhà cung cấp có trong biến này, nên bật nhà nào trên Supabase thì thêm nhà đó.
Người đăng nhập bằng Google hay Facebook có cùng email với tài khoản cũ sẽ được Supabase gộp vào cùng một tài khoản khi email đã xác minh.

### Công thức độc quyền (có tính phí, chỉ thành viên premium)

Chỉ thành viên có gói premium còn hạn mới gửi được yêu cầu mới (cơ sở dữ liệu tự chặn); yêu cầu đã gửi trước đó vẫn xử lý bình thường.

Thành viên vào `/exclusive`, chọn một trong ba gói rồi gửi hồ sơ da (có thể điền sẵn từ hồ sơ da đã lưu ở `/my/skin`: tài khoản thường lưu 1 hồ sơ, premium lưu tới 10, chỉ chủ tài khoản xem được):

| Gói | Dành cho | Nhận được |
|---|---|---|
| 1. Công thức | Người muốn tìm hiểu, nghiên cứu | Công thức riêng + ghi chú thiết kế, nhận trên trang |
| 2. Công thức + nguyên liệu | Người muốn tự làm | Gói 1 + bộ nguyên liệu cân sẵn (tuỳ chọn dụng cụ), giao tận nhà |
| 3. Sản phẩm | Người muốn có sản phẩm riêng | Sản phẩm làm sẵn, dán nhãn thành phần và hạn dùng, giao tận nhà |
 Ban quản trị xử lý ở `/admin/requests`:

1. **Báo giá:** nhập giá (VNĐ) và ghi chú. Thành viên thấy mã VietQR với đúng số tiền và nội dung chuyển khoản là mã yêu cầu (`OC…`).
2. **Xác nhận đã nhận tiền** khi thấy tiền vào tài khoản với đúng nội dung.
3. **Soạn công thức** bằng trình soạn thảo như bình thường, rồi **gắn** bản nháp vào yêu cầu. Công thức chuyển thành độc quyền:
   chỉ người đặt và ban quản trị xem được, giấy phép "chỉ dùng cá nhân", không phái sinh ra công khai được.
4. **Gửi duyệt**, một điều hành viên khác duyệt cảnh báo và xuất bản (quy tắc không tự xuất bản vẫn áp dụng, trừ khi trang chỉ có một quản trị viên).
5. Gói 1: viết **ghi chú thiết kế** rồi bấm **Giao**. Gói 2: ghi chú thiết kế, cân nguyên liệu, bấm **Đã gửi bộ nguyên liệu** kèm mã vận đơn, rồi **Khách đã nhận hàng**. Gói 3: làm sản phẩm, **Đã gửi sản phẩm**, rồi **Khách đã nhận hàng**.

Lưu ý: bán mỹ phẩm thành phẩm tại Việt Nam cần công bố sản phẩm mỹ phẩm và cơ sở sản xuất đạt điều kiện theo quy định hiện hành.

Tài khoản nhận tiền đặt bằng biến môi trường ở nơi chạy trang: `NEXT_PUBLIC_PAYMENT_BANK_ID` (mã ngân hàng VietQR, ví dụ `vcb`, `tcb`, `mb`),
`NEXT_PUBLIC_PAYMENT_ACCOUNT_NO`, `NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME`. Chưa đặt thì trang chỉ hiện nội dung chuyển khoản, không có mã QR.

### Công thức mở và công thức premium

| | Công thức mở | Công thức premium |
|---|---|---|
| Ai soạn | Cộng đồng đóng góp | Ban biên tập (ban quản trị chuyển bản nháp sang premium) |
| Ai xem đủ | Mọi người | Thành viên có gói premium còn hạn và ban quản trị |
| Người chưa đăng ký thấy | – | Tên, mô tả, công dụng, cách dùng, đối tượng, chống chỉ định, nhãn INCI, cảnh báo |
| Giấy phép | CC BY-SA 4.0 | Chỉ thành viên premium, không phái sinh |

Công thức premium chỉ gửi duyệt và xuất bản được khi đạt đủ 13 tiêu chuẩn (`premium_check`, cơ sở dữ liệu tự chặn):

- **Công thức:** hạn dùng ước tính; hướng dẫn bảo quản ≥ 20 ký tự; mỗi pha có nhiệt độ từ–đến; mỗi thành phần ghi vai trò; mô tả ≥ 50 ký tự.
- **Quy trình:** ≥ 5 bước, mỗi bước ≥ 25 ký tự; có danh sách dụng cụ.
- **Công dụng:** mô tả công dụng ≥ 80 ký tự; cách dùng (liều lượng, tần suất, thời điểm) ≥ 30 ký tự.
- **Đối tượng sử dụng:** mô tả đối tượng ≥ 40 ký tự; chọn loại da/tóc; ghi ai không nên dùng ≥ 30 ký tự.

Trang công thức hiện bảng tiêu chuẩn (đạt/thiếu) cho tác giả và ban quản trị. Các ô công dụng, cách dùng, đối tượng, chống chỉ định
cũng có trong trình soạn thảo cho công thức mở (không bắt buộc).

Gói premium: thành viên chọn gói ở `/premium`, chuyển khoản theo mã QR với nội dung `PR…`; ban quản trị bấm **Đã nhận tiền** ở
`/admin/premium`, thời hạn được cộng dồn vào hạn hiện tại. Giá khởi tạo (49.000đ/1 tháng, 490.000đ/12 tháng) chỉ là giá mẫu, quản trị viên sửa
ở `/admin/premium`. Hạn premium là thông tin riêng: người khác không đọc được qua API.

### Tra cứu pháp lý theo khu vực (premium)

Bảng `legal_regions` tóm tắt khung pháp lý, cơ quan quản lý, thủ tục đưa ra thị trường, ghi nhãn và quy tắc thành phần của
6 khu vực; quản trị viên sửa trực tiếp trong bảng. Hàm `legal_check(recipe_id)` đối chiếu từng chất bảo quản, chất gây dị ứng và
thành phần có giới hạn với `regulatory_limits` của khu vực (Việt Nam dùng giới hạn ASEAN). Trạng thái dữ liệu hiện tại: EU, ASEAN,
Việt Nam đã đối chiếu; Hàn Quốc một phần; Mỹ không có danh mục chất bảo quản; Trung Quốc chưa nhập giới hạn STSC (hiện “Cần đối chiếu”).
Kiểm tra tự động khi gửi duyệt vẫn chỉ áp giới hạn EU + ASEAN.

Khi đăng công thức, tác giả chọn các khu vực muốn tuân thủ (`recipes.target_regions`). Trên trang công thức, mục **Tuân thủ pháp lý**
cho người xem chọn khu vực để thấy khung pháp lý áp dụng; thành viên premium thấy thêm kết luận Đạt / Không đạt. Trang chủ lọc được theo khu vực.

### Tạo 2 tài khoản quản trị

Nên có ít nhất hai người có vai trò `admin` hoặc `moderator`, để công thức và cảnh báo luôn do người khác duyệt. Khi chỉ có một `admin`, người đó tự xuất bản được công thức của mình.

1. Mỗi người mở `/login` trên trang web, nhập email rồi gõ mã số trong thư. Tài khoản được tạo tự động, không có mật khẩu.
2. Mở `supabase/admin/bootstrap-admins.sql`, sao chép vào **SQL Editor**, thay hai email mẫu bằng email thật rồi **Run**:

```sql
select public.grant_role_by_email('admin1@example.com', 'admin');
select public.grant_role_by_email('admin2@example.com', 'admin');
```

Hàm này chỉ chạy được từ SQL Editor hoặc `psql` (gọi qua API sẽ bị từ chối) và ghi lại mỗi lần cấp quyền vào lịch sử kiểm duyệt.
Đừng commit email thật vào repo. Sau đó quản trị viên vào `/admin/thanh-vien` để cấp vai trò `moderator` cho người khác, vào `/admin/quan-tri-vien` để thêm quản trị viên.

**Tài khoản tối cao** nằm trong bảng `site_owner`, chỉ có một. Quản trị viên nào cũng cấp được quyền quản trị, chỉ tài khoản tối cao rút được, và không ai hạ hay xoá được tài khoản này. Tài khoản tối cao tự xuất bản được công thức của mình dù trang có thêm quản trị viên. Đặt hoặc chuyển người thì chạy trong SQL Editor, người đó phải đang là `admin`:

```sql
insert into public.site_owner (user_id) select id from auth.users where lower(email) = 'admin1@example.com'
on conflict (id) do update set user_id = excluded.user_id;
```

## 2. Chạy trên máy

Cần Node.js 20.9 trở lên.

```bash
cp .env.example .env.local     # điền URL và publishable key trong Supabase → Project Settings → API
npm install
npm run dev                    # mở http://localhost:3000
```

Lúc đầu trang chủ trống vì chưa có công thức nào được xuất bản. Đây là đúng thiết kế.

## 3. Quy trình duyệt lần đầu

1. Vào `/admin` → mục **Cảnh báo an toàn**. Đọc từng cảnh báo (nguy hiểm xếp trước) và bấm **Duyệt**, **Cần sửa** hoặc **Từ chối**.
   Dữ liệu mẫu do “Nhóm biên tập” tạo, nên tài khoản của bạn duyệt được.
2. Ở mục **Công thức**, cột “Cảnh báo chặn xuất bản” cho biết còn cảnh báo nào. Khi cột này báo “Không còn”, nút **Xuất bản** sẽ bật.
3. Công thức đã xuất bản hiện trên trang chủ, mở bình luận, đánh giá và “đã làm thử”.

Lưu ý: dữ liệu mẫu chưa qua kiểm nghiệm vi sinh hay độ ổn định, và giới hạn ASEAN đối chiếu theo rev.12 (2012). Nên kiểm tra bản sửa đổi mới nhất trước khi duyệt.

## 4. Triển khai

Từ 26/12/2026 trang chính thức chạy trên Nhân Hòa Vibe Hosting: xem [docs/NHAN-HOA.md](docs/NHAN-HOA.md).

### Cách khác: Vercel

1. Đẩy thư mục này lên một repo GitHub.
2. Trên <https://vercel.com>: **Add New → Project**, chọn repo. Vercel tự nhận Next.js.
3. Thêm biến môi trường: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, và `NEXT_PUBLIC_SITE_URL` (bản chính thức: `https://opencometic.com`).
4. Bấm **Deploy**. Sau đó quay lại Supabase cập nhật **Site URL** và **Redirect URLs** theo tên miền mới.

### Tên miền riêng khi chạy trên Vercel

1. Vercel → Project → **Settings → Domains**: thêm `opencometic.com` và `www.opencometic.com`, chọn chuyển `www` về `opencometic.com`.
2. Ở nơi quản lý DNS của tên miền, tạo đúng các bản ghi Vercel hiển thị (thường là bản ghi `A` cho `@` và `CNAME` cho `www` trỏ về Vercel). Vercel tự cấp chứng chỉ HTTPS khi DNS đã trỏ đúng.
3. Vercel → **Settings → Environment Variables**: đặt `NEXT_PUBLIC_SITE_URL=https://opencometic.com` cho Production rồi **Redeploy** (biến `NEXT_PUBLIC_*` được gắn lúc build).
4. Supabase → **Authentication → URL Configuration**: Site URL `https://opencometic.com`, thêm Redirect URL `https://opencometic.com/auth/callback`.
5. Nếu bật Google/Facebook: thêm `https://opencometic.com` vào Authorized JavaScript origins (Google) và App Domains (Facebook). Callback vẫn là địa chỉ `supabase.co`, không đổi.

Khi `NEXT_PUBLIC_SITE_URL` là tên miền riêng, bản production tự chuyển (308) mọi truy cập vào địa chỉ `*.vercel.app` sang tên miền đó, giữ nguyên đường dẫn.

Gói Free của Supabase tạm dừng project sau khoảng một tuần không có truy cập; vào dashboard để bật lại, hoặc nâng gói khi có người dùng thường xuyên.

## 5. Cập nhật dữ liệu mẫu

Bộ dữ liệu gốc nằm trong thư mục `data/` (schema, JSON, CSV, JSON Schema, script kiểm tra). Khi dữ liệu thay đổi:

```bash
python3 data/tools/build_seed.py data data/schema/      # kiểm tra và sinh lại JSON/CSV (cần pip install jsonschema)
npm run seed:sql                                                                                           # sinh lại supabase/seed.sql
```

`seed.sql` chạy lại được nhiều lần: bản ghi đã có được giữ nguyên, riêng thành phần công thức được nạp lại.
Seed không bao giờ đưa công thức vào thẳng trạng thái `published`.

Phân tích bảng thành phần và quản lý link mua hàng bằng Python: xem [python/README.md](python/README.md).

## 6. Kiểm thử

```bash
# Cần một CSDL PostgreSQL 15+ TRỐNG (không phải dự án Supabase thật)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/oc_test scripts/test-db.sh
```

Script chạy toàn bộ migration, nạp seed hai lần (kiểm tra chạy lại được), rồi chạy `supabase/tests/*.test.sql`:
hơn 110 kiểm thử cho chặn xuất bản, cấm tự duyệt, RLS của khách/thành viên/điều hành viên, cộng đồng, đánh giá nguyên liệu và soạn công thức.
GitHub Actions (`.github/workflows/ci.yml`) chạy kiểm thử này cùng kiểm tra kiểu, ESLint, build và kiểm tra bộ dữ liệu ở mỗi lần push và pull request.

## 7. Việc nên làm tiếp

Xem đầy đủ trong [docs/ROADMAP.md](docs/ROADMAP.md). Một số việc gần nhất:

- Trang quản lý thư viện nguyên liệu và giới hạn pháp lý cho quản trị viên (hiện sửa qua Supabase Table Editor); thành viên đề xuất nguyên liệu mới.
- Chống spam: giới hạn tần suất bình luận, CAPTCHA khi đăng ký (Supabase hỗ trợ hCaptcha/Turnstile).
