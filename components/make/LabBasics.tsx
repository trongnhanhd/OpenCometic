import type { ReactNode } from 'react'
import EquipIcon from './EquipIcon'

const TOOLS: { icon: string; name: ReactNode; text: ReactNode; more: { id: string; label: string }[] }[] = [
  {
    icon: 'eq_scale', name: <>Cân tiểu ly điện tử độ chia <code>0,01 g</code></>, more: [{ id: 'eq_scale', label: 'Cách dùng cân' }],
    text: <>Bắt buộc phải có độ chính xác đến 0,01 g (tải trọng tối đa 200 g hoặc 500 g) để cân các hoạt chất, tinh dầu và chất bảo quản dùng ở tỷ lệ cực nhỏ (<code>0,1%–0,5%</code>). Cân nhà bếp thông thường (độ chia 1 g) sẽ gây sai số nghiêm trọng.</>,
  },
  {
    icon: 'eq_beaker', name: 'Cốc đong thủy tinh chịu nhiệt (Beaker)', more: [{ id: 'eq_beaker', label: 'Cách dùng cốc' }],
    text: 'Nên có ít nhất 2–3 cốc loại 100 ml và 250 ml (thủy tinh Borosilicate chịu nhiệt) để tách riêng Pha nước và Pha dầu khi gia nhiệt.',
  },
  {
    icon: 'eq_thermometer', name: 'Nhiệt kế điện tử đầu dò (hoặc súng bắn nhiệt hồng ngoại)', more: [{ id: 'eq_thermometer', label: 'Cách dùng nhiệt kế' }],
    text: <>Dùng để kiểm soát nhiệt độ gia nhiệt (<code>70–75 °C</code> cho quá trình nhũ hóa) và xác định đúng thời điểm hạ nhiệt (<code>dưới 40 °C</code>) trước khi cho hoạt chất nhạy nhiệt vào.</>,
  },
  {
    icon: 'eq_ph_meter', name: 'Máy đo pH điện tử (hoặc Giấy đo pH 4 vạch màu)', more: [{ id: 'eq_ph_meter', label: 'Cách đo pH' }],
    text: 'Giấy quỳ 1 màu thông thường có sai số lớn. Nên dùng bút đo pH điện tử (đã hiệu chuẩn) hoặc giấy đo pH 4 chỉ thị màu dải 0–14.',
  },
  {
    icon: 'eq_stick_blender', name: 'Dụng cụ khuấy trộn', more: [{ id: 'eq_spatula', label: 'Cách khuấy tay' }, { id: 'eq_stick_blender', label: 'Cách dùng máy' }],
    text: (
      <ul className="tight-list">
        <li><strong>Đũa thủy tinh / Phới lồng mini silicon:</strong> Dùng cho dung dịch lỏng (Toner, Serum nền nước) hoặc khuấy nguội.</li>
        <li><strong>Máy đánh bọt cafe mini (Milk Frother) hoặc Máy đồng hóa cầm tay (Mini Homogenizer):</strong> Dùng để tạo nhũ tương (Kem dưỡng, Sữa dưỡng) giúp hạt dầu phân tán mịn và bền kết cấu.</li>
      </ul>
    ),
  },
]

