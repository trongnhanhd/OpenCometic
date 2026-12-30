/**
 * Lọc, đếm và sắp xếp thư viện nguyên liệu (/ingredients). Địa chỉ trang giữ bộ lọc: ?grp=nen, ?fn=butter, ?ban=1, ?sort=name…
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-ingredient-library.mts).
 */

export type IngredientGroup = { id: string; name: string; fns: string[] }

/** Năm nhóm lớn. Mỗi chức năng nằm đúng một nhóm. */
export const GROUPS: IngredientGroup[] = [
  { id: 'nen', name: 'Nền & Kết cấu', fns: ['emollient', 'butter', 'wax', 'humectant', 'thickener', 'solvent', 'film_former', 'absorbent', 'opacifier', 'bulking', 'plasticiser'] },
  { id: 'nhu-hoa', name: 'Nhũ hoá & Làm sạch', fns: ['emulsifier', 'co_emulsifier', 'surfactant', 'emulsion_stabiliser', 'solubiliser', 'foam_booster', 'antifoam'] },
  {
    id: 'hoat-chat', name: 'Hoạt chất & Dưỡng',
    fns: ['active', 'antioxidant', 'exfoliant', 'conditioning', 'botanical_extract', 'uv_filter', 'skin_protecting', 'soothing', 'brightening', 'astringent', 'cooling', 'antidandruff', 'deodorant', 'hair_fixing'],
  },
  { id: 'bao-quan', name: 'Bảo quản & Ổn định', fns: ['preservative', 'preservative_booster', 'ph_adjuster', 'antimicrobial', 'chelator'] },
  { id: 'huong-mau', name: 'Hương & Màu', fns: ['fragrance', 'colorant'] },
]
export const groupOf = (id: string | undefined) => GROUPS.find((g) => g.id === id) ?? null
export const groupOfFn = (fn: string | null) => (fn ? GROUPS.find((g) => g.fns.includes(fn)) ?? null : null)

/** Cách sắp xếp; cách đầu tiên là mặc định */
export const SORTS = { popular: 'Phổ biến nhất', name: 'Tên A–Z', name_desc: 'Tên Z–A', price: 'Giá thấp trước', price_desc: 'Giá cao trước', rating: 'Đánh giá cao trước', sellers: 'Nhiều nơi bán' } as const
export type Sort = keyof typeof SORTS
export const DEFAULT_SORT: Sort = 'popular'
export const parseSort = (s: string | undefined): Sort => (s && Object.hasOwn(SORTS, s) ? (s as Sort) : DEFAULT_SORT)

type Row = { id: string; name_vi: string; functions: string[]; typical_use_max: number | null }
const banned = (i: Row) => i.typical_use_max !== null && Number(i.typical_use_max) === 0

export type View = { group: IngredientGroup | null; fn: string | null; ban: boolean }

export const inGroup = (i: Row, g: IngredientGroup) => i.functions.some((f) => g.fns.includes(f))

/** Dòng thuộc tab đang mở. Tab "Tất cả" bỏ chất cấm ra, trừ khi đang tìm: gõ tên chất cấm thì phải thấy cảnh báo. */
export function viewRows<T extends Row>(rows: T[], { group, fn, ban }: View, searching: boolean): T[] {
  if (ban) return rows.filter(banned)
  return rows.filter((i) => (searching || !banned(i)) && (fn ? i.functions.includes(fn) : !group || inGroup(i, group)))
}

/** Số dòng của từng tab và từng chức năng, theo đúng cách lọc của viewRows */
export function countRows(rows: Row[], searching: boolean) {
  const groups = new Map<string, number>()
  const fns = new Map<string, number>()
  let all = 0
  let ban = 0
  for (const i of rows) {
    const b = banned(i)
    if (b) ban++
    if (b && !searching) continue
    all++
    for (const f of i.functions) fns.set(f, (fns.get(f) ?? 0) + 1)
    for (const g of GROUPS) if (inGroup(i, g)) groups.set(g.id, (groups.get(g.id) ?? 0) + 1)
  }
  return { all, ban, groups, fns }
}

export type Ranks = {
  /** Số công thức có dùng nguyên liệu */ used: Map<string, number>
  /** Giá rẻ nhất, đồng mỗi gam */ price: Map<string, number>
  stars: Map<string, number>
  sellers: Map<string, number>
}

/** So hai tên theo tiếng Việt; tên hoá học bắt đầu bằng số hay dấu (1,2-…) xuống cuối */
export function nameOrder(down = false): (a: string, b: string) => number {
  const collator = new Intl.Collator('vi')
  const symbol = (n: string) => (/^\p{L}/u.test(n) ? 0 : 1)
  return (a, b) => symbol(a) - symbol(b) || (down ? collator.compare(b, a) : collator.compare(a, b))
}

/** Sắp xếp, trả về mảng mới. Bằng nhau thì theo tên. */
export function sortRows<T extends Row>(rows: T[], sort: Sort, r: Ranks): T[] {
  const byName = nameOrder(), fromEnd = nameOrder(true)
  const desc = (m: Map<string, number>) => (a: T, b: T) => (m.get(b.id) ?? 0) - (m.get(a.id) ?? 0)
  const big = Number.MAX_SAFE_INTEGER
  const by: Record<Sort, (a: T, b: T) => number> = {
    popular: desc(r.used),
    name: () => 0,
    name_desc: (a, b) => fromEnd(a.name_vi, b.name_vi),
    price: (a, b) => (r.price.get(a.id) ?? big) - (r.price.get(b.id) ?? big),
    // Chưa có giá vẫn xuống cuối, dù xếp chiều nào
    price_desc: (a, b) => (r.price.get(b.id) ?? -1) - (r.price.get(a.id) ?? -1),
    rating: desc(r.stars),
    sellers: desc(r.sellers),
  }
  return [...rows].sort((a, b) => by[sort](a, b) || byName(a.name_vi, b.name_vi))
}
