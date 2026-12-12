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
