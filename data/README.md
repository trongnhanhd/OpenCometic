# OpenCosmetic – Dữ liệu nền v1

- `SCHEMA.md`: mô tả schema, quan hệ và quy tắc kiểm duyệt
- `json/`: dữ liệu mẫu (nguồn chính). `seed_all.json` gộp tất cả trong một file.
- `csv/`: cùng dữ liệu ở dạng bảng (UTF-8 BOM, mở được bằng Excel)
- `tools/build_seed.py`: sinh lại JSON/CSV và kiểm tra tổng 100%, chất bảo quản, pH, giới hạn pháp lý.
  Chạy: `python3 tools/build_seed.py <thư-mục-đầu-ra> schema/` (cần `pip install jsonschema`)

Trạng thái (v2.75.0): 37 công thức (môi 5, da mặt 8, da 6, tóc 6, cơ thể 9, khác 3), 4391 nguyên liệu, 1111 cảnh báo, 15 tag; giới hạn pháp lý EU, ASEAN và Hàn Quốc. Có JSON Schema trong `schema/`. Tất cả công thức và cảnh báo đang ở trạng thái `pending_review`, chờ quản trị viên duyệt.
Giấy phép dữ liệu đề xuất: CC BY-SA 4.0.

`catalog/inci_catalog.csv`: danh mục 1000 tên INCI xuất hiện nhiều nhất trên nhãn mỹ phẩm (cùng dữ liệu với bảng `inci_catalog`).
Tên INCI, CAS, EC, chức năng và tham chiếu phụ lục lấy từ CosIng (Ủy ban châu Âu) qua bảng phân loại `ingredients-cosing-obf` của Open Food Facts.
Cột `products_count` là số sản phẩm trên Open Beauty Facts có thành phần đó (ảnh chụp 11/12/2026), nên file này theo giấy phép
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), ghi nguồn Open Beauty Facts. Từ v2.3.0 file gồm 2772 chất: 1756 chất phổ biến
(`origin = popular`: top 1000, thêm 756 chất kế tiếp ở v1.9.0–v2.3.0 xếp hạng từ 2017) và 1016 chất có tên trong Phụ lục II–VI của EU (`origin = eu_regulated`).

`catalog/eu_annex_entries.csv`: các mục Phụ lục II (cấm, chỉ những mục khớp danh mục), III (hạn chế), IV (chất màu), V (bảo quản), VI (lọc UV)
của Quy định (EC) 1223/2009, tách từ bản xuất CosIng cập nhật 13/10/2026; mỗi nhánh (a), (b)… theo dạng sản phẩm là một dòng, `max_pct`
chỉ điền khi văn bản có đúng một con số. Phần dạng sản phẩm, điều kiện và cảnh báo giữ nguyên tiếng Anh. Nguồn: CosIng, Ủy ban châu Âu
(tái sử dụng có ghi nguồn).

`catalog/catalog_guides.csv`: hướng dẫn dùng biên tập cho 34 chất trong danh mục (chất đã vào thư viện dùng hướng dẫn của thư viện) (vai trò, khoảng dùng phổ biến, pH, cách thêm, cần tránh), CC BY-SA 4.0. Khoảng dùng là mức thường gặp trong công thức và tài liệu nhà cung cấp, đã đối chiếu mức tối đa EU; cần kiểm tra TDS của nguyên liệu cụ thể.

`catalog/ingredient_synonyms.csv`: tên gọi khác của nguyên liệu (tên Mỹ, tên cũ, tên Việt, mã CI), ngăn bằng ` | `, và cột `is_one_percent_marker` đánh dấu chất hầu như luôn dùng không quá 1%. Biên tập của dự án, CC BY-SA 4.0.

**Lưu ý:** công thức là khung phổ thông do nhóm biên tập soạn, chưa qua kiểm nghiệm vi sinh hay độ ổn định.
Giới hạn chất bảo quản đã đối chiếu EU 1223/2009 Annex V và ASEAN Annex VI rev.12 (2012). Nên kiểm tra bản sửa đổi ASEAN mới nhất trước khi duyệt.
