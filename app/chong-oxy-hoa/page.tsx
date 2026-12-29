import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  ANTIOXIDANTS, CHELATORS, FAST_OILS, NEEDS_CHELATOR, PROTECTS_VI,
  pickAntioxidants, pickChelators, suggestProtection,
} from '@/lib/antioxidants'
import { OILS } from '@/lib/carrier-oils'

export const metadata: Metadata = {
  title: 'Chống oxy hoá và chất chelat',
  description:
    'Chất nào giữ dầu khỏi ôi, chất nào giữ hoạt chất khỏi đổi màu, liều dùng của từng chất, và vì sao tocopheryl acetat không bảo vệ được công thức.',
  alternates: { canonical: '/chong-oxy-hoa' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const fastOils = FAST_OILS.map((id) => OILS.find((o) => o.id === id)!).filter(Boolean)

export default function AntioxidantsPage() {
  return (
    <DocLayout
      title="Chống oxy hoá và chất chelat"
      lead="Hai nhóm này làm hai việc khác nhau. Chất chống oxy hoá giữ dầu khỏi ôi, chất chelat giữ ion kim loại để hoạt chất khỏi ngả nâu. Công thức có cả dầu lẫn vitamin C thì cần cả hai."
      toc={[
        { id: 'hai-viec-khac-nhau', label: 'Hai việc khác nhau' },
        { id: 'bang-chong-oxy-hoa', label: `Bảng ${ANTIOXIDANTS.length} chất chống oxy hoá` },
        { id: 'bang-chelat', label: `Bảng ${CHELATORS.length} chất chelat` },
        { id: 'khi-nao-can', label: 'Khi nào cần, dùng bao nhiêu' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="hai-viec-khac-nhau">Hai việc khác nhau</h2>
      <p>
        <strong>Chất chống oxy hoá bảo vệ công thức, không phải da.</strong> Dầu nhiều nối đôi hút oxy rồi sinh mùi ngai
        ngái cùng các aldehyd gây kích ứng. Tocopherol và chiết xuất hương thảo cắt chuỗi phản ứng đó, nhờ vậy mẻ kem giữ
        được mùi vị ban đầu lâu hơn. Việc này khác với chuyện một hoạt chất chống oxy hoá giúp da chống lại gốc tự do.
      </p>
      <p>
        <strong>Chất chelat giữ ion kim loại.</strong> Sắt và đồng lẫn vào từ nước, từ nguyên liệu, từ cái thìa inox bạn
        khuấy. Chỉ cần vài phần triệu là đủ để xúc tác cho phản ứng oxy hoá. Đó là lý do serum vitamin C tự làm ngả vàng
        rồi sang nâu sau vài tuần dù chất bảo quản vẫn còn tốt. Thêm 0,1% natri phytat hay dinatri EDTA là chậm hẳn lại.
      </p>
      <p>
        Một điểm cộng ít người để ý: chất chelat còn làm chất bảo quản mạnh lên, vì nó phá lớp màng bảo vệ của vi khuẩn.
        Nhiều hệ bảo quản ghi rõ trong tài liệu là cần dùng kèm chất chelat.
      </p>

      <h2 id="bang-chong-oxy-hoa">Bảng {ANTIOXIDANTS.length} chất chống oxy hoá</h2>
      <table className="compare-table actives-table">
        <thead><tr><th>Chất</th><th>Pha</th><th className="num">Liều</th><th>Bảo vệ cái gì</th><th>Cách dùng và lưu ý</th></tr></thead>
        <tbody>
          {ANTIOXIDANTS.map((a) => (
            <tr key={a.id}>
              <td><Link href={`/ingredients/${a.id}`}>{a.name}</Link><div className="muted small">{a.inci}</div></td>
              <td data-label="Pha" className="small">{a.phase}<div className="muted">{a.natural ? 'thiên nhiên' : 'tổng hợp'}</div></td>
              <td className="num" data-label="Liều">{num(a.min)}–{num(a.max)}%</td>
              <td data-label="Bảo vệ cái gì"><span className={`chip ${a.protects === 'không' ? 'ev-emerging' : 'ev-strong'}`}>{PROTECTS_VI[a.protects]}</span></td>
              <td className="small">
                {a.how}
                {a.caution && <div className="muted">Thận trọng: {a.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="bang-chelat">Bảng {CHELATORS.length} chất chelat</h2>
      <table className="compare-table actives-table">
        <thead><tr><th>Chất</th><th className="num">Liều</th><th className="num">pH</th><th>Tăng lực bảo quản</th><th>Cách dùng và lưu ý</th></tr></thead>
        <tbody>
          {CHELATORS.map((c) => (
            <tr key={c.id}>
              <td><Link href={`/ingredients/${c.id}`}>{c.name}</Link><div className="muted small">{c.inci}</div></td>
              <td className="num" data-label="Liều">{num(c.min)}–{num(c.max)}%</td>
              <td className="num" data-label="pH">{num(c.phMin)}–{num(c.phMax)}</td>
              <td data-label="Tăng lực bảo quản" className="small">{c.boost ? 'Có' : 'Không đáng kể'}{c.natural ? <div className="muted">thiên nhiên</div> : null}</td>
              <td className="small">
                {c.how}
                {c.caution && <div className="muted">Thận trọng: {c.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="khi-nao-can">Khi nào cần, dùng bao nhiêu</h2>
      <ul className="small">
        <li><strong>Công thức có dầu mau ôi.</strong> {suggestProtection({ oil: true, ph: 5.5 })} Những dầu mau ôi trong thư viện: {fastOils.slice(0, 8).map((o, i) => <span key={o.id}>{i > 0 && ', '}<Link href={`/ingredients/${o.id}`}>{o.name}</Link></span>)}.</li>
        <li><strong>Serum vitamin C hoặc chiết xuất giàu polyphenol.</strong> {suggestProtection({ fragile: true, ph: 3.5 })} Những hoạt chất hay đổi màu: {NEEDS_CHELATOR.slice(0, 6).map((id, i) => <span key={id}>{i > 0 && ', '}<Link href={`/ingredients/${id}`}>{id.replace('ing_', '').replace(/_/g, ' ')}</Link></span>)}.</li>
        <li><strong>Chỉ dùng nguyên liệu thiên nhiên.</strong> {pickAntioxidants({ natural: true }).slice(0, 3).map((a) => a.name).join(', ')} cho pha dầu, {pickChelators({ natural: true }).slice(0, 3).map((c) => c.name).join(', ')} cho pha nước.</li>
        <li><strong>Sản phẩm pH thấp, dưới 4.</strong> {pickChelators({ ph: 3.5 }).slice(0, 3).map((c) => c.name).join(', ')}.</li>
      </ul>
      <p className="small">
        Ba việc nữa giúp nhiều hơn cả chất chống oxy hoá: dùng lọ kín và tối màu, đổ đầy để bớt không khí trong lọ, và
        để chỗ mát. Ở khí hậu nóng ẩm, một mẻ kem để trên kệ phòng tắm ôi nhanh hơn hẳn mẻ để trong tủ lạnh.
      </p>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay tự báo khi công thức có dầu mau ôi mà chưa có chất chống oxy hoá, và
        khi có hoạt chất dễ đổi màu mà chưa có chất chelat.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Tài liệu kỹ thuật của nhà cung cấp chất chống oxy hoá và chất chelat: BASF, Clariant, Nouryon, Kalichem, Lonza.</li>
        <li>Danh sách dầu mau ôi lấy thẳng từ <Link href="/dau-nen">bảng dầu nền</Link> của trang này, dựa trên thành phần axit béo và chỉ số iod.</li>
        <li>Khoảng liều là mức thường dùng theo tài liệu nhà cung cấp, không phải giới hạn pháp lý. Giới hạn pháp lý của EU cho từng chất nằm trong trang nguyên liệu.</li>
      </ul>
    </DocLayout>
  )
}