const PHASES: { badge: ReactNode; tone?: string; name: string; en: string; body: ReactNode; more: { id: string; label: string }[] }[] = [
  {
    badge: 'A', name: 'Pha A: Pha Nước', en: 'Water Phase', more: [{ id: 't_disperse', label: 'Cách phân tán gôm, bột' }],
    body: (
      <>
        <p><strong>Thành phần:</strong> Nước cất, chiết xuất nước, chất giữ ẩm (Glycerin, Propanediol), chất tạo đặc (Xanthan Gum), chất càng hóa (Disodium EDTA).</p>
        <p><strong>Thao tác:</strong> Phân tán chất tạo đặc (nếu có) vào Glycerin trước khi đổ nước vào để tránh vón cục.</p>
      </>
    ),
  },
  {
    badge: 'B', tone: 'p-b', name: 'Pha B: Pha Dầu & Nhũ hóa', en: 'Oil & Emulsifier Phase', more: [{ id: 't_heat', label: 'Cách đun cách thủy' }],
    body: (
      <>
        <p><strong>Thành phần:</strong> Dầu nền thực vật, bơ dưỡng, este làm mềm (CCT, Squalane), sáp nhũ hóa (Olivem 1000, BTMS-50, Montanov 68).</p>
        <p><strong>Thao tác gia nhiệt</strong> (nếu làm kem/sữa dưỡng): Đặt cả cốc Pha A và cốc Pha B vào nồi đun cách thủy, gia nhiệt đồng thời đến khi cả hai pha đạt cùng mức nhiệt <strong>70–75 °C</strong> và sáp nhũ hóa tan chảy hoàn toàn.</p>
      </>
    ),
  },
  {
    badge: 'A+B', tone: 'p-b wide', name: 'Quá trình Nhũ hóa', en: 'Emulsification', more: [{ id: 't_emulsify', label: 'Lỗi hay gặp khi nhũ hóa' }],
    body: (
      <ol className="tight-list">
        <li>Đổ từ từ Pha B vào Pha A (hoặc ngược lại tùy chỉ dẫn của chất nhũ hóa) trong khi đang giữ nhiệt.</li>
        <li>Dùng máy khuấy tốc độ cao đánh liên tục trong <strong>2–3 phút</strong> cho đến khi hỗn hợp chuyển sang dạng sữa trắng đồng nhất.</li>
        <li>Chuyển sang khuấy nhẹ nhàng bằng tay trong quá trình làm nguội để tránh tạo bọt khí.</li>
      </ol>
    ),
  },
  {
    badge: 'C', tone: 'p-c', name: 'Pha C: Pha Nguội, Hoạt chất & Bảo quản', en: 'Cool-down Phase', more: [{ id: 't_cool', label: 'Cách hạ nhiệt' }, { id: 't_ph', label: 'Cách chỉnh pH' }],
    body: (
      <>
        <p><strong>Thành phần:</strong> Hoạt chất nhạy nhiệt (Niacinamide, Panthenol, Vitamin E, Chiết xuất thực vật), chất bảo quản, tinh dầu/hương liệu và dung dịch chỉnh pH.</p>
        <p><strong>Thao tác:</strong> Chỉ thêm Pha C khi nhiệt độ hỗn hợp đã hạ xuống <strong>dưới 40 °C</strong> (sờ ngoài thành cốc chỉ còn ấm nhẹ). Khuấy đều nhẹ nhàng sau mỗi lần thêm từng chất.</p>
      </>
    ),
  },
]

const More = ({ links }: { links: { id: string; label: string }[] }) => <p className="small basic-more">{links.map((l) => <a key={l.id} href={`#${l.id}`}>{l.label}</a>)}</p>

/** Phần mở đầu trang Dụng cụ: năm dụng cụ phải có, rồi thứ tự làm theo Pha A, B, C. Mỗi mục dẫn xuống thẻ chi tiết bên dưới. */
export default function LabBasics() {
  return (
    <>
      <section aria-labelledby="thiet-yeu">
        <h2 id="thiet-yeu">1. Danh mục Dụng cụ Thiết yếu</h2>
        <ol className="basics">
          {TOOLS.map((t, i) => (
            <li key={t.icon} className="card">
              <EquipIcon id={t.icon} size={56} />
              <div>
                <h3>{i + 1}. {t.name}</h3>
                <div className="basic-text">{t.text}</div>
                <More links={t.more} />
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="cac-pha">
        <h2 id="cac-pha">2. Kỹ thuật Pha chế Theo Thứ tự Các Pha (A – B – C)</h2>
        <p>Hầu hết các công thức mỹ phẩm chuyên nghiệp đều được chia thành các <strong>Pha (Phase)</strong> dựa trên tính tan và độ bền nhiệt của nguyên liệu:</p>
        <ol className="basics">
          {PHASES.map((p) => (
            <li key={p.name} className="card">
              <span className={`phase-badge ${p.tone ?? ''}`} aria-hidden="true">{p.badge}</span>
              <div>
                <h3>{p.name} <span className="small muted">({p.en})</span></h3>
                <div className="basic-text">{p.body}</div>
                <More links={p.more} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
