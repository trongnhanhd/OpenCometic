import Link from '@/components/Link'
import { CATEGORY, PRODUCT_TYPE, SKIN } from '@/lib/labels'
import { REGIONS } from '@/lib/legal'
import { AVOID, type Avoid } from '@/lib/design'
import type { DesignPlan } from '@/lib/design-plan'
import type { EditorState } from '@/lib/editor'

/** Bước 1: yêu cầu của sản phẩm. Mọi gợi ý nguyên liệu, kiểm pháp lý và giá vốn ở các bước sau dựa vào đây. */
export default function BriefStep({ s, set, toggle, setDesign }: {
  s: EditorState
  set: <K extends keyof EditorState>(k: K, v: EditorState[K]) => void
  toggle: (k: 'skin_types' | 'target_regions', id: string) => void
  setDesign: (patch: Partial<DesignPlan>) => void
}) {
  const avoid = s.design.avoid
  const flip = (a: Avoid) => setDesign({ avoid: avoid.includes(a) ? avoid.filter((x) => x !== a) : [...avoid, a] })
  return (
    <>
      <fieldset id="ed-info">
        <legend>Sản phẩm</legend>
        <label className="wide" id="ed-ten">Tên công thức *<input required minLength={3} value={s.title_vi} onChange={(e) => set('title_vi', e.target.value)} placeholder="Ví dụ: Gel dưỡng ẩm cho da dầu" /></label>
        <label>Nhóm
          <select value={s.category} onChange={(e) => set('category', e.target.value)}>
            {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Loại sản phẩm
          <select value={s.product_type} onChange={(e) => set('product_type', e.target.value)}>
            {Object.entries(PRODUCT_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {!s.id && <p className="muted small wide m-0">Muốn có khung sẵn? <Link href="/mau-cong-thuc">Bắt đầu từ mẫu công thức</Link></p>}
      </fieldset>
      <fieldset id="ed-brief">
        <legend>Yêu cầu</legend>
        <p className="muted small wide m-0">Trang dùng các yêu cầu này để gợi ý và so sánh nguyên liệu. Khu vực pháp lý cần có để gửi duyệt, các ô khác bỏ trống nếu chưa rõ.</p>
        <div className="wide" id="ed-more">
          <span className="brief-label">Dùng cho loại da</span>
          <div className="chips even">
            {Object.entries(SKIN).map(([k, v]) => (
              <button key={k} type="button" className={`chip${s.skin_types.includes(k) ? ' active' : ''}`} aria-pressed={s.skin_types.includes(k)} onClick={() => toggle('skin_types', k)}>{v}</button>
            ))}
          </div>
        </div>
        <div className="wide" id="ed-law">
          <span className="brief-label">Khu vực pháp lý (bắt buộc)</span>
          <div className="chips even">
            {REGIONS.map((g) => (
              <button key={g.code} type="button" className={`chip${s.target_regions.includes(g.code) ? ' active' : ''}`} aria-pressed={s.target_regions.includes(g.code)} onClick={() => toggle('target_regions', g.code)}>{g.name}</button>
            ))}
          </div>
        </div>
        <div className="wide">
          <span className="brief-label">Tránh</span>
          <div className="chips even roomy">
            {(Object.entries(AVOID) as [Avoid, string][]).map(([k, v]) => (
              <button key={k} type="button" className={`chip${avoid.includes(k) ? ' active' : ''}`} aria-pressed={avoid.includes(k)} onClick={() => flip(k)}>{v}</button>
            ))}
          </div>
        </div>
        <label>Giá nguyên liệu tối đa cho 100 g (đồng)
          <input type="number" min={0} step={1000} value={s.design.target_100g ?? ''} onChange={(e) => setDesign({ target_100g: Number(e.target.value) > 0 ? Number(e.target.value) : null })} placeholder="Ví dụ: 30000" />
        </label>
        <label>Mẻ mặc định (g)<input type="number" min={1} step="any" value={s.default_batch_g} onChange={(e) => set('default_batch_g', e.target.value)} /></label>
      </fieldset>
    </>
  )
}
