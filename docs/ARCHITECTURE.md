# Kiến trúc OpenCosmetic

Tài liệu này mô tả hệ thống **như đang có trong repo** (phiên bản 0.2, tháng 12/2026) và các nguyên tắc thiết kế mà mọi tính năng sau phải giữ.
Lộ trình phát triển nằm ở [ROADMAP.md](ROADMAP.md).

## 1. Mục tiêu sản phẩm

Một cộng đồng nguồn mở nơi mọi người **xem, tải về và tự làm** công thức mỹ phẩm, trong đó:

1. Công thức đủ chi tiết để làm lại được: phần trăm, gam theo mẻ, pha, nhiệt độ, các bước, dụng cụ, nhãn INCI.
2. **An toàn đi trước:** cảnh báo an toàn do điều hành viên kiểm duyệt, và công thức không thể xuất bản khi còn rủi ro nghiêm trọng chưa được xem xét.
3. **Mở thật sự:** nội dung theo CC BY-SA 4.0, ai cũng sao chép và phái sinh được.
4. Cộng đồng góp sức: chia sẻ và đánh giá công thức lẫn nguyên liệu, bình luận, ghi lại mẻ đã làm thử, đề xuất cảnh báo, đăng công thức.

## 2. Nguyên tắc thiết kế

| # | Nguyên tắc | Hệ quả kỹ thuật |
|---|---|---|
| N1 | Quy tắc an toàn phải do **cơ sở dữ liệu** thi hành, không chỉ giao diện | Trigger, hàm `security definer`, Row Level Security. Giao diện chỉ phản ánh lại |
| N2 | Không có đường tự động duyệt | Mọi cảnh báo mới vào `pending_review`; người tạo không tự duyệt; tác giả không tự duyệt cảnh báo hay tự xuất bản công thức của mình (trừ quản trị viên duy nhất, xem `is_sole_admin`); sửa nội dung thì duyệt lại |
| N2b | Bản đã xuất bản là bất biến | Không sửa trực tiếp; thay đổi đi qua bản sao (`fork_recipe`): phiên bản mới của tác giả thay bản cũ khi được duyệt, bản cũ chuyển `archived` |
| N3 | Không giấu rủi ro | Cảnh báo “Nguy hiểm” chờ duyệt vẫn hiển thị kèm nhãn |
| N4 | Mọi thay đổi trạng thái đều truy vết được | Bảng `moderation_events` |
| N5 | Dữ liệu là nguồn mở, ứng dụng là một cách hiển thị | Bộ dữ liệu gốc trong `data/`, tải từng công thức dạng CSV |
| N6 | Chi phí vận hành gần bằng 0 giai đoạn đầu | Vercel + Supabase gói miễn phí, không có máy chủ riêng |
| N7 | Tiếng Việt trước | Nội dung `*_vi`, giao diện tiếng Việt; tiếng Anh là trường phụ |

## 3. Tổng quan hệ thống

```
           Trình duyệt
               │  HTML (Server Components), form (Server Actions)
               ▼
┌──────────────────────────────┐        ┌───────────────────────────────┐
│ Next.js 16 trên Vercel        │        │ Supabase                      │
│ ─ proxy.ts: làm mới phiên     │  HTTPS │ ─ Auth: đăng nhập qua email   │
│ ─ app/: trang + server actions├───────►│ ─ PostgREST: API từ bảng/hàm  │
│ ─ app/api/: tải CSV           │ (khóa  │ ─ PostgreSQL 15+:             │
│ ─ lib/: truy vấn, định dạng   │ công   │     bảng, RLS, trigger,       │
└──────────────────────────────┘  khai + │     hàm kiểm duyệt/kiểm tra   │
                                   JWT)  └───────────────────────────────┘
                                                      ▲
                     data/ (JSON gốc) ── scripts/generate_seed_sql.py ── supabase/seed.sql
```

- Ứng dụng chỉ dùng **khóa công khai** (publishable/anon) cộng JWT của người dùng. Không có service key trong mã nguồn hay trên Vercel.
  Vì vậy mọi quyền đều do RLS quyết định: một lỗ hổng ở giao diện không thể vượt qua quy tắc của cơ sở dữ liệu.
- Server Components gọi Supabase trực tiếp từ server; trình duyệt không giữ khóa nào ngoài cookie phiên.

