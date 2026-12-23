/**
 * Đưa một bảng thành phần trên nhãn về cùng dạng dữ liệu với công thức trong phòng pha chế,
 * để dùng lại bộ máy cấu trúc, kết cấu, tương tác và gợi ý cải tiến.
 *
 * Chất có trong thư viện giữ nguyên mã và vai trò. Chất chỉ có trong danh mục INCI được
 * đổi chức năng CosIng sang vai trò của trang, và đoán pha từ chức năng đó.
 */
import type { OptInput, OptItem } from './optimize'

/** Chức năng CosIng → vai trò dùng trong trang */
const CAT_FN: Record<string, string[]> = {
  emulsifying: ['emulsifier'],
  'emulsion-stabilising': ['co_emulsifier'],
  preservative: ['preservative'],
  antimicrobial: ['preservative_booster'],
  humectant: ['humectant'],
  moisturising: ['humectant'],
  'viscosity-controlling': ['thickener'],
  'gel-forming': ['thickener'],
  binding: ['thickener'],
  surfactant: ['surfactant'],
  cleansing: ['surfactant'],
  foaming: ['surfactant'],
  'foam-boosting': ['surfactant'],
  antioxidant: ['antioxidant'],
  chelating: ['chelator'],
  buffering: ['ph_adjuster'],
  solvent: ['solvent'],
  emollient: ['emollient'],
  refatting: ['emollient'],
  'film-forming': ['emollient'],
  'skin-conditioning': ['skin_conditioning'],
  'skin-protecting': ['skin_conditioning'],
  soothing: ['active'],
  keratolytic: ['exfoliant'],
  abrasive: ['exfoliant'],
  'uv-filter': ['uv_filter'],
  'uv-absorber': ['uv_filter'],
  absorbent: ['thickener'],
  perfuming: ['fragrance'],
  masking: ['fragrance'],
  'cosmetic-colorant': ['colorant'],
}

const OIL_FN = ['emollient', 'wax', 'butter', 'oil']

export type LabelLine = {
  /** Mã nguyên liệu trong thư viện, nếu nhận ra */
  ingId: string | null
  /** Khoá INCI trong danh mục, nếu chỉ có ở đó */
  inciKey: string | null
  name: string
  pct: number | null
  /** Vai trò (thư viện) hoặc chức năng CosIng (danh mục) */
  functions: string[]
  phase_hint: string | null
  typical_min: number | null
  typical_max: number | null
}

/** Đổi một dòng nhãn thành một nguyên liệu của công thức */
function toItem(l: LabelLine): OptItem {
  if (l.ingId) {
    return {
      id: l.ingId, name: l.name, pct: l.pct ?? 0, functions: l.functions,
      phase_hint: l.phase_hint, typical_min: l.typical_min, typical_max: l.typical_max,
    }
  }
  const fns = [...new Set(l.functions.flatMap((f) => CAT_FN[f] ?? []))]
  const isWater = l.inciKey === 'aqua'
  const phase = isWater ? 'water' : fns.some((f) => OIL_FN.includes(f)) ? 'oil' : fns.includes('preservative') || fns.includes('ph_adjuster') ? 'cool' : 'water'
  return {
    id: isWater ? 'ing_aqua' : `cat_${l.inciKey ?? l.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name: l.name,
    pct: l.pct ?? 0,
    functions: fns,
    phase_hint: phase,
    typical_min: l.typical_min,
    typical_max: l.typical_max,
  }
}

export function labelInput(lines: LabelLine[], productType: string, ph: number | null): OptInput {
  const items = lines.map(toItem)
  return {
    items,
    product_type: productType,
    contains_water: items.some((i) => i.id === 'ing_aqua' || i.phase_hint === 'water'),
    ph: ph === null ? null : [ph, ph],
  }
}

/** Phần trăm khối lượng đã nhận ra trong thư viện: dưới ngưỡng thì phần kết cấu chỉ còn là ước chừng thô */
export function libraryCoverage(lines: LabelLine[]): number {
  const total = lines.reduce((s, l) => s + (l.pct ?? 0), 0)
  if (total <= 0) return 0
  const known = lines.filter((l) => l.ingId).reduce((s, l) => s + (l.pct ?? 0), 0)
  return Math.round((known / total) * 100)
}
