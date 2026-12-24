import { AGE_GROUP, AVOID, CLIMATE_ZONE, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_AVOID, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE, SUN_EXPOSURE } from '@/lib/labels'
import { avoidCodes } from '@/lib/skin-rank'

export type SkinProfile = {
  id: string
  name: string
  skin_type: string
  sensitivity: string
  concerns: string[]
  preferences: string[]
  avoid_ingredients: string[]
  allergies: string | null
  current_products: string | null
  climate: string | null
  pregnant_or_nursing: boolean
  age_group: string | null
  climate_zone: string | null
  sun_exposure: string | null
  notes: string | null
  is_default: boolean
  updated_at: string
}

export const SKIN_PROFILE_COLUMNS =
  'id, name, skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, current_products, climate, pregnant_or_nursing, age_group, climate_zone, sun_exposure, notes, is_default, updated_at'

/** Các ô của hồ sơ da, dùng chung cho trang Hồ sơ da và form đặt công thức độc quyền. */
export default function SkinProfileFields({ p, withPreferences = false }: { p?: Partial<SkinProfile> | null; withPreferences?: boolean }) {
  return (
    <>
      <div className="field-grid">
        <label>Loại da<br />
          <select name="skin_type" required defaultValue={p?.skin_type ?? ''}>
            <option value="" disabled>Chọn loại da</option>
            {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Mức độ nhạy cảm<br />
          <select name="sensitivity" defaultValue={p?.sensitivity ?? 'low'}>
            {Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {withPreferences && (
          <>
            <label>Độ tuổi<br />
              <select name="age_group" defaultValue={p?.age_group ?? ''}>
                <option value="">Không ghi</option>
                {Object.entries(AGE_GROUP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Vùng khí hậu<br />
              <select name="climate_zone" defaultValue={p?.climate_zone ?? ''}>
                <option value="">Không ghi</option>
                {Object.entries(CLIMATE_ZONE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Mức tiếp xúc nắng<br />
              <select name="sun_exposure" defaultValue={p?.sun_exposure ?? ''}>
                <option value="">Không ghi</option>
                {Object.entries(SUN_EXPOSURE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </>
        )}
      </div>
      <div>
        <p className="mb-xs">Vấn đề da đang gặp</p>
        <div className="check-chips">
          {Object.entries(CONCERN_SHORT).map(([k, v]) => (
            <label key={k} className="check-chip" title={CONCERN[k]}><input type="checkbox" name="concerns" value={k} defaultChecked={p?.concerns?.includes(k)} /><span>{v}</span></label>
          ))}
        </div>
      </div>
      {withPreferences && (
        <>
        <div>
          <p className="mb-xs">Chất cần tránh</p>
          <div className="check-chips">
            {Object.entries(AVOID).map(([k, v]) => (
              <label key={k} className="check-chip warn"><input type="checkbox" name="avoid" value={k} defaultChecked={avoidCodes(p).includes(k)} /><span>{v.label}</span></label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-xs">Ưu tiên</p>
          <div className="check-chips">
            {Object.entries(PREFERENCE_SHORT).filter(([k]) => !PREFERENCE_AVOID[k]).map(([k, v]) => (
              <label key={k} className="check-chip" title={PREFERENCE[k]}><input type="checkbox" name="preferences" value={k} defaultChecked={p?.preferences?.includes(k)} /><span>{v}</span></label>
            ))}
          </div>
        </div>
        </>
      )}
      <div className="field-grid two">
        <label>Dị ứng hoặc chất từng gây kích ứng<br />
          <textarea name="allergies" maxLength={1000} rows={2} defaultValue={p?.allergies ?? ''} placeholder="Ví dụ: tinh dầu cam, dầu hạnh nhân" className="w-full" />
        </label>
        <label>Sản phẩm đang dùng<br />
          <textarea name="current_products" maxLength={1000} rows={2} defaultValue={p?.current_products ?? ''} placeholder="Ví dụ: sữa rửa mặt dịu nhẹ, kem chống nắng; có dùng retinol, AHA/BHA không" className="w-full" />
        </label>
      </div>
      <label>Khí hậu, môi trường sống<br />
        <input name="climate" maxLength={200} defaultValue={p?.climate ?? ''} placeholder="Ví dụ: TP.HCM nóng ẩm, làm việc phòng máy lạnh" className="w-full" />
      </label>
      <label><input type="checkbox" name="pregnant_or_nursing" defaultChecked={p?.pregnant_or_nursing} /> Đang mang thai hoặc cho con bú</label>
    </>
  )
}