## 4. Cấu trúc thư mục

```
app/                          Next.js App Router
  page.tsx                    Trang chủ: danh sách, tìm kiếm, lọc
  recipes/[slug]/page.tsx     Trang công thức + cộng đồng + khung kiểm tra (bản nháp)
  recipes/[slug]/actions.ts   Bình luận, đánh giá, đã làm thử, đề xuất cảnh báo
  recipes/[slug]/print/       Bản in / PDF
  recipes/[slug]/edit/        Sửa công thức
  recipes/new/                Đăng công thức
  recipes/editor-actions.ts   Lưu công thức, đổi trạng thái
  my/                         Công thức của tôi
  admin/                      Kiểm duyệt: cảnh báo, công thức, lịch sử, vai trò
  api/recipes/                Lọc công thức (JSON); [slug]/csv/ tải bảng thành phần
  api/ingredients/top/        Top 10 nguyên liệu (JSON)
  login/, auth/               Đăng nhập bằng liên kết email, callback, đăng xuất
  about/                      Giới thiệu, giấy phép, miễn trừ
components/                   RecipeEditor (client), Warnings
lib/
  supabase/                   Client phía server, biến môi trường
  recipes.ts                  Đọc công thức đầy đủ
  editor.ts, editor-data.ts   Kiểu dữ liệu và chuyển đổi cho form soạn
  labels.ts                   Nhãn tiếng Việt cho các giá trị enum
proxy.ts                      Làm mới phiên Supabase ở mỗi request
supabase/migrations/          Lược đồ cơ sở dữ liệu (chạy theo thứ tự tên file)
supabase/seed.sql             Dữ liệu mẫu, sinh tự động
supabase/tests/               Kiểm thử SQL (auth giả lập cho PostgreSQL thường)
scripts/test-db.sh            Chạy migration + seed + kiểm thử
.github/workflows/ci.yml      CI
scripts/generate_seed_sql.py  data/json/seed_all.json → seed.sql
data/                         Bộ dữ liệu gốc v1.1: SCHEMA.md, JSON, CSV, JSON Schema, build_seed.py
docs/                         Tài liệu kiến trúc và lộ trình
```

## 5. Mô hình dữ liệu

Chi tiết từng trường: [data/SCHEMA.md](../data/SCHEMA.md). Dưới đây là cách ánh xạ sang PostgreSQL.

```
auth.users 1─1 profiles (role: member | moderator | admin)

sources ──(source_ids[])── ingredients ──< regulatory_limits (EU, ASEAN…)
                                │
recipes ──< recipe_phases ──< recipe_items >──┘
   │ ├──< recipe_steps
   │ ├──< recipe_equipment >── equipment
   │ └──< recipe_tags >── tags
   │
   ├──< comments      (profiles)
   ├──< ratings       (profiles, 1 lượt / người / công thức)
   └──< recipe_makes  (profiles, “đã làm thử”)

safety_warnings: scope = global | ingredient | recipe, target_id → id tương ứng
moderation_events: entity_type = recipe | warning | ingredient | comment
recipe_stats (view, security_invoker): điểm trung bình, số đánh giá, số lần làm thử, số bình luận
```

| Nhóm | Bảng | Ai ghi |
|---|---|---|
| Tham chiếu | `sources`, `ingredients`, `regulatory_limits`, `equipment`, `tags` | Admin |
| Nội dung | `recipes` + 5 bảng con | Tác giả (bản nháp), điều hành viên |
| An toàn | `safety_warnings`, `moderation_events` | Thành viên đề xuất; điều hành viên duyệt; sự kiện chỉ ghi qua hàm |
| Cộng đồng | `comments`, `ratings`, `recipe_makes` | Mỗi người quản lý bản ghi của mình; điều hành viên ẩn bình luận |
| Người dùng | `profiles` | Tự sửa tên; chỉ admin đổi vai trò |

Khóa chính của nội dung là chuỗi có tiền tố (`rcp_`, `ing_`, `wrn_`) để khớp với bộ dữ liệu gốc và ổn định khi xuất/nhập.

### Trường tự sinh của công thức

