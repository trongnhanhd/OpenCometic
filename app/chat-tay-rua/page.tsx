import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  CATION_NAME, CATION_POLYMERS, CATION_SURFACTANTS, CHARGE_NOTE, LEVEL_VI, SURFACTANTS, WASH_TYPES,
  pickSurfactants, starterSystem, type Charge, type Level, type Surfactant,
} from '@/lib/surfactants'

export const metadata: Metadata = {
  title: 'Chất tẩy rửa và cách phối hệ làm sạch',
  description:
    'Bảng 36 chất tẩy rửa: phần trăm hoạt chất trong nguyên liệu mua về, khoảng pH chất còn nguyên vẹn, độ dịu, độ bọt, chất nào đặc theo muối, và hệ khởi điểm cho sữa rửa mặt, sữa tắm, dầu gội.',
  alternates: { canonical: '/chat-tay-rua' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const LEVEL_CHIP: Record<Level, string> = { 0: 'ev-emerging', 1: 'ev-moderate', 2: 'ev-strong' }

const CHARGES: Charge[] = ['anion', 'lưỡng tính', 'không ion', 'xà phòng']
const order = (s: Surfactant) => CHARGES.indexOf(s.charge)
const sorted = [...SURFACTANTS].sort((a, b) => order(a) - order(b) || b.mild - a.mild || a.name.localeCompare(b.name, 'vi'))

const names = (list: Surfactant[], n = 4) => list.slice(0, n).map((s) => s.name).join(', ')

export default function SurfactantsPage() {
  return (
    <DocLayout
      title="Chất tẩy rửa và cách phối hệ làm sạch"
      lead="Chất tẩy rửa lỏng thường chỉ có 30% hoạt chất, nên cân 30 g mới được 9 g chất rửa thật. Trang này cho số liệu từng chất và hệ khởi điểm cho từng loại sản phẩm."
      toc={[
        { id: 'tinh-theo-hoat-chat', label: 'Tính theo hoạt chất' },
        { id: 'bang-chat-tay-rua', label: `Bảng ${SURFACTANTS.length} chất tẩy rửa` },
        { id: 'he-khoi-diem', label: 'Hệ khởi điểm theo sản phẩm' },
        { id: 'loi-hay-gap', label: 'Bốn lỗi hay gặp' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="tinh-theo-hoat-chat">Tính theo hoạt chất</h2>
      <p>
        Công thức làm sạch được quyết định bởi <strong>tổng hoạt chất tẩy rửa</strong>, chứ không phải bởi tổng lượng
        nguyên liệu cân vào. Cocamidopropyl betain bán ra chỉ có 30% hoạt chất, decyl glucosid khoảng 51%, còn SCI dạng
        vảy tới 83%. Vì vậy 10% betain cộng 10% SCI không cho 20% chất rửa mà chỉ cho khoảng 11,3%.
      </p>
      <p>
        Một công thức chép trên mạng ghi &quot;15% chất tẩy rửa&quot; mà không nói là hoạt chất hay lượng cân thì có thể
        lệch nhau hơn hai lần. Cột <em>hoạt chất</em> trong bảng dưới cho biết mỗi 10% nguyên liệu cân vào sẽ đóng góp bao
        nhiêu phần trăm chất rửa thật.
      </p>
      <ul className="small">
        {CHARGES.map((c) => (
          <li key={c}><strong>{c === 'lưỡng tính' ? 'Lưỡng tính' : c === 'không ion' ? 'Không ion' : c === 'anion' ? 'Anion' : 'Xà phòng'}.</strong> {CHARGE_NOTE[c]}</li>
        ))}
      </ul>

      <h2 id="bang-chat-tay-rua">Bảng {SURFACTANTS.length} chất tẩy rửa</h2>
      <p className="muted small">
        Cột liều là khoảng hoạt chất nên có trong thành phẩm, không phải lượng nguyên liệu cân vào và không phải giới hạn
        pháp lý. Khoảng pH là khoảng chất còn nguyên vẹn, ra ngoài khoảng đó sản phẩm đục dần và mất bọt. Bấm tên chất để
        xem trang nguyên liệu.
      </p>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Chất</th><th>Nhóm</th><th className="num">Hoạt chất</th><th className="num">Liều</th><th className="num">pH</th>
            <th>Dịu</th><th>Bọt</th><th>Cách dùng và lưu ý</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.id}>
              <td><Link href={`/ingredients/${s.id}`}>{s.name}</Link><div className="muted small">{s.inci}</div></td>
              <td data-label="Nhóm" className="small">{s.charge}<div className="muted">{s.form}, chất {s.role}</div></td>
              <td className="num" data-label="Hoạt chất">{num(s.active)}%</td>
              <td className="num" data-label="Liều">{num(s.min)}–{num(s.max)}%</td>
              <td className="num" data-label="pH">{num(s.phMin)}–{num(s.phMax)}</td>
              <td data-label="Dịu"><span className={`chip ${LEVEL_CHIP[s.mild]}`}>{LEVEL_VI[s.mild]}</span></td>
              <td data-label="Bọt"><span className={`chip ${LEVEL_CHIP[s.foam]}`}>{LEVEL_VI[s.foam]}</span></td>
              <td className="small">
                {s.how}
                <div className="muted">{s.saltThick ? 'Đặc lên khi thêm muối ăn.' : 'Muối không làm đặc, phải dùng gôm hoặc polymer.'}</div>
                {s.caution && <div className="muted">Thận trọng: {s.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="he-khoi-diem">Hệ khởi điểm theo sản phẩm</h2>
      <p className="small">
        Mỗi hệ dưới đây lấy giữa khoảng hoạt chất của loại sản phẩm, dành hai phần ba cho chất chính và một phần ba cho
        chất lưỡng tính, rồi quy ra lượng nguyên liệu cần cân ở pH 5,5. Đây là điểm bắt đầu để thử, không phải công thức
        cuối cùng.
      </p>
      {WASH_TYPES.map((wt) => {
        const st = starterSystem(wt.key)
        if (!st) return null
        return (
          <div key={wt.key} className="small">
            <h3>{wt.label}</h3>
            <p className="muted">Tổng hoạt chất {num(wt.min)}–{num(wt.max)}%, hệ gợi ý {num(st.total)}%. {wt.note}</p>
            <table className="compare-table">
              <thead><tr><th>Chất</th><th className="num">Hoạt chất cần</th><th className="num">Lượng cân</th></tr></thead>
              <tbody>
                {st.parts.map((p) => (
                  <tr key={p.s.id}>
                    <td><Link href={`/ingredients/${p.s.id}`}>{p.s.name}</Link> <span className="muted">({p.s.charge}, {num(p.s.active)}% hoạt chất)</span></td>
                    <td className="num" data-label="Hoạt chất cần">{num(p.active)}%</td>
                    <td className="num" data-label="Lượng cân">{num(p.supplied)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
      <ul className="small">
        <li><strong>Da nhạy cảm, cần dịu nhất.</strong> {names(pickSurfactants({ ph: 5.5, mild: true, role: 'chính' }))}.</li>
        <li><strong>Cần bọt dày.</strong> {names(pickSurfactants({ foam: true, role: 'chính' }))}.</li>
        <li><strong>Sản phẩm có axit, pH 4 trở xuống.</strong> {names(pickSurfactants({ ph: 4 }))}.</li>
        <li><strong>Dầu gội kèm chất xả cation.</strong> {names(pickSurfactants({ cationOk: true }))}.</li>
      </ul>

      <h2 id="loi-hay-gap">Bốn lỗi hay gặp</h2>
      <ol className="small">
        <li>
          <strong>Trộn chất tẩy rửa anion với chất xả cation.</strong> Dầu gội anion cộng BTMS hay cetrimonium clorua thành
          cặn không tan, mất cả bọt lẫn độ mượt. Các chất kỵ nhau hay gặp:{' '}
          {CATION_SURFACTANTS.map((id, i) => <span key={id}>{i > 0 && ', '}<Link href={`/ingredients/${id}`}>{CATION_NAME[id] ?? id}</Link></span>)}.
          Ngược lại, polymer cation sinh ra để dùng chung với dầu gội anion:{' '}
          {CATION_POLYMERS.map((id, i) => <span key={id}>{i > 0 && ', '}<Link href={`/ingredients/${id}`}>{CATION_NAME[id] ?? id}</Link></span>)}.
        </li>
        <li>
          <strong>Hạ pH quá tay.</strong> Glutamat và sarcosinat trở về axit béo không tan dưới pH 5, glycinat cần pH từ 6,
          sulfosuccinat chỉ bền trong khoảng 5,5–8, còn xà phòng thì phải trên pH 9. Hạ pH sữa rửa mặt glycinat xuống 5,5
          là làm hỏng sản phẩm chứ không phải làm cho hợp da.
        </li>
        <li>
          <strong>Thêm muối để làm đặc hệ không hợp.</strong> Muối ăn chỉ làm đặc hệ sulfat, sulfosuccinat và betain. Hệ
          glucosid, glutamat hay glycinat thì thêm muối chỉ loãng thêm, phải dùng gôm hoặc polymer, xem{' '}
          <Link href="/lam-dac">bảng chất làm đặc</Link>.
        </li>
        <li>
          <strong>Để chất rửa mạnh đứng một mình.</strong> Chất lưỡng tính làm hạt mixen to lên nên chất anion ít thấm vào
          lớp sừng. Một hệ SLES hay AOS không có betain đi kèm sẽ rát hơn hẳn ở cùng tổng hoạt chất.
        </li>
      </ol>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay tự tính tổng hoạt chất tẩy rửa và báo cả bốn lỗi trên khi bạn nhập công thức.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Bảng kỹ thuật của nhà sản xuất: BASF (Plantacare, Texapon SB), Innospec (Iselux), Clariant, Galaxy Surfactants, Sino Lion, Ajinomoto (nhóm axit amin).</li>
        <li>Thông số SCI (hoạt chất từ 82% trở lên, pH dung dịch 10% khoảng 4–6, tan rất kém trong nước lạnh) theo tài liệu nhà phân phối nguyên liệu.</li>
        <li>Khoảng pH của sulfosuccinat theo cảnh báo thuỷ phân dưới pH 5,5 và trên pH 8 trong tài liệu kỹ thuật của nhóm chất này.</li>
        <li>Độ dịu là xếp hạng tương đối theo tài liệu nhà cung cấp và tài liệu công thức phổ thông, không phải kết quả thử nghiệm trên một lô cụ thể. Mỗi lô nguyên liệu có thể lệch đôi chút.</li>
      </ul>
    </DocLayout>
  )
}
