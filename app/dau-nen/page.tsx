import type { Metadata } from 'next'
import Link from '@/components/Link'
import DocLayout from '@/components/DocLayout'
import { KEEPERS, KEEP_NOTE, OILS, STORAGE, type CarrierOil, type Keep } from '@/lib/carrier-oils'

export const metadata: Metadata = {
  title: 'Dầu nền và độ bền',
  description: 'Bảng 42 dầu nền và bơ thực vật: thành phần axit béo, chỉ số iod, hạn dùng, cảm giác trên da, cách giữ dầu lâu hỏng trong khí hậu nóng ẩm.',
  alternates: { canonical: '/dau-nen' },
}

const KEEP_ORDER: Record<Keep, number> = { 'bền': 0, 'vừa': 1, 'mau ôi': 2 }
const KEEP_CHIP: Record<Keep, string> = { 'bền': 'ev-strong', 'vừa': 'ev-moderate', 'mau ôi': 'ev-emerging' }

/** Các nhóm axit béo đáng kể của một dầu, nhiều nhất trước */
function fatMain(o: CarrierOil) {
  return ([['oleic', o.fat.oleic], ['linoleic', o.fat.linoleic], ['alpha-linolenic', o.fat.linolenic], ['béo no', o.fat.sat], ['khác', o.fat.other]] as [string, number][])
    .filter(([, v]) => v >= 8)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${v}%`)
    .join(', ')
}

const sorted = [...OILS].sort((a, b) => KEEP_ORDER[a.keep] - KEEP_ORDER[b.keep] || a.iodine[1] - b.iodine[1])

export default function CarrierOilsPage() {
  return (
    <DocLayout
      title="Dầu nền và độ bền"
      lead="Dầu nào để được lâu, dầu nào ôi sau vài tháng, và vì sao. Số liệu axit béo cùng chỉ số iod cho từng dầu nền và bơ thực vật có trong thư viện."
      toc={[
        { id: 'vi-sao-dau-oi', label: 'Vì sao dầu ôi' },
        { id: 'bang-dau-nen', label: `Bảng ${OILS.length} dầu nền và bơ` },
        { id: 'giu-dau-lau-hong', label: 'Giữ dầu lâu hỏng' },
        { id: 'chon-dau-theo-da', label: 'Chọn dầu theo da' },
        { id: 'nguon', label: 'Nguồn' },
      ]}
    >
      <h2 id="vi-sao-dau-oi">Vì sao dầu ôi</h2>
      <p>
        Mỗi nối đôi trên chuỗi axit béo là một chỗ cho oxy tấn công. Dầu nhiều axit linoleic và alpha-linolenic có nhiều nối đôi
        nên hút oxy nhanh, sinh mùi ngai ngái cùng những aldehyd có thể gây kích ứng da. Nhiệt, ánh sáng, không khí trong chai vơi
        và vết kim loại như sắt hay đồng đều đẩy phản ứng đi nhanh hơn, nên ở khí hậu nóng ẩm một mẻ kem tự làm có thể hỏng mùi
        trước cả khi chất bảo quản hết tác dụng.
      </p>
      <p>
        <strong>Chỉ số iod</strong> đếm số nối đôi đó: càng cao càng mau ôi. Dưới 70 là dầu rất bền, trên 130 là dầu cần giữ lạnh và dùng nhanh.
        Hai ngoại lệ đáng nhớ nằm ngay trong bảng: dầu jojoba có chỉ số iod quanh 80 mà vẫn để được nhiều năm vì nó là sáp lỏng chứ không
        phải triglyceride thường, còn dầu meadowfoam bền nhờ mạch rất dài. Vì vậy hãy đọc cột chỉ số iod cùng cột độ bền, đừng đọc riêng một cột.
      </p>
      <ul className="small">
        {(['bền', 'vừa', 'mau ôi'] as Keep[]).map((k) => (
          <li key={k}><span className={`chip ${KEEP_CHIP[k]}`}>{k}</span> {KEEP_NOTE[k]}</li>
        ))}
      </ul>

      <h2 id="bang-dau-nen">Bảng {OILS.length} dầu nền và bơ</h2>
      <p className="muted small">
        Phần trăm axit béo là khoảng điển hình, thay đổi theo giống cây, vùng trồng và cách ép. Hạn dùng tính cho chai chưa mở nắp,
        để nơi mát tránh sáng. Bấm tên dầu để xem trang nguyên liệu, nơi có chỉ số bít tắc và nơi bán.
      </p>
      <table className="compare-table actives-table">
        <thead><tr><th>Dầu</th><th>Độ bền</th><th>Axit béo chính</th><th className="num">Chỉ số iod</th><th>Cảm giác</th><th>Dùng khi nào và lưu ý</th></tr></thead>
        <tbody>
          {sorted.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/ingredients/${o.id}`}>{o.name}</Link><div className="muted small">{o.inci}</div></td>
              <td data-label="Độ bền">
                <span className={`chip ${KEEP_CHIP[o.keep]}`}>{o.keep}</span>
                <div className="muted small">{o.months[0]}–{o.months[1]} tháng</div>
              </td>
              <td data-label="Axit béo" className="small">{fatMain(o)}</td>
              <td className="num" data-label="Chỉ số iod">{o.iodine[0]}–{o.iodine[1]}</td>
              <td data-label="Cảm giác">{o.feel}</td>
              <td className="small">
                {o.how}
                {o.special && <div className="muted">{o.special}</div>}
                {o.caution && <div className="muted">Thận trọng: {o.caution}</div>}
                {o.chill && <div className="muted">Nên để ngăn mát tủ lạnh.</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 id="giu-dau-lau-hong">Giữ dầu lâu hỏng</h2>
      <p>
        Chất chống oxy hoá không cứu được dầu đã ôi, chỉ làm chậm quá trình khi cho vào từ sớm. Chúng cũng không thay chất bảo quản:
        chất bảo quản lo vi sinh trong pha nước, còn những chất dưới đây lo phần dầu.
      </p>
      <table className="compare-table actives-table">
        <thead><tr><th>Chất</th><th className="num">Liều</th><th>Cách dùng</th></tr></thead>
        <tbody>
          {KEEPERS.map((k) => (
            <tr key={k.inci}>
              <td>{k.name}<div className="muted small">{k.inci}</div></td>
              <td className="num" data-label="Liều">{k.pct}</td>
              <td className="small">{k.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="small">{STORAGE.map((s) => <li key={s}>{s}</li>)}</ul>

      <h2 id="chon-dau-theo-da">Chọn dầu theo da</h2>
      <ul className="small">
        <li><strong>Da dầu, da mụn.</strong> Bã nhờn của da mụn thường ít axit linoleic, nên các dầu nhiều linoleic như dầu hạt nho, dầu rum,
          dầu hướng dương hay dầu chanh dây được ưa dùng. Đổi lại chúng mau ôi, nên mua chai nhỏ và giữ mát.</li>
        <li><strong>Da khô, da lớn tuổi.</strong> Dầu nhiều oleic và bơ thực vật giữ ẩm lâu hơn: dầu marula, dầu chùm ngây, dầu hạt trà, bơ shea, bơ xoài.</li>
        <li><strong>Da nhạy cảm.</strong> Chọn dầu ít mùi và ít thành phần lạ: squalane, triglyceride caprylic/capric, dầu hạt mơ.
          Tránh dầu màu sẫm mùi mạnh như mù u hay thì là đen cho tới khi đã thử trên vùng da nhỏ.</li>
        <li><strong>Muốn công thức để được lâu.</strong> Lấy nhóm bền làm phần lớn pha dầu, rồi thêm 5–10% dầu đặc biệt mau ôi nếu cần tác dụng riêng của nó.</li>
        <li><strong>Dị ứng hạt.</strong> Dầu hạnh nhân, mắc ca, mù u và nhiều dầu hạt cây khác không hợp người dị ứng hạt; squalane và dầu hướng dương là lựa chọn thay thế.</li>
      </ul>
      <p className="small">
        Trình soạn công thức ở <Link href="/lab">phòng thí nghiệm</Link> kiểm tra giới hạn pháp lý và cảnh báo cho cả công thức;
        trang <Link href="/nen">Chọn nền</Link> giúp chọn dạng nền trước khi chọn dầu.
      </p>

      <h2 id="nguon">Nguồn</h2>
      <ul className="small">
        <li>Thành phần axit béo và chỉ số iod: Codex Alimentarius CXS 210 cho dầu thực vật, bảng dữ liệu kỹ thuật của nhà cung cấp và các bài phân tích đã công bố cho từng loại hạt.</li>
        <li>Bơ kokum, bơ murumuru và bơ cupuaçu: các phân tích axit béo cho thấy kokum rất nhiều axit stearic (55–65%) với điểm chảy 34–40 °C, murumuru nhiều lauric và myristic, cupuaçu nhiều stearic và arachidic.</li>
        <li>Cơ chế ôi hoá chất béo và vai trò của kim loại vết: tài liệu tổng quan về oxy hoá lipid trong mỹ phẩm và thực phẩm.</li>
        <li>Danby SG và cộng sự, so sánh dầu ô liu và dầu hướng dương trên hàng rào da người, Pediatric Dermatology 2013.</li>
        <li>Downing DT và cộng sự, axit linoleic trong bã nhờn của người bị mụn, Journal of the American Academy of Dermatology 1986.</li>
        <li>Chỉ số bít tắc của từng dầu lấy theo trang nguyên liệu của OpenCosmetic, dựa trên các thử nghiệm tai thỏ và chỉ mang tính tham khảo.</li>
      </ul>
    </DocLayout>
  )
}