`inci_label`, `allergen_flags`, `is_vegan`, `requires_heating`, `preservative_system`, `requires_allergen_labelling`, `search_text` và các tag `vegan`, `nut_free`, `fragrance_free`
được tính bởi `refresh_recipe_derived()` mỗi lần lưu, cho kết quả trùng với `data/tools/build_seed.py`.

### Lọc nhanh và thống kê

`recipe_facets` giữ một dòng cho mỗi công thức đang xuất bản, đủ mọi trường để lọc và xếp ở trang chủ. `ingredient_usage_counts` giữ số công thức mở dùng mỗi nguyên liệu. Cả hai do trigger cập nhật, không ai ghi tay.

Không đánh chỉ mục mảng trên `recipes`: RLS ở đó phụ thuộc người xem và phép `@>` không leakproof, nên với khách và thành viên Postgres luôn bỏ qua chỉ mục GIN. `recipe_facets` chỉ chứa dữ liệu công khai (công thức Pro để trống `ingredient_ids`) nên RLS là `true` và chỉ mục dùng được.

| Chỉ mục | Phục vụ | Vì sao |
|---|---|---|
| `recipe_facets_arrays_idx` GIN (`skin_types`, `target_regions`, `tags`, `ingredient_ids`) | Lọc kết hợp nhiều mảng | Một chỉ mục trả lời mọi tổ hợp cột |
| `recipe_facets_category_idx` (`is_pro`, `category`, `difficulty`, `title_vi`, `recipe_id`) | Chọn nhóm và độ khó | Cột so bằng đứng trước, cột xếp đứng sau |
| `recipe_facets_title_idx` (`is_pro`, `title_vi`, `recipe_id`) | Duyệt theo tên | Đọc đúng trang đầu, không xếp lại |
| `recipe_facets_rating_idx` (`is_pro`, `rating_avg`, `rating_count`, `title_vi`, `recipe_id`) | Xếp theo ★, hạng công thức | Cùng thứ tự với câu lệnh |
| `ingredient_usage_counts_top_idx` (`recipe_count desc`, `ingredient_id`) | Top nguyên liệu | Đọc 10 dòng đầu |
| `ingredients_functions_idx` GIN (`functions`) | Lọc nguyên liệu theo chức năng | Tìm phần tử trong mảng |

`search_recipes(...)` (`security invoker`) lọc, xếp, phân trang và đếm tổng trong một lần gọi, trả `{ total_count, items }`. Trang chủ và `GET /api/recipes` cùng gọi hàm này qua `searchRecipes()` trong `lib/api/recipes.service.ts`. Điểm hợp da tính lúc gọi, khoảng 0,25 ms mỗi công thức; khi thư viện vượt vài nghìn công thức thì nên lưu sẵn điểm vào `recipe_facets`.

`mv_top_ingredients` (materialized view) giữ Top 10 nguyên liệu. Trigger chạy lúc kết thúc giao dịch, so với số đếm hiện tại và chỉ làm mới khi mười dòng đầu thật sự đổi. Luôn đọc kèm `order by rank`.

Chi tiết công thức Pro (`recipe_phases`, `recipe_items`, `recipe_steps`, `recipe_equipment`) chỉ mở cho người có `profiles.premium_until` còn hạn, ban điều hành và tác giả. Không có bảng gói riêng: `premium_orders` là lịch sử mua, `premium_until` là hạn hiện tại. Còn hạn gói nào thì `create_premium_order` không cho mua thêm gói đó (còn Pro vẫn lên được Business); hết hạn mới mua tiếp được.

`ingredient_facts` (view) gom tên INCI, tên Việt, chức năng, liều tối đa, khoảng pH và giá tham khảo. Dựng lại bảng lọc khi cần: `select public.refresh_recipe_facets(array(select id from public.recipes));`. Lệnh ghi khi đã tắt trigger phải tự gọi hàm này.

## 6. Vòng đời và kiểm duyệt

### Công thức

```
            save_recipe()                 set_recipe_status('pending_review')
  (mới) ───────────────► draft ─────────────────────────────────► pending_review
                          ▲  ▲   ⓐ validate_recipe() không còn lỗi       │
            sửa (tác giả) │  │   ⓑ tự thêm cảnh báo bảo quản nếu có nước  │ điều hành viên
                          │  └─────────── rút về nháp (tác giả) ─────────┤
                     rejected ◄──────────────── từ chối ─────────────────┤
                                                                         ▼
     archived ◄── lưu trữ ── published ◄── ⓒ recipe_publish_blockers() rỗng, ⓓ đạt pháp lý
                                │
                                └── điều hành viên sửa → version + 1, về pending_review
```

