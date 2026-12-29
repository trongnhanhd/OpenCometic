import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  EMULSIFIERS, KIND_NOTE, SALT_VI, pickEmulsifiers, solubiliserFor, suggestEmulsifier,
  type EmulSystem, type Kind, type Salt,
} from '@/lib/emulsifiers'

export const metadata: Metadata = {
  title: 'Hệ nhũ hoá và vì sao kem tách lớp',
  description:
    'Bảng 22 hệ nhũ hoá: liều dùng, lượng cồn béo cần thêm, khoảng pH, mức chịu muối, nhiệt độ pha và lượng pha dầu mỗi hệ giữ nổi được.',
  alternates: { canonical: '/nhu-hoa' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const SALT_CHIP: Record<Salt, string> = { 0: 'ev-emerging', 1: 'ev-moderate', 2: 'ev-strong' }

const KINDS: Kind[] = ['dầu trong nước', 'nước trong dầu', 'hoà tan tinh dầu', 'xả tóc']
const order = (e: EmulSystem) => KINDS.indexOf(e.kind)
const sorted = [...EMULSIFIERS].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, 'vi'))

const names = (list: EmulSystem[], n = 3) => list.slice(0, n).map((e) => e.name).join(', ')
const OILS = [0.1, 0.3, 0.5, 1]

