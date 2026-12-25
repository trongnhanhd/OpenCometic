/**
 * Hồ sơ da tạo ngay trong Phòng pha chế (app/lab/actions.ts). Dữ liệu đến từ trình duyệt nên chỉ giữ mã có thật.
 * File này không import gì từ React để kiểm thử chạy thẳng bằng Node (scripts/check-skin-quiz.mts).
 */
import { AGE_GROUP, AVOID, CLIMATE_ZONE, CONCERN, PREFERENCE, PREFERENCE_AVOID, SENSITIVITY, SKIN_TYPE, SUN_EXPOSURE } from './labels.ts'
import type { ProfileInput } from './skin-research.ts'

export type NewSkinProfile = ProfileInput & { name: string; avoid_ingredients: string[] }

const codes = (v: unknown, allowed: Record<string, unknown>) => (Array.isArray(v) ? Object.keys(allowed).filter((k) => v.includes(k)) : [])
const code = (v: unknown, allowed: Record<string, unknown>) => (typeof v === 'string' && Object.hasOwn(allowed, v) ? v : null)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Chuỗi trả về là lời báo lỗi cho người dùng */
export function cleanNewProfile(x: unknown): NewSkinProfile | string {
  const p = (x ?? {}) as Record<string, unknown>
  const name = text(p.name, 60)
  const skin_type = code(p.skin_type, SKIN_TYPE)
  if (!name) return 'Hãy đặt tên cho hồ sơ.'
  if (!skin_type) return 'Hãy chọn loại da.'
  const preferences = codes(p.preferences, PREFERENCE)
  // Ba ưu tiên cũ (không hương liệu, không tinh dầu, không dầu hạt) cũng là chất cần tránh, như form ở trang Hồ sơ da
  const avoid = new Set([...codes(p.avoid_ingredients, AVOID), ...preferences.flatMap((k) => PREFERENCE_AVOID[k] ?? [])])
  return {
    name, skin_type, preferences,
    sensitivity: code(p.sensitivity, SENSITIVITY) ?? 'low',
    concerns: codes(p.concerns, CONCERN),
    avoid_ingredients: Object.keys(AVOID).filter((k) => avoid.has(k)),
    allergies: text(p.allergies, 1000) || null,
    pregnant_or_nursing: p.pregnant_or_nursing === true,
    age_group: code(p.age_group, AGE_GROUP),
    climate_zone: code(p.climate_zone, CLIMATE_ZONE),
    sun_exposure: code(p.sun_exposure, SUN_EXPOSURE),
  }
}
