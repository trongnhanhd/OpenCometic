import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import { ELECTROLYTES, SALT_VI, THICKENERS, pickThickeners, type Salt, type Thickener } from '@/lib/thickeners'

export const metadata: Metadata = {
  title: 'Chất làm đặc và tạo gel',
  description: 'Bảng 30 chất làm đặc và tạo gel: liều thường dùng, khoảng pH giữ được gel, mức chịu muối, cách phân tán và cảm giác trên da.',
  alternates: { canonical: '/lam-dac' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const SALT_CHIP: Record<Salt, string> = { 0: 'ev-emerging', 1: 'ev-moderate', 2: 'ev-strong' }

const KINDS = ['polymer tổng hợp', 'gôm tự nhiên', 'cellulose', 'khoáng', 'tinh bột', 'sáp và cồn béo'] as const
const order = (t: Thickener) => KINDS.indexOf(t.kind as (typeof KINDS)[number])
const sorted = [...THICKENERS].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, 'vi'))

const names = (list: { t: Thickener }[], n = 4) => list.slice(0, n).map((p) => p.t.name).join(', ')

export default function ThickenersPage() {
  return (
    <DocLayout
      title="Chất làm đặc và tạo gel"
      lead="Gel nào chịu được muối, gel nào chảy nước khi hạ pH, và chất nào phải ngậm nước trước khi khuấy. Số liệu cho từng chất làm đặc có trong thư viện."
      toc={[
        { id: 'vi-sao-gel-hong', label: 'Vì sao gel hỏng' },
        { id: 'bang-chat-lam-dac', label: `Bảng ${THICKENERS.length} chất làm đặc` },
        { id: 'chon-theo-viec', label: 'Chọn theo việc bạn cần' },
        { id: 'chat-mang-dien-giai', label: 'Chất mang điện giải' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="vi-sao-gel-hong">Vì sao gel hỏng</h2>
      <p>
        Phần lớn gel trong mỹ phẩm đứng được nhờ các chuỗi phân tử mang điện đẩy nhau và giữ nước ở giữa.
        Hai thứ phá cấu trúc đó. Thứ nhất là <strong>muối và chất mang điện giải</strong>: chỉ cần 0,5% natri benzoat
        hay một chiết xuất giàu khoáng là gel carbomer xẹp xuống sau một đêm. Thứ hai là <strong>pH</strong>: carbomer cần
        được trung hoà lên trên 5 mới đặc, còn xuống dưới mức đó thì chảy nước trở lại.
      </p>
      <p>
        Lỗi thứ ba không nằm ở công thức mà ở cách làm: gôm rắc thẳng vào nước sẽ vón thành hạt có lớp vỏ ướt bọc ngoài,
        khuấy kiểu gì cũng không tan. Cách tránh là trộn gôm với glycerin hoặc propanediol thành hồ trước, rồi mới cho vào nước.
      </p>
      <ul className="small">
        {([2, 1, 0] as Salt[]).map((s) => (
          <li key={s}><span className={`chip ${SALT_CHIP[s]}`}>{SALT_VI[s]}</span> {s === 2 ? 'Dùng được cho công thức có muối, chất bảo quản dạng muối, chiết xuất đậm đặc.' : s === 1 ? 'Chịu được ít muối: thử mẫu nhỏ trước khi làm mẻ lớn.' : 'Tránh mọi chất mang điện giải, kể cả natri benzoat và kali sorbat.'}</li>
        ))}
      </ul>

      <h2 id="bang-chat-lam-dac">Bảng {THICKENERS.length} chất làm đặc</h2>
      <p className="muted small">
        Liều là khoảng thường dùng trong thành phẩm, không phải giới hạn pháp lý. Khoảng pH là khoảng gel còn giữ được độ đặc.
        Bấm tên chất để xem trang nguyên liệu.
      </p>
      <table className="compare-table actives-table">
        <thead><tr><th>Chất</th><th>Nhóm</th><th className="num">Liều</th><th className="num">pH</th><th>Chịu muối</th><th>Cảm giác và cách dùng</th></tr></thead>
        <tbody>
          {sorted.map((t) => (
            <tr key={t.id}>
              <td><Link href={`/ingredients/${t.id}`}>{t.name}</Link><div className="muted small">{t.inci}</div></td>
              <td data-label="Nhóm" className="small">{t.kind}<div className="muted">pha {t.phase}</div></td>
              <td className="num" data-label="Liều">{num(t.min)}–{num(t.max)}%</td>
              <td className="num" data-label="pH">{num(t.phMin)}–{num(t.phMax)}</td>
              <td data-label="Chịu muối"><span className={`chip ${SALT_CHIP[t.salt]}`}>{SALT_VI[t.salt]}</span></td>
              <td className="small">
                {t.feel}
                <div>{t.how}</div>
                {t.neutralize && <div className="muted">Phải trung hoà mới đặc.</div>}
                {t.heat && <div className="muted">Phải đun mới tan hoặc mới tạo gel.</div>}
                {t.clear && <div className="muted">Cho gel trong.</div>}
                {t.caution && <div className="muted">Thận trọng: {t.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="chon-theo-viec">Chọn theo việc bạn cần</h2>
      <ul className="small">
        <li><strong>Công thức có muối hoặc chất bảo quản dạng muối.</strong> {names(pickThickeners({ salty: true, phase: 'nước' }))}.</li>
        <li><strong>Gel trong vắt.</strong> {names(pickThickeners({ clear: true, phase: 'nước' }))}.</li>
        <li><strong>Serum axit, pH dưới 4.</strong> {names(pickThickeners({ ph: 3.5, phase: 'nước' }))}.</li>
        <li><strong>Chỉ dùng nguyên liệu tự nhiên.</strong> {names(pickThickeners({ natural: true, phase: 'nước' }))}.</li>
        <li><strong>Làm đặc pha dầu hoặc sản phẩm khan.</strong> {names(pickThickeners({ phase: 'dầu' }))}.</li>
      </ul>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay tự cảnh báo khi công thức của bạn có chất làm đặc nhạy điện giải đi cùng muối,
        hoặc khi pH nằm ngoài khoảng gel đứng được.
      </p>

      <h2 id="chat-mang-dien-giai">Chất mang điện giải hay gặp</h2>
      <p className="small">
        Những chất dưới đây làm xẹp gel carbomer, gel Laponite và gel alginat. Có chúng trong công thức thì chọn gôm, cellulose
        hoặc polymer chịu điện giải.
      </p>
      <ul className="small">{ELECTROLYTES.map((e) => <li key={e.id}><Link href={`/ingredients/${e.id}`}>{e.name}</Link></li>)}</ul>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Tài liệu kỹ thuật của nhà cung cấp polymer và gôm: Lubrizol (carbomer, Carbopol), Seppic (Sepimax Zen, Simulgel), Clariant (Aristoflex), Ashland (cellulose), Jungbunzlauer và CP Kelco (xanthan, gellan).</li>
        <li>Các sách công thức mỹ phẩm phổ thông về cách phân tán gôm và cách trung hoà carbomer.</li>
        <li>Khoảng pH và mức chịu muối là khoảng làm việc thực tế theo tài liệu nhà cung cấp, không phải giới hạn pháp lý; mỗi lô nguyên liệu có thể lệch đôi chút.</li>
      </ul>
    </DocLayout>
  )
}