export default function EmulsifiersPage() {
  return (
    <DocLayout
      title="Hệ nhũ hoá và vì sao kem tách lớp"
      lead="Kem tách lớp hiếm khi vì chọn nhầm chất nhũ hoá. Thường là thiếu cồn béo, sai pH, có muối trong công thức, hoặc pha dầu nhiều hơn sức của hệ."
      toc={[
        { id: 'vi-sao-kem-tach', label: 'Vì sao kem tách lớp' },
        { id: 'bang-he-nhu-hoa', label: `Bảng ${EMULSIFIERS.length} hệ nhũ hoá` },
        { id: 'chon-theo-viec', label: 'Chọn theo việc bạn cần' },
        { id: 'hoa-tan-tinh-dau', label: 'Hoà tan tinh dầu' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="vi-sao-kem-tach">Vì sao kem tách lớp</h2>
      <p>
        Một hệ nhũ hoá thật sự gồm hai phần: chất nhũ hoá bọc lấy mặt giọt dầu, và <strong>cồn béo</strong> dựng nên khung
        tinh thể giữ các giọt đứng yên. Rất nhiều công thức chép trên mạng chỉ ghi phần đầu. Kem vẫn trắng mịn lúc mới pha,
        nhưng vài ngày sau thì lỏng dần rồi nổi một lớp nước ở đáy hũ.
      </p>
      <p>
        Ba nguyên nhân còn lại cũng đều đoán trước được. <strong>pH</strong>: hệ anion như kali cetyl phosphat hay natri
        stearoyl glutamat mất tác dụng khi pH xuống thấp. <strong>Điện giải</strong>: muối, chiết xuất giàu khoáng hay chất
        bảo quản dạng muối ép mỏng lớp điện tích quanh giọt dầu, các giọt dính lại rồi nổi lên. <strong>Pha dầu</strong>:
        mỗi hệ chỉ giữ nổi được một lượng dầu nhất định, vượt quá thì nhũ tương đảo pha.
      </p>
      <ul className="small">
        {KINDS.map((k) => <li key={k}><strong>{k.charAt(0).toUpperCase() + k.slice(1)}.</strong> {KIND_NOTE[k]}</li>)}
      </ul>

      <h2 id="bang-he-nhu-hoa">Bảng {EMULSIFIERS.length} hệ nhũ hoá</h2>
      <p className="muted small">
        Liều là khoảng thường dùng của chất nhũ hoá chính, chưa tính cồn béo. Cột cồn béo là lượng cần thêm vào pha dầu;
        dấu gạch nghĩa là nguyên liệu mua về đã có sẵn. Cột dầu tối đa là lượng pha dầu hệ còn giữ nổi được.
        Bấm tên hệ để xem trang nguyên liệu của chất chính.
      </p>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Hệ</th><th>Loại</th><th className="num">Liều</th><th className="num">Cồn béo</th><th className="num">pH</th>
            <th>Chịu muối</th><th className="num">Dầu tối đa</th><th>Cách pha và lưu ý</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e) => (
            <tr key={e.id}>
              <td><Link href={`/ingredients/${e.ids[0]}`}>{e.name}</Link><div className="muted small">{e.inci}</div></td>
              <td data-label="Loại" className="small">{e.kind}<div className="muted">{e.family}</div></td>
              <td className="num" data-label="Liều">{num(e.min)}–{num(e.max)}%</td>
              <td className="num" data-label="Cồn béo">{e.fatty ? `${num(e.fatty[0])}–${num(e.fatty[1])}%` : '–'}</td>
              <td className="num" data-label="pH">{num(e.phMin)}–{num(e.phMax)}</td>
              <td data-label="Chịu muối"><span className={`chip ${SALT_CHIP[e.salt]}`}>{SALT_VI[e.salt]}</span></td>
              <td className="num" data-label="Dầu tối đa">{num(e.oilMax)}%</td>
              <td className="small">
                {e.feel}
                <div>{e.how}</div>
                <div className="muted">{e.hot === null ? 'Pha nguội được.' : `Pha nóng, hai pha ${num(e.hot)} °C.`}</div>
                {e.caution && <div className="muted">Thận trọng: {e.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="chon-theo-viec">Chọn theo việc bạn cần</h2>
      <ul className="small">
        <li><strong>Kem mặt thường, pha dầu khoảng 20%.</strong> {names(pickEmulsifiers({ kind: 'dầu trong nước', ph: 5.5, oil: 20 }))}.</li>
        <li><strong>Không có bếp, muốn pha nguội.</strong> {names(pickEmulsifiers({ cold: true }))}.</li>
        <li><strong>Công thức có muối hoặc chiết xuất đậm đặc.</strong> {names(pickEmulsifiers({ kind: 'dầu trong nước', salty: true }))}.</li>
        <li><strong>Kem có vitamin C hoặc axit, pH dưới 4.</strong> {names(pickEmulsifiers({ kind: 'dầu trong nước', ph: 3.5 }))}.</li>
        <li><strong>Kem nặng, chịu nước, pha dầu trên 40%.</strong> {names(pickEmulsifiers({ kind: 'nước trong dầu' }))}.</li>
        <li><strong>Dầu xả và kem ủ tóc.</strong> {names(pickEmulsifiers({ kind: 'xả tóc' }))}.</li>
      </ul>
      <p className="small">{suggestEmulsifier({ kind: 'dầu trong nước', ph: 5.5, oil: 20 })}</p>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay tự báo khi công thức thiếu cồn béo, khi pH nằm ngoài khoảng hệ làm việc,
        khi hệ kỵ muối gặp muối, và khi pha dầu vượt sức của hệ. Phần chỉ số HLB vẫn nằm ở tab Kỹ thuật và Bảo quản.
      </p>

      <h2 id="hoa-tan-tinh-dau">Hoà tan tinh dầu</h2>
      <p className="small">
        Tinh dầu đổ thẳng vào nước sẽ nổi thành váng và dính nguyên chất lên da, đủ để gây rát. Cần chất hoà tan theo tỉ lệ
        ba đến năm phần cho một phần tinh dầu, trộn trước cho trong rồi mới cho vào nước.
      </p>
      <table className="compare-table">
        <thead><tr><th className="num">Tinh dầu</th><th className="num">Chất hoà tan cần</th></tr></thead>
        <tbody>
          {OILS.map((o) => {
            const s = solubiliserFor(o)
            return (
              <tr key={o}>
                <td className="num" data-label="Tinh dầu">{num(o)}%</td>
                <td className="num" data-label="Chất hoà tan cần">{num(s.min)}–{num(s.max)}%</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Tài liệu kỹ thuật của nhà sản xuất chất nhũ hoá: Hallstar (Olivem), Seppic (Montanov), Evonik (Tego Care), BASF, Croda, Clariant, Alfa Chemicals.</li>
        <li>Khoảng pH, mức chịu điện giải và lượng pha dầu tối đa là khoảng làm việc thực tế theo tài liệu nhà cung cấp, không phải giới hạn pháp lý; mỗi lô nguyên liệu và mỗi công thức có thể lệch đôi chút.</li>
        <li>Phần tính chỉ số HLB của pha dầu và của hỗn hợp chất nhũ hoá nằm trong <Link href="/lab">Phòng pha chế</Link>, dựa trên phương pháp Griffin.</li>
      </ul>
    </DocLayout>
  )
}
