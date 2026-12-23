export type Supplier = {
  id: number
  name: string
  url: string | null
  city: string | null
  province?: string | null
  ships_nationwide: boolean
  description: string | null
  created_by: string | null
  status: string
  created_at: string
  owner_id?: string | null
  partner_since?: string | null
  contact?: string | null
  offers_coa?: boolean
}
export const SUPPLIER_SELECT = 'id, name, url, city, province, ships_nationwide, description, created_by, status, created_at, owner_id, partner_since, contact, offers_coa'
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

/** Số nguyên liệu mà mỗi cửa hàng đang rẻ nhất (chỉ tính nguyên liệu có giá ở ít nhất 2 cửa hàng) */
export function cheapestCounts(stats: PriceStat[]) {
  const per = new Map<string, PriceStat[]>()
  for (const s of stats) per.set(s.ingredient_id, [...(per.get(s.ingredient_id) ?? []), s])
  const out = new Map<number, number>()
  for (const list of per.values()) {
    if (list.length < 2) continue
    const min = Math.min(...list.map((x) => Number(x.median_vnd_per_g)))
    for (const x of list) if (Number(x.median_vnd_per_g) === min) out.set(x.supplier_id, (out.get(x.supplier_id) ?? 0) + 1)
  }
  return out
}

/** Giá niêm yết do chính cửa hàng liên kết đăng (bảng supplier_listings) */
export type Listing = {
  id: number
  supplier_id: number
  ingredient_id: string
  title: string | null
  pack_g: number
  price_vnd: number
  product_url: string | null
  in_stock: boolean
  note: string | null
  status: string
  updated_at: string
}
export const LISTING_SELECT = 'id, supplier_id, ingredient_id, title, pack_g, price_vnd, product_url, in_stock, note, status, updated_at'

/** Cửa hàng liên kết đang hoạt động (đã duyệt, có chủ, chủ còn gói Pro), theo view partner_suppliers */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadActivePartners(supabase: { from: (t: string) => any }, ids?: number[]) {
  let q = supabase.from('partner_suppliers').select('supplier_id')
  if (ids) q = q.in('supplier_id', ids.length ? ids : [0])
  const { data } = await q
  return new Set(((data ?? []) as { supplier_id: number }[]).map((r) => r.supplier_id))
}
export const listingVndPerG = (l: Pick<Listing, 'price_vnd' | 'pack_g'>) => l.price_vnd / Number(l.pack_g)

/** Giá niêm yết chưa cập nhật quá 90 ngày thì coi là có thể đã cũ */
export const STALE_DAYS = 90
export const isStale = (updatedAt: string, now = Date.now()) => now - new Date(updatedAt).getTime() > STALE_DAYS * 86_400_000

/** Đường dẫn bấm sang cửa hàng (đếm lượt bấm cho cửa hàng liên kết rồi chuyển tiếp) */
/** Tìm nơi bán ngoài trang khi danh bạ chưa có cửa hàng */
export const webSearch = (name: string, inci: string) => `https://www.google.com/search?q=${encodeURIComponent(`mua ${name} ${inci}`)}`

export const goHref = (supplierId: number, listingId?: number | null) => `/suppliers/${supplierId}/go${listingId ? `?l=${listingId}` : ''}`

/** Gói niêm yết rẻ nhất mỗi gam của mỗi nguyên liệu (chỉ dòng còn hàng) */
export function cheapestListing(listings: Listing[]) {
  const m = new Map<string, Listing>()
  for (const l of listings) {
    if (!l.in_stock) continue
    const cur = m.get(l.ingredient_id)
    if (!cur || listingVndPerG(l) < listingVndPerG(cur)) m.set(l.ingredient_id, l)
  }
  return m
}

export const CLAIM_STATUS: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Chưa được duyệt', withdrawn: 'Đã rút' }

/** n ngày gần nhất (YYYY-MM-DD, giờ UTC), cũ trước mới sau */
export const lastDays = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10))
