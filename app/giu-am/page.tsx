import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import {
  GLYCERIN_TACK, HUMECTANTS, STICKY_TOTAL, TACK_VI,
  humectantIssues, pickHumectants, suggestHumectant,
} from '@/lib/humectants'

export const metadata: Metadata = {
  title: 'Chất giữ ẩm',
  description:
    'Bảng 22 chất giữ ẩm với liều thường dùng, độ dính, khoảng pH bền và nhiệt độ cho vào, cùng bốn lỗi hay gặp như allantoin kết tinh hay urê dậy mùi khai.',
  alternates: { canonical: '/giu-am' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

// Ví dụ chạy thật bằng chính hàm cảnh báo của Phòng pha chế
const examples = humectantIssues(
  [
    { id: 'ing_glycerin', pct: 12 },
    { id: 'ing_allantoin', pct: 1 },
    { id: 'ing_urea', pct: 5 },
    { id: 'ing_sodium_hyaluronate', pct: 1 },
  ],
  { ph: 6.5, oilPct: 0 },
).filter((i) => i.id !== 'cho-vao-nguoi')

export default function HumectantsPage() {
  return (
    <DocLayout
      title="Chất giữ ẩm"
      lead="Chất giữ ẩm hút nước về lớp sừng, nhưng giữ được nước lại là việc của dầu và sáp. Trang này so sánh 22 chất theo độ dính, khoảng pH bền và nhiệt độ cho vào, vì đó mới là những thứ quyết định mẻ của bạn có bết, có lợn cợn hay có dậy mùi khai hay không."
      toc={[
        { id: 'giu-am-khac-khoa-am', label: 'Giữ ẩm khác khoá ẩm' },
        { id: 'bang-giu-am', label: `Bảng ${HUMECTANTS.length} chất giữ ẩm` },
        { id: 'chon-the-nao', label: 'Chọn thế nào' },
        { id: 'loi-hay-gap', label: 'Bốn lỗi hay gặp' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="giu-am-khac-khoa-am">Giữ ẩm khác khoá ẩm</h2>
      <p>
        Chất giữ ẩm là nam châm hút nước. Nó kéo nước từ không khí và từ lớp dưới của da lên lớp sừng, nhờ vậy da căng
        và mềm ngay sau khi bôi. Chất khoá ẩm thì khác hẳn: dầu, bơ và sáp nằm thành màng mỏng chặn nước bay hơi.
      </p>
      <p>
        Một công thức chỉ toàn chất giữ ẩm hoạt động được ở Việt Nam phần lớn thời gian, vì không khí ngoài trời đã ẩm
        sẵn. Nhưng trong phòng máy lạnh hoặc trên chuyến bay dài, không khí khô hơn da, nên nước mà chất giữ ẩm hút được
        lại bay đi, thậm chí kéo thêm nước từ lớp sừng ra. Đó là lý do một serum HA bôi riêng đôi khi làm da căng rồi
        khô hơn lúc đầu. Cách sửa không phải là bớt HA, mà là bôi một lớp kem hoặc vài giọt dầu lên trên.
      </p>
      <p>
        Chuyện thứ hai là cho nhiều không tốt hơn. Glycerin trên khoảng 5% đã bắt đầu dính tay, và tổng chất giữ ẩm
        trên {num(STICKY_TOTAL)}% thì sản phẩm lâu thấm, bết trong thời tiết nóng. Trộn ba bốn chất mỗi thứ vài phần
        trăm cho cảm giác dễ chịu hơn hẳn so với dồn hết vào một chất.
      </p>

      <h2 id="bang-giu-am">Bảng {HUMECTANTS.length} chất giữ ẩm</h2>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Chất</th>
            <th className="num">Liều</th>
            <th>Độ dính</th>
            <th className="num">pH bền</th>
            <th>Cách dùng và lưu ý</th>
          </tr>
        </thead>
        <tbody>
          {HUMECTANTS.map((h) => (
            <tr key={h.id}>
              <td>
                <Link href={`/ingredients/${h.id}`}>{h.name}</Link>
                <div className="muted small">{h.inci}</div>
              </td>
              <td className="num" data-label="Liều">{num(h.min)}–{num(h.max)}%</td>
              <td data-label="Độ dính">
                <span className={`chip ${h.tack === 0 ? 'ev-strong' : h.tack === 1 ? 'ev-moderate' : 'ev-emerging'}`}>{TACK_VI[h.tack]}</span>
                {h.natural ? <div className="muted small">thiên nhiên</div> : null}
              </td>
              <td className="num" data-label="pH bền">{num(h.phMin)}–{num(h.phMax)}</td>
              <td className="small">
                {h.how}
                {h.heat != null && <div className="muted">Cho vào dưới {num(h.heat)} °C.</div>}
                {h.extra.length > 0 && <div className="muted">Còn dùng để: {h.extra.join(', ')}.</div>}
                {h.caution && <div className="muted">Thận trọng: {h.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="chon-the-nao">Chọn thế nào</h2>
      <ul className="small">
        <li><strong>Kem dưỡng thường ngày.</strong> {suggestHumectant({ ph: 5.5 })}</li>
        <li><strong>Serum muốn thật ráo.</strong> {suggestHumectant({ ph: 5.5, light: true })}</li>
        <li><strong>Chỉ dùng nguyên liệu thiên nhiên.</strong> {pickHumectants({ natural: true, maxTack: 1, limit: 4 }).map((h) => h.name).join(', ')}.</li>
        <li><strong>Công thức pH cao, như dầu gội hoặc kem cạo râu.</strong> {pickHumectants({ ph: 8, limit: 4 }).map((h) => h.name).join(', ')}. Urê và mật ong thì không hợp, vì cả hai đều hỏng ở pH đó.</li>
        <li><strong>Muốn hệ bảo quản nhẹ gánh.</strong> {pickHumectants({ extra: 'tăng lực bảo quản' }).map((h) => h.name).join(', ')}, dùng 3–5%.</li>
      </ul>
      <p className="small">
        Dù chọn gì thì cũng nhớ phần còn lại: 2–5% một chất khoá ẩm như squalane, bơ hạt mỡ hay dầu jojoba.{' '}
        <Link href="/dau-nen">Bảng dầu nền</Link> có sẵn để chọn.
      </p>

      <h2 id="loi-hay-gap">Bốn lỗi hay gặp</h2>
      <p className="small">
        Bốn cảnh báo dưới đây do chính <Link href="/lab">Phòng pha chế</Link> sinh ra khi gặp một công thức có{' '}
        {num(12)}% glycerin, 1% allantoin, 5% urê và 1% HA ở pH 6,5. Bạn sẽ thấy đúng những dòng này khi pha công thức
        tương tự.
      </p>
      <table className="compare-table actives-table">
        <thead><tr><th>Lỗi</th><th>Vì sao</th><th>Cách sửa</th></tr></thead>
        <tbody>
          {examples.map((e) => (
            <tr key={e.id}>
              <td className="small"><strong>{e.title}</strong></td>
              <td className="small" data-label="Vì sao">{e.why}</td>
              <td className="small" data-label="Cách sửa">{e.fix}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        Hai con số dễ quên nhất: allantoin chỉ tan 0,5% trong nước, và glycerin trên {num(GLYCERIN_TACK)}% thì dính rõ
        ở khí hậu nóng ẩm. Cả hai đều không phải giới hạn pháp lý, chỉ là giới hạn vật lý và giới hạn của cảm giác khi
        bôi.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Giới hạn tan 0,5% và chuyện kết tinh của allantoin: tài liệu sản phẩm của Lotioncrafter.</li>
        <li>Khoảng pH 4–7, mức 1–5% và ngưỡng 70 °C của panthenol: hướng dẫn kỹ thuật D-panthenol của nhà sản xuất.</li>
        <li>Urê cần đệm pH dưới 5,5, sinh amoniac khi pH vượt 6 và nên cho vào dưới 40 °C: tài liệu phát triển sữa dưỡng thể urê của phòng công thức.</li>
        <li>Phân loại khối lượng phân tử HA, loại thấp dưới 100 nghìn Da và loại cao từ 2 triệu Da: bảng phân loại của nhà sản xuất natri hyaluronat.</li>
        <li>Ngưỡng dính của glycerin quanh 5% và nguyên tắc ghép chất giữ ẩm với chất khoá ẩm: hướng dẫn cân bằng ẩm của phòng công thức.</li>
        <li>Khoảng liều là mức thường dùng theo tài liệu nhà cung cấp, không phải giới hạn pháp lý. Giới hạn pháp lý của EU cho từng chất nằm trong trang nguyên liệu.</li>
      </ul>
    </DocLayout>
  )
}
