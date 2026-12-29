import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  ALLERGEN_VI, CAPS, ESSENTIAL_OILS, KIDS_VI, LABEL_THRESHOLD, OXID_VI,
  allergensToLabel, pickEssentialOils, type EssentialOil, type Kids, type Oxid,
} from '@/lib/essential-oils'

export const metadata: Metadata = {
  title: 'Tinh dầu: mức an toàn và chất gây dị ứng phải ghi nhãn',
  description:
    'Bảng 34 tinh dầu: mức tối đa trên da, tinh dầu nào quang độc, tinh dầu nào tránh cho trẻ nhỏ, và cách tính chất gây dị ứng phải ghi riêng lên nhãn.',
  alternates: { canonical: '/tinh-dau' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: x < 0.01 ? 4 : 2 })
const KIDS_CHIP: Record<Kids, string> = { 0: 'ev-emerging', 1: 'ev-moderate', 2: 'ev-strong' }
const OXID_CHIP: Record<Oxid, string> = { 0: 'ev-emerging', 1: 'ev-moderate', 2: 'ev-strong' }

const sorted = [...ESSENTIAL_OILS].sort((a, b) => {
  const pa = a.photo != null ? 0 : a.maxSkin != null ? 1 : 2
  const pb = b.photo != null ? 0 : b.maxSkin != null ? 1 : 2
  return pa - pb || a.name.localeCompare(b.name, 'vi')
})

const names = (list: EssentialOil[], n = 5) => list.slice(0, n).map((e) => e.name).join(', ')

/** Ví dụ có thật: 0,5% oải hương trong kem dưỡng */
const EXAMPLE = [{ id: 'ing_lavender_oil', pct: 0.5 }, { id: 'ing_sweet_orange_oil', pct: 0.3 }]
const example = allergensToLabel(EXAMPLE, 'bôi lưu')

