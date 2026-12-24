# OpenCosmetic – Schema dữ liệu v1.1.0

Tài liệu mô tả cấu trúc dữ liệu cho bản ra mắt đầu tiên: **công thức mỹ phẩm mở** để người dùng xem, tải về và tự làm, cùng **cảnh báo an toàn do quản trị viên kiểm duyệt**.

Dữ liệu ở dạng JSON (nguồn chính) và CSV (để xem bằng Excel/Google Sheets). Schema được viết trung lập với công nghệ, nên chuyển sang PostgreSQL, MongoDB hay SQLite đều được. Bản này chưa chọn stack.

## 1. Sơ đồ quan hệ

```
users ──< user_roles >── roles
users ──< recipes (author_id)
recipes ──< recipe_phases ──< recipe_items >── ingredients ──< regulatory_limits
recipes ──< recipe_steps
recipes >──< equipment            (recipe_equipment)
safety_warnings ── scope: global | ingredient | recipe
safety_warnings / recipes ──< moderation_events (lịch sử duyệt)
sources ──< (ingredients, recipes, warnings, regulatory_limits).source_ids
```

Trong JSON, `phases`, `items` và `steps` được lồng trong recipe cho dễ đọc. Khi đưa vào cơ sở dữ liệu quan hệ thì tách thành các bảng `recipe_phases`, `recipe_items`, `recipe_steps` (bản CSV đã tách sẵn).

## 2. Các thực thể

### 2.1 `ingredients` – Nguyên liệu
| Trường | Kiểu | Ghi chú |
|---|---|---|
| id | string | `ing_*` |
| name_vi / name_en | string | Tên thông dụng |
| inci_name | string | Tên INCI chuẩn, đối chiếu với CosIng |
| is_blend | bool | `true` nếu là hỗn hợp thương mại (vd. BTMS-50) |
| inci_components | string[] | Các INCI thành phần, dùng để ghi nhãn |
| functions | enum[] | solvent, humectant, thickener, emollient, butter, wax, antioxidant, emulsifier, co_emulsifier, conditioning, preservative, preservative_booster, ph_adjuster, active, surfactant, exfoliant, fragrance, botanical_extract, colorant |
| phase_hint | enum | water, oil, cool_down, solid |
| typical_use_pct | {min,max} \| null | Khoảng dùng thông thường (không phải giới hạn pháp lý) |
| allergens | string[] | vd. `tree_nut`, `linalool` |
| status | enum | draft, pending_review, approved, rejected |
| origin | enum | plant, animal, mineral, synthetic, fermented, plant_derived_modified, plant_or_synthetic |
| is_vegan | bool | `false` nếu có nguồn gốc động vật |
| source_ids | string[] | Tham chiếu `sources` |

### 2.2 `regulatory_limits` – Giới hạn pháp lý
| Trường | Kiểu | Ghi chú |
|---|---|---|
| ingredient_id | string | |
| jurisdiction | enum | EU, ASEAN, VN, US… |
| ref | string | Số mục trong phụ lục, vd. `Annex V/29` |
| product_type | enum | all, leave_on, rinse_off |
| max_pct | number | Nồng độ tối đa trong sản phẩm hoàn chỉnh |
| basis | enum | `as_is` hoặc `as_acid` (tính theo dạng axit) |
| acid_factor | number | Hệ số quy đổi muối → axit (vd. natri benzoat → axit benzoic = 0,847) |
| conditions | string \| null | Điều kiện, cảnh báo bắt buộc |
| max_pct_body, max_pct_lip | number \| null | Chỉ có trong CSDL: mức riêng cho sản phẩm dưỡng thể, sản phẩm môi lưu trên da; 0 là không được dùng |
| no_inhalation | boolean | Chỉ có trong CSDL: không dùng cho sản phẩm có thể hít vào phổi |

Ứng dụng phải **tự động chặn** công thức vượt `max_pct × 1/acid_factor`.

### 2.3 `equipment` – Dụng cụ
`id, name_vi, name_en, category (measuring|container|heating|mixing|safety|hygiene|packaging), note`

### 2.4 `recipes` – Công thức
| Trường | Kiểu | Ghi chú |
|---|---|---|
| id, slug | string | slug dùng cho URL |
| title_vi / title_en | string | |
| category | enum | lip_care, body_care, skin_care, hair_care… |
| product_type | enum | leave_on, rinse_off (quyết định giới hạn áp dụng) |
| contains_water | bool | `true` thì bắt buộc có chất bảo quản và pH mục tiêu |
| difficulty | enum | beginner, intermediate, advanced |
| default_batch_g | number | Mẻ mặc định; ứng dụng quy đổi % sang gam theo khối lượng người dùng nhập |
| target_ph | {min,max} \| null | |
| estimated_shelf_life_months | number | Ước tính khi bảo quản đúng cách, chưa qua kiểm nghiệm |
| phases[] | object | `code` (A, B, C…), `name_vi`, `temperature_c {min,max}`, `items[]` |
| phases[].items[] | object | `ingredient_id`, `percentage`, `is_qs` (q.s., vừa đủ), `is_optional`, `note` |
| steps[] | string[] | Các bước theo thứ tự |
| equipment_ids | string[] | |
| license | string | Mặc định `CC-BY-SA-4.0` |
| author_id, version | | Mỗi lần sửa thì tăng version |
| status | enum | draft, pending_review, published, rejected, archived |
| reviewed_by / reviewed_at | | Người duyệt |
| skin_types | enum[] | all, dry, normal, oily, combination, sensitive, hair_all |
| active_time_min | int | Thời gian thao tác ước tính |
| cost_tier | enum | low, medium, high (tương đối, chưa có giá thật) |
| storage_vi | string | Hướng dẫn bảo quản |
| *Trường tự sinh (không nhập tay):* | | |
| inci_label | string[] | Danh sách INCI để in nhãn: >1% giảm dần, ≤1% sau, chất chỉnh pH cuối. Thứ tự thành phần trong hỗn hợp là gần đúng |
| allergen_flags | string[] | Gộp từ nguyên liệu |
| is_vegan, requires_heating | bool | |
| preservative_system | string[] | INCI của chất bảo quản và chất tăng cường |
| requires_allergen_labelling | bool | Theo ngưỡng 2023/1545 (ước tính thận trọng) |
| search_text | string | Chuỗi chữ thường cho tìm kiếm toàn văn |
| publish_blockers | string[] | Các cảnh báo `danger` liên quan chưa được duyệt; phải rỗng mới được `published` |

