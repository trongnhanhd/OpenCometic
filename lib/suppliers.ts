export type Supplier = {
  id: number
  name: string
  url: string | null
  city: string | null
  ships_nationwide: boolean
  description: string | null
  created_by: string | null
  status: string
  created_at: string
}
export const SUPPLIER_SELECT = 'id, name, url, city, ships_nationwide, description, created_by, status, created_at'
export const SUPPLIER_STATUS: Record<string, string> = { pending: 'Chờ duyệt', visible: 'Đã duyệt', hidden: 'Bị ẩn' }

/** Điểm trung bình và số đánh giá theo cửa hàng */
export function reviewStats(rows: { supplier_id: number; stars: number }[]) {
  const m = new Map<number, { n: number; sum: number }>()
  for (const r of rows) {
    const x = m.get(r.supplier_id) ?? { n: 0, sum: 0 }
    m.set(r.supplier_id, { n: x.n + 1, sum: x.sum + r.stars })
  }
  return (id: number) => {
    const x = m.get(id)
    return x ? { n: x.n, avg: x.sum / x.n } : null
  }
}
export const host = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** Thống kê giá công khai của một cặp cửa hàng – nguyên liệu (view supplier_price_stats) */
export type PriceStat = {
  supplier_id: number
  ingredient_id: string
  reports: number
  median_vnd_per_g: number
  min_vnd_per_g: number
  last_pack_g: number
  last_price_vnd: number
  last_reported_on: string
}
export const PRICE_STAT_SELECT = 'supplier_id, ingredient_id, reports, median_vnd_per_g, min_vnd_per_g, last_pack_g, last_price_vnd, last_reported_on'

/** Giá cho 100 g, làm tròn nghìn đồng khi lớn */
export function per100g(vndPerG: number | string | null | undefined) {
  if (vndPerG == null) return '–'
  const v = Number(vndPerG) * 100
  const r = v >= 10000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100
  return r.toLocaleString('vi-VN') + ' đ'
}
export const fmtGram = (g: number | string) => `${Number(g).toLocaleString('vi-VN')} g`
export const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })

export type CheapestPrice = { vndPerG: number; supplierId: number; reports: number }
/** Giá rẻ nhất (trung vị theo cửa hàng) cho mỗi nguyên liệu */
export function cheapestByIngredient(stats: PriceStat[]) {
  const m = new Map<string, CheapestPrice>()
  for (const s of stats) {
    const v = Number(s.median_vnd_per_g)
    const cur = m.get(s.ingredient_id)
    if (!cur || v < cur.vndPerG) m.set(s.ingredient_id, { vndPerG: v, supplierId: s.supplier_id, reports: s.reports })
  }
  return m
}
