import { CARRIERS } from '@/lib/my-orders'

/** Đơn vị vận chuyển và mã vận đơn, dùng trong form gửi hàng */
export default function TrackingFields({ carrier, value }: { carrier?: string | null; value?: string | null }) {
  return (
    <>
      <label className="field"><span>Đơn vị vận chuyển</span>
        <select name="carrier" defaultValue={carrier ?? ''}><option value="">Chọn</option>{CARRIERS.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label className="field"><span>Mã vận đơn</span><input name="tracking_code" maxLength={80} autoComplete="off" defaultValue={value ?? ''} placeholder="Có thể điền sau" /></label>
    </>
  )
}
