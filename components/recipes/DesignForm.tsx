import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import type { SkinProfile } from '@/components/SkinProfileFields'
import { CATEGORY, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE } from '@/lib/labels'
import { createRequest } from '@/app/exclusive/actions'

const TIERS: { key: string; icon: IconName; title: string; line: string; delivery: string }[] = [
  { key: 'recipe', icon: 'science', title: 'Công thức', line: 'Tỷ lệ, quy trình, ghi chú thiết kế', delivery: 'Nhận trên trang' },
  { key: 'kit', icon: 'inventory_2', title: 'Công thức + nguyên liệu', line: 'Thêm bộ nguyên liệu cân sẵn một mẻ', delivery: 'Giao tận nhà' },
  { key: 'product', icon: 'spa', title: 'Sản phẩm làm sẵn', line: 'Đóng hũ, nhãn thành phần và hạn dùng', delivery: 'Giao tận nhà' },
]
const CAT_ICON: Record<string, IconName> = { face_care: 'face', skin_care: 'water_drop', body_care: 'spa', lip_care: 'sentiment_satisfied', hair_care: 'content_cut', other: 'science' }
const FORMS = ['Serum', 'Kem dưỡng', 'Toner', 'Sữa rửa mặt', 'Dầu dưỡng', 'Mặt nạ', 'Son dưỡng', 'Bơ dưỡng thể', 'Dầu gội']
const GOALS = ['Cấp ẩm', 'Làm dịu', 'Giảm mụn', 'Kiểm soát dầu', 'Sáng da, mờ thâm', 'Chống lão hoá', 'Phục hồi da', 'Chống nắng hỗ trợ']
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const SENS_LEVEL: Record<string, number> = { low: 1, medium: 2, high: 3 }

