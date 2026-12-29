/** Nhãn tiếng Việt cho thư viện nguyên liệu (bảng ingredients). */
/** Chức năng đã gắn cho nguyên liệu trong thư viện */
export const CORE_FUNCTION: Record<string, string> = {
  emollient: 'Làm mềm',
  active: 'Hoạt chất',
  humectant: 'Giữ ẩm',
  thickener: 'Tạo đặc',
  emulsifier: 'Nhũ hoá',
  co_emulsifier: 'Đồng nhũ hoá',
  preservative: 'Bảo quản',
  preservative_booster: 'Tăng hiệu lực bảo quản',
  surfactant: 'Hoạt động bề mặt',
  botanical_extract: 'Chiết xuất thực vật',
  exfoliant: 'Tẩy tế bào chết',
  ph_adjuster: 'Chỉnh pH',
  solvent: 'Dung môi',
  antioxidant: 'Chống oxy hoá',
  fragrance: 'Hương liệu',
  conditioning: 'Dưỡng (tóc, da)',
  wax: 'Sáp',
  butter: 'Bơ thực vật',
  colorant: 'Tạo màu',
}
/**
 * Chức năng thêm sau theo CosIng, chọn được khi đề xuất nguyên liệu. Nguyên liệu cũ chưa gắn các mã này,
 * nên nơi nào liệt kê nguyên liệu theo chức năng (sitemap, bảng so sánh) chỉ dùng CORE_FUNCTION để khỏi ra trang trống.
 */
export const EXTRA_FUNCTION: Record<string, string> = {
  film_former: 'Tạo màng',
  absorbent: 'Hút dầu, hút ẩm',
  opacifier: 'Làm đục, tạo ánh nhũ',
  bulking: 'Chất độn',
  plasticiser: 'Hoá dẻo',
  emulsion_stabiliser: 'Ổn định nhũ tương',
  solubiliser: 'Tăng độ tan',
  foam_booster: 'Tạo bọt, tăng bọt',
  antifoam: 'Chống tạo bọt',
  uv_filter: 'Lọc tia UV',
  skin_protecting: 'Bảo vệ da',
  soothing: 'Làm dịu',
  brightening: 'Làm sáng da',
  astringent: 'Se khít',
  cooling: 'Làm mát',
  antidandruff: 'Giảm gàu',
  deodorant: 'Khử mùi, giảm mồ hôi',
  hair_fixing: 'Giữ nếp tóc',
  antimicrobial: 'Kháng khuẩn',
  chelator: 'Tạo phức (chelat)',
}
export const ING_FUNCTION: Record<string, string> = { ...CORE_FUNCTION, ...EXTRA_FUNCTION }
export const ING_PHASE: Record<string, string> = {
  water: 'Pha nước',
  oil: 'Pha dầu',
  cool_down: 'Pha nguội (dưới 40 °C)',
  solid: 'Chất rắn, nấu chảy',
}
export const ING_ORIGIN: Record<string, string> = {
  plant: 'Thực vật',
  animal: 'Động vật',
  mineral: 'Khoáng',
  synthetic: 'Tổng hợp',
  fermented: 'Lên men',
  plant_derived_modified: 'Từ thực vật, biến tính',
  plant_or_synthetic: 'Thực vật hoặc tổng hợp',
}
export const PRODUCT_SCOPE: Record<string, string> = { all: 'Mọi sản phẩm', leave_on: 'Lưu trên da', rinse_off: 'Rửa trôi' }

export const fnLabel = (f: string) => ING_FUNCTION[f] ?? f

/** Vai trò tự điền cho một nguyên liệu trong công thức: tối đa hai chức năng, chức năng người dùng đã chọn đứng trước */
export function autoRole(functions: string[], chosen?: string): string {
  const known = functions.filter((f) => ING_FUNCTION[f])
  const order = chosen && known.includes(chosen) ? [chosen, ...known.filter((f) => f !== chosen)] : known
  return order.slice(0, 2).map((f, i) => (i ? ING_FUNCTION[f].charAt(0).toLowerCase() + ING_FUNCTION[f].slice(1) : ING_FUNCTION[f])).join(', ')
}

