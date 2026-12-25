import { readKitPlan, type KitPlan } from './costing.ts'
import { AVOID, type Avoid } from './design.ts'

/** Phần thiết kế chỉ chủ công thức xem được (bảng recipe_designs) */
export type DesignPlan = { avoid: Avoid[]; /** giá vốn nguyên liệu tối đa cho 100 g */ target_100g: number | null; kit: KitPlan; /** giá bán gợi ý lúc lưu */ kit_price: number | null }

const money = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1e8 ? Math.round(v) : null)
export function readDesign(raw: unknown): DesignPlan {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    avoid: Array.isArray(r.avoid) ? r.avoid.filter((x): x is Avoid => typeof x === 'string' && Object.hasOwn(AVOID, x)) : [],
    target_100g: money(r.target_100g),
    kit: readKitPlan(r.kit),
    kit_price: money(r.kit_price),
  }
}