- ⓐ `validate_recipe()`: tổng 100%, có nước thì có chất bảo quản và pH, chất bảo quản axit cần pH ≤ 5,5,
  giới hạn EU/ASEAN theo loại sản phẩm, nguyên liệu pha nguội, nguyên liệu tùy chọn cần nước vừa đủ, pha trống, thiếu bước.
- ⓑ Công thức có nước luôn có một cảnh báo `danger/preservation` cần duyệt.
- ⓒ Trigger `recipes_guard` chặn `published` khi còn cảnh báo `danger` (gắn với công thức hoặc nguyên liệu của nó) ở `pending_review` hoặc `needs_changes`.
- ⓓ Pháp lý theo khu vực, bắt buộc với mọi công thức (mở, Pro, độc quyền):

| Kết luận (`recipe_legal_states`) | Khi nào | Gửi duyệt | Đăng |
|---|---|---|---|
| `none` | Chưa chọn khu vực | Chặn | Chặn |
| `fail` | Có chất vượt giới hạn của khu vực đã chọn, kể cả mức riêng cho dưỡng thể (`max_pct_body`) và môi (`max_pct_lip`) | Chặn | Chặn |
| `review` | Máy không tự kết luận được: Mỹ, Trung Quốc, Hàn Quốc; chất chưa có dữ liệu; dạng xịt hoặc bột có chất `no_inhalation` | Được | Điều hành viên xác nhận (`confirm_recipe_legal`) |
| `pass` | Mọi khu vực đã chọn đều đạt | Được | Được |

  EU và ASEAN luôn được xét dù tác giả chọn khu vực nào. Lời xác nhận lưu ở `recipe_legal_checks` kèm dấu vân tay (thành phần, tỷ lệ, loại sản phẩm, khu vực); công thức đổi thì phải xác nhận lại.
  Công thức đã đăng từ trước không bị gỡ, trang kiểm duyệt lọc ra bản chưa có khu vực và ghi hộ những khu vực đang đạt (`fill_recipe_regions`).

### Cảnh báo an toàn

```
 tạo (bất kỳ ai) ──► pending_review ──► approved
                          │   ▲  └────► needs_changes ──(người tạo sửa)──► pending_review
                          │   └──────── sửa nội dung bản đã duyệt
                          └───────────► rejected
```

Hàm `review_warning()` dùng cho trang quản trị; trigger `safety_warnings_guard` thi hành cùng quy tắc kể cả khi sửa trực tiếp.

## 7. Phân quyền (RLS)

| Hành động | Khách | member | moderator | admin |
|---|:-:|:-:|:-:|:-:|
| Xem, tải công thức đã xuất bản | ✓ | ✓ | ✓ | ✓ |
| Bình luận, đánh giá, đã làm thử | | ✓ | ✓ | ✓ |
| Đề xuất cảnh báo | | ✓ | ✓ | ✓ |
| Tạo / sửa công thức nháp của mình, gửi duyệt | | ✓ | ✓ | ✓ |
| Xem bản nháp người khác, lịch sử kiểm duyệt | | | ✓ | ✓ |
| Duyệt cảnh báo (trừ cảnh báo của chính mình) | | | ✓ | ✓ |
| Xuất bản / từ chối / lưu trữ công thức, ẩn bình luận | | | ✓ | ✓ |
| Sửa dữ liệu tham chiếu, đổi vai trò | | | | ✓ |

## 8. API và định dạng mở

| Đường dẫn | Nội dung |
|---|---|
| `GET /api/recipes` | Lọc, tìm, xếp, phân trang công thức đang đăng; chỉ trả các trường của thẻ |
| `GET /api/ingredients/top` | 10 nguyên liệu có nhiều công thức dùng nhất, lưu đệm 2 giờ |
| `GET /api/recipes/{slug}/csv?batch=50` | Bảng thành phần theo pha kèm gam, mở được bằng Excel |
| Supabase REST (`/rest/v1/...`) | Dùng được trực tiếp với khóa công khai, chịu cùng RLS |