/** Vai trò sau khi đổi nguyên liệu: chỉ thay ô trống hoặc nội dung máy đã điền, giữ nguyên ghi chú người dùng tự viết */
export function nextRole(note: string, before: string[], after: string[], chosen?: string): string {
  const now = note.trim()
  const mine = now !== '' && ![undefined, ...before].some((f) => autoRole(before, f) === now)
  return mine ? note : autoRole(after, chosen)
}

export type LibraryIngredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci_name: string
  is_blend: boolean
  inci_components: string[]
  functions: string[]
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
  allergens: string[]
  notes: string | null
  origin: string | null
  is_vegan: boolean
  status: string
  source_ids: string[]
}

/** Chỉ số bít tắc kèm nguồn: 'measured' đo được, 'reference' theo bảng tham khảo, 'estimate' ước tính theo nhóm hoá học */
export type Comedo = { comedogenic_rating: number | null; comedogenic_basis: string | null; comedogenic_note?: string | null }
export const comedoText = (rating: number | null, basis: string | null, empty = 'chưa có số liệu') =>
  rating == null ? empty : basis === 'estimate' ? `~${rating}/5 (ước tính)` : `${rating}/5`

export type ReviewStats = {
  ingredient_id: string
  review_count: number
  avg_stars: number | null
  avg_quality: number | null
  avg_ease: number | null
  avg_scent: number | null
}

export type IngredientReview = {
  id: number
  user_id: string
  stars: number
  quality: number | null
  ease: number | null
  scent: number | null
  where_to_buy: string | null
  body: string | null
  status: string
  created_at: string
  updated_at: string
  author: { display_name: string } | null
}

/** Tiêu chí đánh giá tuỳ chọn */
export const REVIEW_CRITERIA = [
  { key: 'quality', label: 'Chất lượng' },
  { key: 'ease', label: 'Dễ dùng' },
  { key: 'scent', label: 'Mùi' },
] as const

/** Chất bị cấm hoặc không được tự pha: thư viện ghi liều tối đa bằng 0 */
export const isBanned = (i: { typical_use_max: number | null }) => i.typical_use_max !== null && Number(i.typical_use_max) === 0

/** Nước và dịch nền dùng thay nước: có mặt thì công thức cần chất bảo quản */
const WATER_BASE = new Set(['ing_aqua', 'ing_aloe', 'ing_witch_hazel'])
export const isWaterBase = (i: { id: string; name_vi: string }) => WATER_BASE.has(i.id) || /^nước /i.test(i.name_vi)

/** Khoảng dùng thường gặp, dấu phẩy thập phân */
export function doseRange(min: number | null, max: number | null) {
  const f = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 })
  if (min != null && max != null) return min === max ? `${f(min)}%` : `${f(min)}–${f(max)}%`
  if (max != null) return `tối đa ${f(max)}%`
  if (min != null) return `từ ${f(min)}%`
  return ''
}

export const stars = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n))
export const avg = (n: number | null | undefined) => (n == null ? '–' : Number(n).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))

export type PantryItem = { ingredient_id: string; amount_g: number | null; opened_on: string | null; expires_on: string | null; note: string | null }
export const PANTRY_SELECT = 'ingredient_id, amount_g, opened_on, expires_on, note'

/** Số ngày còn lại tới hạn dùng (âm: đã hết hạn), tính theo ngày Việt Nam */
export function daysLeft(expires: string | null, today = new Date()) {
  if (!expires) return null
  const t = new Date(today.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }) + 'T00:00:00Z')
  return Math.round((new Date(expires + 'T00:00:00Z').getTime() - t.getTime()) / 86400000)
}

/** Lượng còn phải mua khi đã có `have` gam (null: không theo dõi lượng, coi như đủ) */
export function shortfall(need: number, have: number | null | undefined) {
  if (have == null) return 0
  return Math.max(0, need - Number(have))
}
