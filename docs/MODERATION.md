# Kiểm duyệt công thức hai lớp

1. Tác giả bấm “Gửi duyệt”: `set_recipe_status(id, 'pending_review')`.
2. **Lớp 1, máy quét.** `validate_recipe_submission()` chặn công thức chưa đạt. Đạt thì `recipe_safety_audit()` ghi ngay báo cáo vào `recipes.safety_audit_log`.
   Trong vòng một giờ, `python/auto_audit_recipe.py` quét lại và thêm phần phối hợp chất.
3. **Lớp 2, người duyệt.** Điều hành viên hoặc quản trị viên xem báo cáo ở `/admin/recipes` rồi đăng hoặc trả về.
4. Mỗi lần đổi trạng thái có một dòng trong `recipe_reviews_history`.

## Trạng thái

| Tên hay dùng | `recipes.status` | Ai xem được |
| --- | --- | --- |
| DRAFT | `draft` | Tác giả, ban điều hành |
| PENDING_REVIEW | `pending_review` | Tác giả, ban điều hành |
| APPROVED | `published` | Mọi người (phần tỷ lệ của công thức Pro cần gói Pro) |
| REJECTED | `rejected` | Tác giả, ban điều hành |
| | `archived` | Mọi người nếu từng đăng, vì link cũ vẫn phải mở được |

Bảng `recipes` không cấp quyền INSERT, UPDATE cho ai qua API: mọi thay đổi đi qua hàm. `set_recipe_status()` chỉ cho điều hành viên và quản trị viên chuyển sang
`published` hoặc `rejected`; trigger `guard_recipe` kiểm lại, và không cho tự duyệt bài của mình khi có từ hai quản trị viên.

## Kiểm tra khi gửi

`select validate_recipe_submission('rcp_...')` trả về `ok`, `total_pct`, `has_water`, `preservatives`, `allergens`, `errors`, `notices`. Bắt buộc:

- tổng tỷ lệ bằng 100% (chấp nhận sai số làm tròn 0,001);
- có nước (`contains_water`) thì phải có chất bảo quản phủ cả vi khuẩn lẫn nấm, đủ liều, và ghi pH;
- không chất nào vượt giới hạn EU, ASEAN hoặc khu vực tác giả chọn.

Chất gây dị ứng lấy từ `ingredients.allergens`, ghi vào `recipes.allergen_flags`.

## Báo cáo `safety_audit_log`

```json
{
  "engine": "python", "scanned_at": "...", "fingerprint": "...",
  "level": "yellow",
  "compliant_regions": ["VN", "ASEAN"],
  "regions": [{"code": "EU", "state": "review"}],
  "checks": {"total_pct": 100, "has_water": true, "preservatives": ["Phenoxyethanol"], "allergens": []},
  "findings": [{"level": "yellow", "code": "not_listed", "regions": ["EU"], "name": "...", "message": "..."}]
}
```

- **Đỏ:** `over_limit`, `banned`, `total`, `no_preservative`, và phối hợp chất bị cấm.
- **Vàng:** `inhalation`, `not_listed`, `unverified`, `custom_ingredient`, `region_unverified`, và phối hợp chất cần xem lại.
- `compliant_regions` chỉ có khu vực máy tự kết luận được là đạt giới hạn thành phần. Không thay cho hồ sơ công bố.
- Báo cáo không ghi tỷ lệ của từng chất, vì cột này của công thức Pro đang đăng thì ai cũng đọc được.
- Bản đang đăng chuyển sang đỏ thì ban điều hành nhận thông báo; hệ thống không tự gỡ.