Hai API JSON chia ba lớp trong `lib/api/`: `route.ts` chỉ khai đường dẫn, `*.controller.ts` đọc tham số và bắt lỗi, `*.service.ts` đọc dữ liệu.

`GET /api/recipes` nhận `category`, `skinType` (công thức đạt từ 50 điểm hợp da, kèm `skinFit` trong từng thẻ), `region`, `difficulty`, `tags` (cách nhau bằng dấu phẩy, phải có đủ mọi tag), `isPro` (`true` hoặc `false`), `search`,
`sort` (`name`, `rating` hoặc `fit`; bỏ trống thì theo độ hợp da khi có `skinType`, còn lại theo tên), `page` (từ 1), `limit` (mặc định 12, tối đa 48). Trả `{ items, page, limit, total, totalPages }`.
Lỗi luôn có dạng `{ error: { code, message, fields? } }`: 400 `INVALID_QUERY` kèm từng tham số sai, 500 `INTERNAL` (chi tiết chỉ nằm trong nhật ký máy chủ).

Bộ đệm Top 10 nằm trong bộ đệm dùng chung của Next.js. Server action nào thêm, sửa, đăng, gỡ hoặc xoá công thức thì gọi `invalidateTopIngredients()`.

## 9. Bảo mật và vận hành

- Không có bí mật trong repo. `.env.local` chỉ chứa URL và khóa công khai.
- Hàm `security definer` đều đặt `search_path = ''` và tự kiểm tra quyền ở đầu hàm.
- Đăng nhập không mật khẩu (magic link, PKCE). Cần SMTP riêng trước khi mở cho người dùng thật.
- Sao lưu: Supabase gói miễn phí không có sao lưu theo thời điểm; `pg_dump` định kỳ là phương án tạm.
- Đo hành vi: `components/UxRecorder.tsx` đếm trên trình duyệt (`lib/ux-record.ts`), gửi về `/api/ux`, cộng dồn vào `ux_counts` qua `note_ux()`.
  Bảng chỉ có ngày, trang, loại máy, sự kiện và số đếm nên không lần ra được ai. `/admin/hanh-vi` đọc `ux_stats()` rồi `lib/ux-insight.ts` xếp hạng nút thắt.
  Thêm sự kiện mới: khai ở `lib/ux-events.ts` và trong migration. Thêm hay sửa việc chính cần theo dõi: `lib/ux-goals.ts`. Kiểm bằng `node scripts/check-ux.mts`.
- Lượt mở trang quản trị đếm riêng ở `admin_page_opens` (`/api/admin-open`, `note_admin_open()`), chỉ có ngày, trang và số lượt. Dùng để xếp lại thứ tự trong `lib/admin-nav.ts`.

## 10. Kiểm thử hiện có

- `scripts/test-db.sh` chạy migration + seed trên PostgreSQL thường với `auth` giả lập (`supabase/tests/00_stub_auth.sql`),
  rồi chạy `supabase/tests/*.test.sql`: chặn xuất bản, cấm tự duyệt, RLS cho khách/thành viên/điều hành viên, cộng đồng, soạn công thức, trường tự sinh khớp `build_seed.py`.
- GitHub Actions chạy kiểm thử này, kiểm tra kiểu, build Next.js, `build_seed.py` và kiểm tra `seed.sql` khớp dữ liệu gốc.
- Chưa có kiểm thử giao diện tự động (Playwright) và chưa có kiểm thử chạy với dự án Supabase thật.

## 11. Quyết định đã chọn

| Quyết định | Lý do | Cân nhắc lại khi |
|---|---|---|
| Supabase thay vì tự dựng backend | Có sẵn Postgres, Auth, RLS, gói miễn phí | Cần xử lý nặng phía server hoặc chi phí tăng |
| Tự làm cộng đồng trên trang công thức, chưa dùng Discourse | Gắn chặt với công thức và quy trình duyệt | Cần diễn đàn chủ đề tự do |
| Quy tắc an toàn trong SQL | Không thể bị vượt qua từ giao diện hay API | — |
| Cảnh báo `rejected` không chặn xuất bản | Tránh một đề xuất sai khóa công thức mãi mãi | Có nhu cầu kháng nghị |
| Mã nguồn MIT, nội dung CC BY-SA 4.0 | Dễ dùng lại mã; nội dung phái sinh phải mở | — |
