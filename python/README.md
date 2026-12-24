# Module Python: phân tích INCI và liên kết mua hàng

Dùng cho phân tích R&D, script và dịch vụ Python riêng. Trang web chạy bản TypeScript trong `lib/`; hai bản phải cho cùng kết quả,
`tests/test_parity.py` so trực tiếp ở mỗi lần CI chạy.

| File | Việc |
| --- | --- |
| `opencosmetic/source.py` | Đọc, ghi Supabase bằng `psycopg2` hoặc `supabase-py` |
| `opencosmetic/catalog.py` | Danh mục nguyên liệu, quy định đã lập chỉ mục; cache `lru_cache` và Redis (tuỳ chọn) |
| `opencosmetic/decode.py` | Ước lượng % từ thứ tự trên nhãn theo vạch 1% |
| `opencosmetic/inci.py` | Nhận tên, cảnh báo pháp lý VN, ASEAN, EU, chấm điểm năm loại da |
| `opencosmetic/audit.py` | Quét một công thức cộng đồng theo giới hạn VN, ASEAN, EU và phần phối hợp chất |
| `auto_audit_recipe.py` | Quét hàng loạt, ghi vào `recipes.safety_audit_log` |
| `opencosmetic/affiliate.py` | Gắn link mua, đếm lượt bấm, báo cáo |

## Cài và chạy

```bash
pip install -e "python[postgres]"      # hoặc python[supabase], thêm [redis] nếu dùng Redis
export DATABASE_URL=...                # chuỗi "pooler" của Supabase; hoặc SUPABASE_URL và SUPABASE_KEY
python -m opencosmetic "Aqua, Glycerin, Niacinamide, Phenoxyethanol"
```

Phân tích chỉ cần khoá publishable. Sửa link và xem báo cáo cần chuỗi kết nối Postgres hoặc khoá secret: chỉ để ở máy chủ, không đưa vào mã.

```python
from opencosmetic import Affiliate, CatalogStore, RevenueGuess, analyze, source_from_env

source = source_from_env()
store = CatalogStore(source, ttl=600)  # thêm redis=redis.Redis(...) để nhiều tiến trình dùng chung
result = analyze(store.get(), text, product_type="leave_on", regions=("VN", "ASEAN", "EU"), ph=5.5)

shop = Affiliate(source, store, click_url="https://ten-mien/mua")
shop.set_links("ing_glycerin", [{"platform": "shopee", "seller": "Tên shop", "url": "https://s.shopee.vn/..."}])
data = shop.attach_analysis(result.to_dict())  # hoặc shop.attach_lab(batch, equipment=[{"id": "..."}])
url = shop.click("ing_glycerin", "shopee", "Tên shop", "inci")  # đếm một lượt, trả link để chuyển hướng
shop.report(days=30, by="seller", guess=RevenueGuess(conversion=0.02, order_vnd=200_000, commission=0.05))
```

## Quét công thức cộng đồng

```bash
python python/auto_audit_recipe.py                    # công thức chờ duyệt chưa quét
python python/auto_audit_recipe.py --all              # quét lại cả bản đang đăng, sau khi sửa bảng giới hạn
python python/auto_audit_recipe.py rcp_abc --dry-run  # chỉ in báo cáo
```

Cần chuỗi kết nối Postgres hoặc khoá secret. `.github/workflows/recipe-audit.yml` chạy tự động mỗi giờ. Quy trình duyệt: xem [docs/MODERATION.md](../docs/MODERATION.md).

## Cần biết

- **% là ước lượng.** Cảnh báo đỏ `over_limit` chỉ có khi mức thấp nhất có thể đã vượt luật; `may_exceed` là cần biết tỷ lệ thật mới kết luận được.
- **Lượt bấm không phải doanh thu.** Shopee, Lazada mới biết đơn nào thành công. `RevenueGuess` chỉ nhân lượt bấm với giả định bạn đưa vào.
- `affiliate_clicks` cộng dồn theo ngày, không lưu người bấm. Chỉ ghi được qua hàm `affiliate_go()` trong CSDL.
- Nơi hiển thị link phải in kèm `affiliate_disclosure` và giữ `rel` của link.
- Hướng dẫn liều của một số chất (`inci_catalog_guides`) chỉ thành viên Pro đọc được, nên khoá publishable sẽ dùng khoảng chung theo chức năng cho các chất đó.
- Sửa link hoặc quy định trực tiếp trong Supabase thì kết quả đổi sau tối đa `ttl` giây; cần ngay thì gọi `store.clear()`.

## Kiểm thử

```bash
DATABASE_URL=postgres://...@localhost:5432/oc_test scripts/test-db.sh   # CSDL trống
pip install -e "python[dev]"
DATABASE_URL=postgres://...@localhost:5432/oc_test pytest python        # cần Node 22 để so với bản TypeScript
```