**Quy tắc kiểm tra (đã có trong `tools/build_seed.py`):**
1. Tổng phần trăm phải bằng 100%. Nước là thành phần q.s., tức phần còn lại; axit citric q.s. có giá trị 0%.
2. `contains_water = true` thì bắt buộc có ít nhất một nguyên liệu có function `preservative` và có `target_ph`.
3. Dùng natri benzoat hoặc kali sorbat thì `target_ph.max` không được vượt 5,5.
4. Mọi nguyên liệu phải nằm trong giới hạn `regulatory_limits` tương ứng với `product_type`, cho **cả EU và ASEAN**.
5. Nguyên liệu `cool_down` không được nằm trong pha đun ≥ 60 °C.
6. Nguyên liệu tùy chọn chỉ được phép khi có nước q.s. để bù.
7. Công thức có nước phải có ít nhất một cảnh báo `danger` thuộc loại `preservation`.
8. Tag phải thuộc bảng `tags`. Các tag `vegan`, `nut_free`, `fragrance_free` được gắn tự động.
9. Liều dùng ngoài `typical_use_pct` thì được ghi chú (NOTICE), không chặn.

### 2.5 `safety_warnings` – Cảnh báo an toàn (bắt buộc kiểm duyệt)
| Trường | Kiểu | Ghi chú |
|---|---|---|
| scope | enum | global, ingredient, recipe |
| target_id | string \| null | id nguyên liệu hoặc công thức; `null` khi scope là global |
| severity | enum | info, warning, danger |
| category | enum | allergy, hygiene, process, legal, dosage, handling, preservation, storage, usage, misconception |
| text_vi | string | |
| status | enum | **pending_review** (mặc định), approved, rejected, needs_changes |
| created_by, reviewed_by, reviewed_at, review_note | | |

**Quy tắc kiểm duyệt:**
- Mọi cảnh báo mới, kể cả cảnh báo trong dữ liệu mẫu, đều ở trạng thái `pending_review`. Không có đường tự động duyệt.
- Chỉ vai trò có quyền `warning.review` (moderator, admin) mới được chuyển trạng thái. Người tạo không được tự duyệt cảnh báo của mình.
- Mỗi lần chuyển trạng thái ghi một bản ghi `moderation_events`.
- Đề xuất: một công thức chỉ chuyển sang `published` khi toàn bộ cảnh báo `danger` gắn với nó đã `approved`.
- Giao diện chỉ hiện cảnh báo `approved`. Riêng cảnh báo `danger` đang chờ duyệt vẫn nên hiện kèm nhãn "Đang chờ kiểm duyệt", để không giấu rủi ro nghiêm trọng (quản trị viên quyết định).

### 2.6 `moderation_events` – Lịch sử kiểm duyệt
`id, entity_type (recipe|warning|ingredient|comment), entity_id, from_status, to_status, actor_id, note, created_at`

### 2.7 `users`, `roles`
- `users`: `id, username, display_name, email, role_ids[], is_system, created_at`. Mật khẩu không bao giờ nằm trong seed.
- `roles`: `member` (đọc, tải, tạo nháp, đề xuất cảnh báo, bình luận), `moderator` (duyệt công thức/cảnh báo, kiểm soát bình luận), `admin` (toàn quyền).

### 2.8 `tags` – Phân loại cho bộ lọc
`id, label_vi, group (format|area|level|safety|process|diet|allergy)`

### 2.9 `sources` – Nguồn tham khảo
`id, title, publisher, url, type (regulation|database|safety_assessment|editorial), accessed, note`

## 3. JSON Schema
Thư mục `schema/` chứa `ingredient`, `recipe` và `safety_warning` theo JSON Schema 2020-12. Schema tự chặn các trường hợp sau:
- cảnh báo `approved` mà thiếu người duyệt, hoặc do tài khoản biên tập tự duyệt;
- công thức `published` mà `publish_blockers` chưa rỗng;
- công thức có nước mà thiếu pH mục tiêu hoặc thiếu chất bảo quản.

Backend nào cũng dùng lại được các schema này.

## 4. Mở rộng cho các bản sau (chưa có trong seed)
`comments`, `ratings`, `favorites`, `recipe_forks` (người dùng phái sinh công thức theo CC-BY-SA), `batch_logs` (nhật ký mẻ làm của người dùng), `ingredient_suppliers`.
