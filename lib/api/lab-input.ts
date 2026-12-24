import { readKitPlan } from '../costing.ts'
import { OPEN_AREAS } from '../design.ts'
import type { BatchInput } from '../lab-batch.ts'
import { CATEGORY, PRODUCT_TYPE } from '../labels.ts'
import { parseGrams } from '../price-import.ts'
import { ApiError, type FieldError } from './http.ts'

const MAX = { items: 60, batchG: 100_000, title: 200 }

/**
 * Kiểm dữ liệu người dùng gửi cho phép tính mẻ; sai thì báo mọi chỗ sai trong một lần.
 *   { items: [{ id, pct }], batch: 500 | "500g" | "0,5 kg", productType?, category?, title?, ph?, regions?, kit? }
 * Tổng % khác 100 không phải lỗi ở đây: đó là một kết quả của phép tính.
 * Mục kit: số ngoài khoảng được kéo về khoảng cho phép (readKitPlan), mặc định một bộ.
 */
export function parseBatchInput(raw: unknown): { input: BatchInput; regions: string[] } {
  const errors: FieldError[] = []
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const bad = (field: string, message: string) => { errors.push({ field, message }) }
  const oneOf = (field: string, allowed: string[], fallback: string) => {
    const v = r[field] ?? fallback
    if (typeof v === 'string' && allowed.includes(v)) return v
    bad(field, `Chỉ nhận: ${allowed.join(', ')}`)
    return fallback
  }

  const items: BatchInput['items'] = []
  if (!Array.isArray(r.items) || !r.items.length) bad('items', 'Chọn ít nhất một nguyên liệu')
  else if (r.items.length > MAX.items) bad('items', `Tối đa ${MAX.items} nguyên liệu`)
  else r.items.forEach((x: { id?: unknown; pct?: unknown } | null, n) => {
    if (typeof x?.id !== 'string' || !/^[a-z0-9_]{1,100}$/.test(x.id)) bad(`items[${n}].id`, 'Mã nguyên liệu không hợp lệ')
    else if (typeof x.pct !== 'number' || !(x.pct >= 0 && x.pct <= 100)) bad(`items[${n}].pct`, 'Tỷ lệ phải là số từ 0 đến 100')
    else items.push({ id: x.id, pct: x.pct })
  })

  const batchG = typeof r.batch === 'number' ? r.batch : typeof r.batch === 'string' ? parseGrams(r.batch) : null
  if (batchG === null || !(batchG >= 1 && batchG <= MAX.batchG)) bad('batch', 'Khối lượng mẻ phải từ 1 g đến 100 kg, ví dụ 500 hoặc "500g"')

  const title = r.title ?? ''
  if (typeof title !== 'string' || title.length > MAX.title) bad('title', `Tối đa ${MAX.title} ký tự`)
  const ph = r.ph ?? null
  if (ph !== null && (typeof ph !== 'number' || !(ph >= 0 && ph <= 14))) bad('ph', 'pH phải là số từ 0 đến 14')
  const regions = r.regions ?? OPEN_AREAS
  if (!Array.isArray(regions) || !regions.length || regions.some((c) => !OPEN_AREAS.includes(c))) bad('regions', `Chọn ít nhất một trong: ${OPEN_AREAS.join(', ')}`)

  const kind = oneOf('productType', Object.keys(PRODUCT_TYPE), 'leave_on') as BatchInput['kind']
  const category = oneOf('category', Object.keys(CATEGORY), 'face_care')
  const { sets, packaging, labor, margin, waste, ship, buy } = readKitPlan({ sets: 1, ...(r.kit && typeof r.kit === 'object' ? r.kit : {}) })

  if (errors.length) throw new ApiError(400, 'INVALID_INPUT', 'Dữ liệu mẻ pha chưa hợp lệ', errors)
  return {
    input: { items, batchG: batchG!, kind, category, title: title as string, ph: ph as number | null, kit: { sets, packaging, labor, margin, waste, ship, buy } },
    regions: regions as string[],
  }
}