/** Biểu mẫu đặt thiết kế công thức riêng: chọn bằng thẻ, thanh và nút, ít ô gõ */
export default function DesignForm({ skins, skin }: { skins: SkinProfile[]; skin: SkinProfile | null }) {
  return (
    <form key={skin?.id ?? 'trong'} action={createRequest} className="card design-form exclusive-form" id="dat-thiet-ke">
      <div className="design-head">
        <span className="design-badge"><Icon name="design_services" /></span>
        <div>
          <h2>Đặt thiết kế công thức riêng</h2>
          <p className="small muted mt-0">Chọn gói, mục đích và hồ sơ da. Ban quản trị báo giá, người thiết kế soạn công thức và công thức được kiểm duyệt an toàn.</p>
        </div>
        <Link className="design-close" href="/?tab=pro" aria-label="Đóng"><Icon name="close" /></Link>
      </div>

      <section className="design-step">
        <h3><span className="step-no">1</span> Gói thiết kế</h3>
        <div className="tile-pick three">
          {TIERS.map((t, i) => (
            <label key={t.key} className="tile-opt">
              <input type="radio" name="request_type" value={t.key} defaultChecked={i === 0} />
              <span className="tile-body">
                <Icon name={t.icon} />
                <strong>{t.title}</strong>
                <span className="tiny muted">{t.line}</span>
                <span className="tile-tag tiny">{t.key === 'recipe' ? <Icon name="check_circle" /> : <Icon name="local_shipping" />} {t.delivery}</span>
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="design-step">
        <h3><span className="step-no">2</span> Mục đích công thức</h3>
        <div className="tile-pick six">
          {Object.entries(CATEGORY).map(([k, v]) => (
            <label key={k} className="tile-opt small-tile">
              <input type="radio" name="category" value={k} defaultChecked={k === 'face_care'} required />
              <span className="tile-body"><Icon name={CAT_ICON[k] ?? 'science'} /><span>{cap(v.replace('Chăm sóc ', ''))}</span></span>
            </label>
          ))}
        </div>
        <p className="pick-label">Dạng sản phẩm</p>
        <div className="check-chips">
          {FORMS.map((f, i) => (
            <label key={f} className="check-chip radio"><input type="radio" name="product_form" value={f} defaultChecked={i === 0} /><span>{f}</span></label>
          ))}
          <label className="check-chip radio"><input type="radio" name="product_form" value="other" /><span>Khác</span></label>
          <input className="chip-input span2" name="product_form_other" maxLength={120} placeholder="Dạng khác, ví dụ: xịt khoáng" aria-label="Dạng sản phẩm khác" />
        </div>
        <p className="pick-label">Bạn muốn sản phẩm giúp gì?</p>
        <div className="check-chips">
          {GOALS.map((g) => <label key={g} className="check-chip"><input type="checkbox" name="goal_tags" value={g} /><span>{g}</span></label>)}
        </div>
        <textarea name="goals" maxLength={2000} rows={2} placeholder="Mô tả thêm (không bắt buộc): mùi, kết cấu, thời điểm dùng, sản phẩm từng thích" className="w-full mt-s" />
        <div className="only-kit design-sub">
          <label className="field"><span>Khối lượng một mẻ</span><input name="size_kit" maxLength={40} placeholder="100 g" /></label>
          <label className="field"><span>Số bộ</span><input name="qty_kit" type="number" min={1} max={20} defaultValue={1} /></label>
          <label className="check-chip"><input type="checkbox" name="include_equipment" /><span>Kèm bộ dụng cụ</span></label>
        </div>
        <div className="only-product design-sub">
          <label className="field"><span>Dung tích mỗi hũ</span><input name="size_product" maxLength={40} placeholder="30 ml" /></label>
          <label className="field"><span>Số hũ</span><input name="qty_product" type="number" min={1} max={20} defaultValue={1} /></label>
        </div>
      </section>

      <section className="design-step">
        <h3><span className="step-no">3</span> Hồ sơ da</h3>
        {skins.length > 0 ? (
          <nav className="chips skin-pick" aria-label="Điền từ hồ sơ da">
            <span className="muted small">Điền từ hồ sơ:</span>
            {skins.map((p) => p.id === skin?.id
              ? <span key={p.id} className="chip active" aria-current="true"><Icon name="face" /> {p.name}</span>
              : <Link key={p.id} className="chip" href={`/?tab=pro&dat=1&hs=${p.id}#dat-thiet-ke`}><Icon name="face" /> {p.name}</Link>)}
          </nav>
        ) : (
          <p className="small muted mt-0">Mẹo: lưu <Link href="/my/skin">hồ sơ da</Link> để lần sau chỉ cần một chạm.</p>
        )}
        <p className="pick-label">Loại da</p>
        <div className="seg-bar" role="radiogroup" aria-label="Loại da">
          {Object.entries(SKIN_TYPE).map(([k, v]) => (
            <label key={k}><input type="radio" name="skin_type" value={k} required defaultChecked={skin?.skin_type === k} /><span>{cap(v.replace('Da ', ''))}</span></label>
          ))}
        </div>
        <p className="pick-label">Độ nhạy cảm</p>
        <div className="seg-bar level" role="radiogroup" aria-label="Độ nhạy cảm">
          {Object.entries(SENSITIVITY).map(([k, v]) => (
            <label key={k}>
              <input type="radio" name="sensitivity" value={k} defaultChecked={(skin?.sensitivity ?? 'low') === k} />
              <span><i className="lv" aria-hidden="true">{[1, 2, 3].map((n) => <b key={n} className={n <= SENS_LEVEL[k] ? 'on' : ''} />)}</i>{v}</span>
            </label>
          ))}
        </div>
        <p className="pick-label">Vấn đề da</p>
        <div className="check-chips">
          {Object.entries(CONCERN_SHORT).filter(([k]) => k !== 'other').map(([k, v]) => (
            <label key={k} className="check-chip" title={CONCERN[k]}><input type="checkbox" name="concerns" value={k} defaultChecked={skin?.concerns.includes(k)} /><span>{v}</span></label>
          ))}
        </div>
        <p className="pick-label">Ưu tiên</p>
        <div className="check-chips">
          {Object.entries(PREFERENCE_SHORT).map(([k, v]) => (
            <label key={k} className="check-chip" title={PREFERENCE[k]}><input type="checkbox" name="preferences" value={k} defaultChecked={skin?.preferences.includes(k)} /><span>{v}</span></label>
          ))}
          <label className="check-chip warn span2"><input type="checkbox" name="pregnant_or_nursing" defaultChecked={skin?.pregnant_or_nursing} /><span>Đang mang thai / cho con bú</span></label>
        </div>
        <details className="design-more">
          <summary>Thêm chi tiết: dị ứng, sản phẩm đang dùng, khí hậu</summary>
          <div className="design-sub three-col">
            <label className="field"><span>Dị ứng, chất từng kích ứng</span><input name="allergies" maxLength={1000} defaultValue={skin?.allergies ?? ''} placeholder="tinh dầu cam, dầu hạnh nhân" /></label>
            <label className="field"><span>Sản phẩm đang dùng</span><input name="current_products" maxLength={1000} defaultValue={skin?.current_products ?? ''} placeholder="retinol, AHA/BHA, kem chống nắng" /></label>
            <label className="field"><span>Khí hậu, môi trường</span><input name="climate" maxLength={200} defaultValue={skin?.climate ?? ''} placeholder="TP.HCM nóng ẩm, phòng máy lạnh" /></label>
          </div>
        </details>
      </section>

      <section className="design-step only-ship">
        <h3><span className="step-no">4</span> Giao hàng</h3>
        <div className="design-sub three-col">
          <label className="field"><span>Người nhận</span><input name="ship_name" maxLength={120} autoComplete="name" /></label>
          <label className="field"><span>Số điện thoại</span><input name="ship_phone" type="tel" maxLength={20} autoComplete="tel" /></label>
          <label className="field"><span>Địa chỉ</span><input name="ship_address" maxLength={500} autoComplete="street-address" placeholder="Số nhà, đường, phường, tỉnh" /></label>
        </div>
      </section>

      <div className="design-foot">
        <label className="small consent-line">
          <input type="checkbox" name="consent" required /> Đồng ý để OpenCosmetic lưu hồ sơ da (và địa chỉ nếu có) để thiết kế; chỉ bạn và ban quản trị xem được (<Link href="/privacy">quyền riêng tư</Link>).
        </label>
        <button className="btn pill" type="submit"><Icon name="design_services" /> Gửi yêu cầu thiết kế</button>
      </div>
      <p className="tiny muted mb-0"><Icon name="warning" /> Mỹ phẩm tự làm, không phải tư vấn y khoa. Da đang tổn thương hoặc bệnh da nên gặp bác sĩ da liễu. Luôn thử trên vùng da nhỏ 24–48 giờ.</p>
    </form>
  )
}
