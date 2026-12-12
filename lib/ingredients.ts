/** Nhãn tiếng Việt cho thư viện nguyên liệu (bảng ingredients). */
export const ING_FUNCTION: Record<string, string> = {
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
}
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
