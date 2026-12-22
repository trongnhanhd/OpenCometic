import type { Province } from '@/lib/sharing'
import { PAY_METHOD, type Kit } from '@/lib/kits'

/** Biểu mẫu đăng / sửa bộ kit. ingredients: nguyên liệu trong công thức để người bán đánh dấu phần không kèm. */
export default function KitForm({ action, provinces, ingredients, area, defaultBatch, hidden, kit, preset, submit }: {
  action: (f: FormData) => Promise<void>
  provinces: Province[]
  ingredients: { id: string; name_vi: string; inci_name: string }[]
  area: string | null
  defaultBatch: number
  hidden: Record<string, string>
  kit?: Kit
  /** điền sẵn từ kế hoạch bộ kit lúc tạo công thức */
  preset?: { title: string; batch_g: number; price_vnd: number | null; excluded_ids: string[]; includes_packaging: boolean }
  submit: string
}) {
  const excluded = new Set(kit?.excluded_ids ?? preset?.excluded_ids ?? [])
  return (
    <form action={action} className="stack">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="field"><span>Tên bộ kit</span><input name="title" required minLength={3} maxLength={120} defaultValue={kit?.title ?? preset?.title ?? ''} placeholder="VD: Bộ kit serum 30 ml cân sẵn, kèm chai giọt" /></label>
      <div className="form-row">
        <label className="field"><span>Làm được (g thành phẩm)</span><input name="batch_g" inputMode="decimal" required defaultValue={kit ? String(kit.batch_g) : String(preset?.batch_g ?? defaultBatch)} /></label>
        <label className="field"><span>Giá một bộ (đồng)</span><input name="price_vnd" inputMode="numeric" required defaultValue={kit ? String(kit.price_vnd) : preset?.price_vnd ? String(preset.price_vnd) : ''} placeholder="0 nếu tặng" /></label>
      </div>
      {ingredients.length > 0 && (
        <fieldset>
          <legend className="small">Nguyên liệu <strong>không</strong> có trong bộ (người mua tự chuẩn bị)</legend>
          <div className="kit-checks">
            {ingredients.map((i) => (
              <label key={i.id} className="check-line small">
                <input type="checkbox" name="excluded" value={i.id} defaultChecked={excluded.has(i.id)} />
                <span>{i.name_vi} <span className="muted mono tiny">{i.inci_name}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="kit-checks">
        <label className="check-line small"><input type="checkbox" name="includes_equipment" defaultChecked={kit?.includes_equipment ?? false} /> <span>Kèm dụng cụ (cốc, que khuấy, giấy pH…)</span></label>
        <label className="check-line small"><input type="checkbox" name="includes_packaging" defaultChecked={kit?.includes_packaging ?? preset?.includes_packaging ?? false} /> <span>Kèm chai lọ đựng thành phẩm</span></label>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Gửi từ tỉnh, thành phố</span>
          <select name="province" required defaultValue={kit?.province ?? area ?? ''}>
            <option value="" disabled>Chọn</option>
            {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
          </select>
        </label>
        <label className="check-line small kit-ship"><input type="checkbox" name="ships_nationwide" defaultChecked={kit?.ships_nationwide ?? true} /> <span>Gửi hàng toàn quốc</span></label>
      </div>
      <div className="form-row">
        <label className="field"><span>Phí gửi mỗi đơn (đồng)</span><input name="ship_fee_vnd" inputMode="numeric" defaultValue={kit?.ship_fee_vnd != null ? String(kit.ship_fee_vnd) : ''} placeholder="Để trống nếu thoả thuận" /></label>
        <label className="field"><span>Chuẩn bị trong (ngày)</span><input name="prep_days" type="number" min={0} max={30} defaultValue={kit?.prep_days ?? 2} /></label>
      </div>
      <fieldset>
        <legend className="small">Nhận thanh toán</legend>
        <div className="kit-checks">
          {Object.entries(PAY_METHOD).map(([k, v]) => (
            <label key={k} className="check-line small"><input type="checkbox" name="pay_methods" value={k} defaultChecked={kit ? kit.pay_methods.includes(k) : true} /> <span>{v}</span></label>
          ))}
        </div>
      </fieldset>
      <label className="field"><span>Mô tả</span><textarea name="description" rows={5} maxLength={2000} defaultValue={kit?.description ?? ''} placeholder="Nguồn nguyên liệu (hãng, số lô), cách đóng gói, hạn dùng, phí gửi, thời gian chuẩn bị…" /></label>
      {!kit && (
        <label className="check-line small">
          <input type="checkbox" name="agree" required />
          <span>Nguyên liệu rõ nguồn gốc, còn hạn; tôi cân đúng tỷ lệ công thức, đóng gói kín, dán nhãn tên INCI và hạn dùng từng gói.</span>
        </label>
      )}
      <p className="small muted m-0">Đừng ghi số điện thoại trong mô tả. Người mua gửi yêu cầu đặt kèm cách liên hệ, chỉ bạn thấy.</p>
      <button className="btn pill block" type="submit">{submit}</button>
    </form>
  )
}
