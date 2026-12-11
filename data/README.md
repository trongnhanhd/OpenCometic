# OpenCosmetic – Dữ liệu nền v1

- `SCHEMA.md`: mô tả schema, quan hệ và quy tắc kiểm duyệt
- `json/`: dữ liệu mẫu (nguồn chính). `seed_all.json` gộp tất cả trong một file.
- `csv/`: cùng dữ liệu ở dạng bảng (UTF-8 BOM, mở được bằng Excel)
- `tools/build_seed.py`: sinh lại JSON/CSV và kiểm tra tổng 100%, chất bảo quản, pH, giới hạn pháp lý.
  Chạy: `python3 tools/build_seed.py <thư-mục-đầu-ra> schema/` (cần `pip install jsonschema`)

Trạng thái (v1.2.0): 8 công thức, 74 nguyên liệu, 23 cảnh báo, 15 tag; giới hạn pháp lý EU, ASEAN và Hàn Quốc. Có JSON Schema trong `schema/`. Tất cả công thức và cảnh báo đang ở trạng thái `pending_review`, chờ quản trị viên duyệt.
Giấy phép dữ liệu đề xuất: CC BY-SA 4.0.

**Lưu ý:** công thức là khung phổ thông do nhóm biên tập soạn, chưa qua kiểm nghiệm vi sinh hay độ ổn định.
Giới hạn chất bảo quản đã đối chiếu EU 1223/2009 Annex V và ASEAN Annex VI rev.12 (2012). Nên kiểm tra bản sửa đổi ASEAN mới nhất trước khi duyệt.