export default function EssentialOilsPage() {
  return (
    <DocLayout
      title="Tinh dầu: mức an toàn và chất gây dị ứng phải ghi nhãn"
      lead="Tinh dầu là thành phần dễ dùng sai nhất trong mỹ phẩm tự làm. Trang này cho mức tối đa trên da của từng loại, loại nào gây cháy nắng, loại nào tránh cho trẻ nhỏ, và những chất phải ghi riêng lên nhãn."
      toc={[
        { id: 'ba-rui-ro', label: 'Ba rủi ro cần biết' },
        { id: 'bang-tinh-dau', label: `Bảng ${ESSENTIAL_OILS.length} tinh dầu` },
        { id: 'muc-tong', label: 'Tổng tinh dầu theo loại sản phẩm' },
        { id: 'ghi-nhan', label: 'Chất gây dị ứng phải ghi nhãn' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="ba-rui-ro">Ba rủi ro cần biết</h2>
      <p>
        <strong>Quang độc.</strong> Tinh dầu ép lạnh từ vỏ cam chanh chứa furocoumarin. Bôi lên da rồi ra nắng trong
        vài giờ sau đó thì da cháy thành vệt đúng chỗ bôi, và vết thâm để lại có khi hàng tháng mới hết. Bergamot ép lạnh
        chỉ được dùng tới 0,4% trong sản phẩm bôi lưu. Bản cất hơi nước và bản đã tách furocoumarin thì không bị giới hạn này.
      </p>
      <p>
        <strong>Mẫn cảm.</strong> Mỗi tinh dầu có một mức tối đa trên da. Quế vỏ chỉ 0,07%, đinh hương 0,5%, sả chanh 0,7%.
        Vượt mức không gây bỏng ngay, nhưng dùng lâu thì cơ thể sinh mẫn cảm và từ đó về sau chỉ cần chạm một chút cũng nổi mẩn.
      </p>
      <p>
        <strong>Oxy hoá.</strong> Limonene và linalool gặp không khí biến thành chất gây dị ứng mạnh hơn hẳn bản ban đầu.
        Vì vậy tinh dầu tràm trà hay tinh dầu cam để quá một năm còn hại hơn là hết tác dụng. Mua chai nhỏ, đậy kín, để chỗ mát.
      </p>

      <h2 id="bang-tinh-dau">Bảng {ESSENTIAL_OILS.length} tinh dầu</h2>
      <p className="muted small">
        Mức tối đa tính cho sản phẩm bôi lưu. Dấu gạch nghĩa là không có giới hạn riêng, cứ theo mức tổng ở phần dưới.
        Cột trẻ nhỏ nói về trẻ dưới 3 tuổi. Bấm tên để xem trang nguyên liệu.
      </p>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Tinh dầu</th><th className="num">Tối đa</th><th>Quang độc</th><th>Trẻ nhỏ</th><th>Độ bền</th>
            <th className="num">Hạn dùng</th><th>Chất gây dị ứng chính</th><th>Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e) => (
            <tr key={e.id}>
              <td><Link href={`/ingredients/${e.id}`}>{e.name}</Link><div className="muted small">{e.inci}</div></td>
              <td className="num" data-label="Tối đa">{e.maxSkin != null ? `${num(e.maxSkin)}%` : '–'}{e.src && <div className="muted small">{e.src}</div>}</td>
              <td data-label="Quang độc" className="small">{e.photo != null ? `Có, tới ${num(e.photo)}%` : 'Không'}</td>
              <td data-label="Trẻ nhỏ"><span className={`chip ${KIDS_CHIP[e.kids]}`}>{KIDS_VI[e.kids]}</span></td>
              <td data-label="Độ bền"><span className={`chip ${OXID_CHIP[e.oxid]}`}>{OXID_VI[e.oxid]}</span></td>
              <td className="num" data-label="Hạn dùng">{e.months} tháng</td>
              <td className="small" data-label="Chất gây dị ứng chính">
                {Object.keys(e.parts).length
                  ? Object.entries(e.parts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ALLERGEN_VI[k as keyof typeof ALLERGEN_VI]} ${num(v)}%`).join(', ')
                  : 'Không có chất phải ghi riêng'}
              </td>
              <td className="small">
                {e.note}
                {e.caution && <div className="muted">Thận trọng: {e.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="muc-tong">Tổng tinh dầu theo loại sản phẩm</h2>
      <table className="compare-table">
        <thead><tr><th>Loại sản phẩm</th><th className="num">Tổng tinh dầu</th><th>Vì sao</th></tr></thead>
        <tbody>
          {CAPS.map((c) => (
            <tr key={c.key}>
              <td data-label="Loại sản phẩm">{c.label}</td>
              <td className="num" data-label="Tổng tinh dầu">{num(c.max)}%</td>
              <td className="small" data-label="Vì sao">{c.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="small">
        <li><strong>Hợp cho sản phẩm trẻ em.</strong> {names(pickEssentialOils({ kids: true }))}.</li>
        <li><strong>Không quang độc, dùng được cho sản phẩm ban ngày.</strong> {names(pickEssentialOils({ sunSafe: true }))}.</li>
        <li><strong>Để được lâu, không lo oxy hoá.</strong> {names(pickEssentialOils({ keeps: true }))}.</li>
      </ul>

      <h2 id="ghi-nhan">Chất gây dị ứng phải ghi nhãn</h2>
      <p className="small">
        Tinh dầu không chỉ là một dòng trên nhãn. Các chất thơm trong đó như linalool, limonene hay geraniol phải được ghi
        riêng khi vượt {num(LABEL_THRESHOLD['bôi lưu'])}% với sản phẩm bôi lưu và {num(LABEL_THRESHOLD['rửa trôi'])}% với
        sản phẩm rửa trôi. Từ 31 tháng 7 năm 2026, danh sách này của châu Âu đã mở rộng lên hơn 80 chất, và nhiều thị trường khác đi theo.
      </p>
      <p className="small">
        Ví dụ một kem dưỡng có 0,5% tinh dầu oải hương và 0,3% tinh dầu cam ngọt. Nhãn phải ghi thêm:
      </p>
      <table className="compare-table">
        <thead><tr><th>Chất</th><th className="num">Nồng độ trong thành phẩm</th><th>Từ tinh dầu nào</th></tr></thead>
        <tbody>
          {example.map((l) => (
            <tr key={l.allergen}>
              <td data-label="Chất">{l.name}</td>
              <td className="num" data-label="Nồng độ trong thành phẩm">{num(l.pct)}%</td>
              <td className="small" data-label="Từ tinh dầu nào">{l.from.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        <Link href="/lab">Phòng pha chế</Link> nay tự tính danh sách này cho công thức của bạn, và báo khi một tinh dầu
        vượt mức trên da hoặc vượt mức quang độc.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Giới hạn của IFRA cho bergamot ép lạnh và ngọc lan tây, theo bộ tiêu chuẩn IFRA bản sửa đổi thứ 51.</li>
        <li>Các mức tối đa trên da còn lại theo tài liệu an toàn tinh dầu phổ thông. Khi làm hàng bán ra thị trường, tra lại bản tiêu chuẩn gốc cho đúng nhóm sản phẩm của bạn.</li>
        <li>Ngưỡng ghi nhãn chất gây dị ứng và mốc 31 tháng 7 năm 2026 theo quy định của Uỷ ban châu Âu về chất gây dị ứng trong hương liệu.</li>
        <li>Tỉ lệ các chất thơm trong mỗi tinh dầu là khoảng điển hình, không phải số đo của lô bạn mua. Nếu cần con số chính xác, xin phiếu phân tích của nhà cung cấp.</li>
      </ul>
    </DocLayout>
  )
}
