import Icon from '@/components/Icon'
import { setMyArea } from '@/app/sharing/actions'
import { REGION, type Province } from '@/lib/sharing'

/** Chọn "khu vực của tôi" (tỉnh, thành phố); lưu riêng tư cho tài khoản. */
export default function AreaPicker({ provinces, current, back }: { provinces: Province[]; current: string | null; back: string }) {
  const regions = Object.keys(REGION)
  return (
    <form action={setMyArea} className="area-picker">
      <input type="hidden" name="back" value={back} />
      <label className="field m-0">
        <span><Icon name="explore" /> Khu vực của tôi</span>
        <select name="province" defaultValue={current ?? ''}>
          <option value="">Chưa chọn</option>
          {regions.map((r) => (
            <optgroup key={r} label={REGION[r]}>
              {provinces.filter((p) => p.region === r).map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <button className="btn secondary pill small-btn" type="submit">Lưu</button>
    </form>
  )
}
