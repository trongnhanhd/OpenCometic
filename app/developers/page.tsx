import Link from 'next/link'
import { LICENSE_NAME, LICENSE_URL } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'
import DocLayout from '@/components/DocLayout'

export const metadata = {
  title: 'Dữ liệu mở và API',
  description: 'Tải công thức mỹ phẩm OpenCosmetic dạng JSON hoặc CSV, định dạng opencosmetic.recipe v1 và JSON Schema.',
  alternates: { canonical: '/developers' },
}

const EXAMPLE = `{
  "format": "opencosmetic.recipe",
  "format_version": 1,
  "id": "rcp_sugar_scrub",
  "slug": "tay-da-chet-duong",
  "version": 1,
  "title_vi": "Tẩy da chết đường",
  "batch_g": 100,
  "phases": [
    { "code": "A", "name_vi": "Pha dầu", "items": [
      { "ingredient_id": "ing_almond", "inci_name": "Prunus Amygdalus Dulcis Oil",
        "percentage": 30, "grams": 30, "is_qs": false, "is_optional": false }
    ] }
  ],
  "safety_warnings": [ { "severity": "warning", "category": "...", "text_vi": "...", "reviewed": true } ],
  "license": { "spdx": "CC-BY-SA-4.0", "attribution": "\\"Tẩy da chết đường\\" – ..., OpenCosmetic (...)" },
  ...
}`

export default function DevelopersPage() {
  const rows: [string, string, string][] = [
    ['GET /api/export', 'Mọi công thức công khai đã xuất bản trong một tệp (định dạng opencosmetic.bundle, mảng recipes). Lưu đệm 5 phút.', 'JSON'],
    ['GET /api/recipes/{slug}', 'Một công thức. Thêm ?batch=250 để tính lại cột gam cho mẻ 250 g (1 đến 100.000).', 'JSON'],
    ['GET /api/recipes/{slug}/csv', 'Bảng nguyên liệu theo pha, kèm số gam, mở được bằng Excel / Google Sheets.', 'CSV (UTF-8)'],
    ['GET /schema/opencosmetic.recipe.v1.json', 'JSON Schema (draft 2020-12) của một công thức.', 'JSON'],
  ]
  return (
    <DocLayout title="Dữ liệu mở và API" eyebrow="Dữ liệu mở" icon="inventory_2" toc={[{ id: 'diem-truy-cap', label: 'Điểm truy cập' }, { id: 'dinh-dang-opencosmetic-recipe-v1', label: 'Định dạng opencosmetic.recipe v1' }, { id: 'dung-co-trach-nhiem', label: 'Dùng có trách nhiệm' }]}>
        <p>
          Công thức công khai trên OpenCosmetic dùng giấy phép <a href={LICENSE_URL} rel="license">{LICENSE_NAME}</a>. Bạn được tải về, sao lưu,
          dùng trong ứng dụng của mình hay tạo bản phái sinh, miễn là <strong>ghi công</strong> (dùng trường <code>license.attribution</code>) và
          chia sẻ bản phái sinh theo cùng giấy phép.
        </p>

        <h2 id="diem-truy-cap">Điểm truy cập</h2>
        <p className="small muted">Chỉ đọc, không cần khoá. Địa chỉ gốc: <code>{SITE_URL}</code></p>
        <div className="table-wrap data-table"><table>
          <thead><tr><th>Đường dẫn</th><th>Nội dung</th><th>Định dạng</th></tr></thead>
          <tbody>
            {rows.map(([path, desc, fmt]) => (
              <tr key={path}><td><code>{path}</code></td><td>{desc}</td><td>{fmt}</td></tr>
            ))}
          </tbody>
        </table></div>
        <p className="small">
          Công thức premium chỉ tải được khi đăng nhập với gói premium còn hạn, và <strong>không</strong> được chia sẻ lại. Công thức độc quyền chỉ
          người đặt tải được. Nháp và công thức chưa duyệt không có trong dữ liệu mở.
        </p>

        <h2 id="dinh-dang-opencosmetic-recipe-v1">Định dạng opencosmetic.recipe v1</h2>
        <p>
          Mỗi công thức có <code>format</code> và <code>format_version</code> để chương trình đọc biết cách xử lý. Phiên bản 1 sẽ chỉ thêm trường mới,
          không đổi tên hay xoá trường cũ; thay đổi không tương thích sẽ có <code>format_version</code> mới. Xem{' '}
          <a href="/schema/opencosmetic.recipe.v1.json">JSON Schema</a>.
        </p>
        <pre className="code small">{EXAMPLE}</pre>
        <ul className="small">
          <li><code>percentage</code> là phần trăm khối lượng; <code>grams</code> tính theo <code>batch_g</code>. Nguyên liệu <code>is_qs</code> bù cho đủ 100%.</li>
          <li><code>safety_warnings</code> luôn phải hiển thị cùng công thức. <code>reviewed: false</code> là cảnh báo nguy hiểm do hệ thống tạo, chưa có người duyệt.</li>
          <li><code>derived_from</code> và <code>superseded_by</code> nối các phiên bản và bản phái sinh với nhau.</li>
          <li>Mã nguyên liệu (<code>ing_…</code>) trỏ tới <Link href="/ingredients">thư viện nguyên liệu</Link>: <code>/ingredients/{'{ingredient_id}'}</code>.</li>
        </ul>

        <h2 id="dung-co-trach-nhiem">Dùng có trách nhiệm</h2>
        <ul className="small">
          <li>Giữ nguyên <code>disclaimer_vi</code> và cảnh báo an toàn khi hiển thị lại công thức. Công thức chưa qua kiểm nghiệm vi sinh hay độ ổn định.</li>
          <li>Tải <code>/api/export</code> một lần rồi lưu lại thay vì gọi từng công thức liên tục. Hãy giữ dưới khoảng 1 yêu cầu mỗi giây.</li>
          <li>
            Báo lỗi dữ liệu hoặc đề xuất trường mới qua{' '}
            <a href="https://github.com/trongnhanhd/OpenCometic/issues">GitHub Issues</a>.
          </li>
        </ul>
    </DocLayout>
  )
}
