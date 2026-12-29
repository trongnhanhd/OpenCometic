import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import { BUTTERS, FORMS, GRAIN_VI, WAXES, pickWaxes, suggestWax, waxSwap } from '@/lib/waxes'

export const metadata: Metadata = {
  title: 'Sáp và bơ',
  description:
    'Điểm nóng chảy và lực làm cứng của 15 loại sáp, 9 loại bơ cùng nguy cơ kết hạt, tỷ lệ sáp cho son thỏi và balm, và cách quy đổi khi thay sáp ong bằng sáp thực vật.',
  alternates: { canonical: '/sap-va-bo' },
}

const num = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

const swaps = [
  waxSwap('ing_beeswax', 'ing_candelilla_wax', 20),
  waxSwap('ing_beeswax', 'ing_carnauba_wax', 20),
  waxSwap('ing_beeswax', 'ing_rice_bran_wax', 20),
  waxSwap('ing_candelilla_wax', 'ing_beeswax', 10),
].filter((x) => x !== null)

export default function WaxesPage() {
  return (
    <DocLayout
      title="Sáp và bơ"
      lead="Một thỏi son đứng được là nhờ sáp, không phải nhờ bơ. Mỗi loại sáp có lực làm cứng khác nhau, nên thay sáp ong bằng sáp candelilla theo tỷ lệ một đổi một là ra thỏi cứng như nến. Trang này gom điểm nóng chảy, lực làm cứng và nguy cơ kết hạt của từng loại, cùng tỷ lệ cho từng dạng sản phẩm."
      toc={[
        { id: 'cung-tu-dau', label: 'Độ cứng đến từ đâu' },
        { id: 'bang-sap', label: `Bảng ${WAXES.length} loại sáp` },
        { id: 'bang-bo', label: `Bảng ${BUTTERS.length} loại bơ` },
        { id: 'ty-le-va-quy-doi', label: 'Tỷ lệ và cách quy đổi' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="cung-tu-dau">Độ cứng đến từ đâu</h2>
      <p>
        <strong>Sáp dựng khung, bơ chỉ làm đặc.</strong> Thêm bơ vào một công thức lỏng thì được thứ sền sệt như kem,
        còn thêm sáp mới được thứ đứng thành thỏi. Vì vậy khi thỏi son của bạn mềm, việc cần làm là tăng sáp hoặc đổi
        sang sáp cứng hơn, chứ không phải tăng bơ.
      </p>
      <p>
        <strong>Lực làm cứng của mỗi loại sáp một khác.</strong> Lấy sáp ong làm mốc 1 thì sáp candelilla khoảng 2 và
        sáp carnauba khoảng 3. Đây là lỗi hay gặp nhất khi người làm chuyển sang công thức thuần chay: thay 20% sáp ong
        bằng 20% candelilla, rồi không hiểu vì sao thỏi son kéo không ra màu.
      </p>
      <p>
        <strong>Điểm nóng chảy quyết định sản phẩm sống được ở đâu.</strong> Sáp quả sơn chảy từ 48 °C, nghe thì xa,
        nhưng cốp xe máy buổi trưa ở Sài Gòn thừa sức đạt mức đó. Với khí hậu Việt Nam, thỏi son nên có ít nhất một
        loại sáp chảy trên 75 °C: {pickWaxes({ minMelt: 75 }).map((w, i) => <span key={w.id}>{i > 0 && ', '}<Link href={`/ingredients/${w.id}`}>{w.name}</Link></span>)}.
      </p>
      <p>
        <strong>Bơ kết hạt không phải là bơ hỏng.</strong> Phần stearic trong bơ shea kết tinh lại và nở to dần, nên mẻ
        để nguội chậm sờ thấy lạo xạo sau vài tuần. Cách tránh là đun tan hẳn tới khoảng 75 °C, giữ 15 phút cho tan hết
        mầm tinh thể, rồi làm nguội nhanh. Trộn bơ shea với nhiều dầu dừa hay dầu babassu càng dễ sinh hạt, vì mạch béo
        dài ngắn lệch nhau thì xếp không khít.
      </p>

      <h2 id="bang-sap">Bảng {WAXES.length} loại sáp</h2>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Sáp</th>
            <th className="num">Nóng chảy</th>
            <th className="num">Lực làm cứng</th>
            <th className="num">Liều</th>
            <th>Cảm giác, cách dùng và lưu ý</th>
          </tr>
        </thead>
        <tbody>
          {WAXES.map((w) => (
            <tr key={w.id}>
              <td>
                <Link href={`/ingredients/${w.id}`}>{w.name}</Link>
                <div className="muted small">{w.inci}</div>
                <div className="muted small">{w.kind}{w.vegan ? '' : ', không thuần chay'}</div>
              </td>
              <td className="num" data-label="Nóng chảy">{num(w.meltMin)}–{num(w.meltMax)} °C</td>
              <td className="num" data-label="Lực làm cứng">
                <span className={`chip ${w.power >= 2 ? 'ev-strong' : w.power >= 1 ? 'ev-moderate' : 'ev-emerging'}`}>×{num(w.power)}</span>
              </td>
              <td className="num" data-label="Liều">{num(w.min)}–{num(w.max)}%</td>
              <td className="small">
                <em>{w.feel}</em>
                <div>{w.how}</div>
                {w.caution && <div className="muted">Thận trọng: {w.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="bang-bo">Bảng {BUTTERS.length} loại bơ</h2>
      <table className="compare-table actives-table">
        <thead>
          <tr>
            <th>Bơ</th>
            <th className="num">Nóng chảy</th>
            <th>Kết hạt</th>
            <th className="num">Liều</th>
            <th>Cảm giác, cách dùng và lưu ý</th>
          </tr>
        </thead>
        <tbody>
          {BUTTERS.map((b) => (
            <tr key={b.id}>
              <td>
                <Link href={`/ingredients/${b.id}`}>{b.name}</Link>
                <div className="muted small">{b.inci}</div>
              </td>
              <td className="num" data-label="Nóng chảy">{num(b.meltMin)}–{num(b.meltMax)} °C</td>
              <td data-label="Kết hạt">
                <span className={`chip ${b.grain === 0 ? 'ev-strong' : b.grain === 1 ? 'ev-moderate' : 'ev-emerging'}`}>{GRAIN_VI[b.grain]}</span>
              </td>
              <td className="num" data-label="Liều">{num(b.min)}–{num(b.max)}%</td>
              <td className="small">
                <em>{b.feel}</em>
                <div>{b.how}</div>
                {b.caution && <div className="muted">Thận trọng: {b.caution}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="ty-le-va-quy-doi">Tỷ lệ và cách quy đổi</h2>
      <p className="small">
        Cột giữa là lượng sáp đã quy đổi về sáp ong. Nếu bạn dùng sáp khác thì chia cho lực làm cứng của nó: cần 20% quy
        đổi mà dùng candelilla thì chỉ cho 10%.
      </p>
      <table className="compare-table actives-table">
        <thead><tr><th>Dạng sản phẩm</th><th className="num">Sáp quy đổi</th><th>Dấu hiệu làm đúng</th></tr></thead>
        <tbody>
          {FORMS.map((f) => (
            <tr key={f.name}>
              <td className="small"><strong>{f.name}</strong></td>
              <td className="num" data-label="Sáp quy đổi">{num(f.min)}–{num(f.max)}%</td>
              <td className="small" data-label="Dấu hiệu làm đúng">{f.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">{suggestWax(FORMS[0].name)} Nếu làm bản thuần chay: {suggestWax(FORMS[0].name, true)}</p>
      <h3>Bốn phép quy đổi hay cần</h3>
      <ul className="small">
        {swaps.map((s) => <li key={s.line}>{s.line}</li>)}
      </ul>
      <p className="small">
        Sau mỗi lần đổi sáp, thử một mẻ nhỏ rồi để ở nhiệt độ phòng nóng nhất trong nhà một ngày. Hệ số quy đổi chỉ là
        điểm xuất phát, vì mỗi lô sáp một khác.{' '}
        <Link href="/lab">Phòng pha chế</Link> nay báo khi lượng sáp quá cứng hoặc quá mềm cho một thỏi, khi sáp cứng
        nhất vẫn chảy dưới 60 °C, khi bơ sẽ kết hạt, và khi balm khan nước lại có nguyên liệu mang nước.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Điểm nóng chảy của từng sáp: bảng kỹ thuật của nhà bán nguyên liệu mỹ phẩm, đối chiếu giữa hai nguồn.</li>
        <li>Sáp candelilla có lực làm cứng gấp đôi sáp ong, và son thỏi thường dùng khoảng 20% sáp ong: hướng dẫn công thức son dưỡng của nhà cung cấp.</li>
        <li>Cơ chế kết hạt của bơ shea, gồm chuyện tinh thể chuyển dạng dần và chuyện trộn với dầu mạch ngắn: tài liệu kỹ thuật của nhà sản xuất bơ.</li>
        <li>Điểm nóng chảy của các loại bơ: bảng so sánh bơ mỹ phẩm của nhà sản xuất.</li>
        <li>Các hệ số làm cứng ngoài candelilla là ước lượng theo hướng dẫn nhà cung cấp, phải thử mẻ nhỏ để chốt.</li>
      </ul>
    </DocLayout>
  )
}
