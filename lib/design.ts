/**
 * Trợ giúp thiết kế công thức: kiểm giới hạn pháp lý theo khu vực, chọn và so sánh nguyên liệu cùng chức năng.
 * Hàm thuần, chạy trên trình duyệt; kiểm thử ở scripts/check-design.mts.
 */

import type { Sample } from './suggest-ingredients.ts'

export type Avoid = 'vegan' | 'fragrance_free' | 'nut_free'
export const AVOID: Record<Avoid, string> = { vegan: 'Thuần chay', fragrance_free: 'Không hương liệu', nut_free: 'Không hạt cây, đậu phộng' }

export type DesignIng = {
  id: string
  name: string
  inci: string
  functions: string[]
  phase: string | null
  min: number | null
  max: number | null
  vegan: boolean
  allergens: string[]
  /** điểm hợp da theo thứ tự SKIN_KEYS */
  skin: number[]
  /** số công thức mở và mẫu đang dùng */
  uses: number
  /** chất bảo quản này chống được gì; bỏ trống khi chưa tải dữ liệu */
  covers?: Germ[]
}
/** Công thức có nước phải chống được cả hai mới gửi duyệt được */
export type Germ = 'bacteria' | 'fungi'
const GERMS: Record<Germ, string> = { bacteria: 'vi khuẩn', fungi: 'nấm' }
export const SKIN_KEYS = ['dry', 'oily', 'combination', 'normal', 'sensitive']

export type LegalLimit = {
  id: string; j: string; t: 'all' | 'leave_on' | 'rinse_off'; max: number; factor: number; ref: string | null
  /** mức riêng cho sản phẩm dưỡng thể, sản phẩm môi lưu trên da; 0 là không được dùng */
  body?: number; lip?: number
  /** không dùng cho sản phẩm có thể hít vào phổi */
  dry?: boolean
}
/** Dạng sản phẩm có mức riêng trong luật */
export type ProductForm = { part: 'body' | 'lip' | null; airborne: boolean }
/** Cùng quy tắc với hàm legal_rows trong CSDL */
export const productForm = (category: string, kind: ProductKind, title: string): ProductForm => ({
  part: kind !== 'leave_on' ? null : category === 'body_care' ? 'body' : category === 'lip_care' ? 'lip' : null,
  airborne: /xịt|spray|mist|phấn|bột/i.test(title),
})
export type LegalArea = { code: string; name: string; jurisdictions: string[]; status: string }
/** Dữ liệu tải từ /recipes/design-data */
export type DesignData = {
  /** [điểm da × 5, thuần chay 0/1, số lần dùng, chất gây dị ứng] theo mã nguyên liệu */
  extra: Record<string, [number[], 0 | 1, number, string[]]>
  limits: LegalLimit[]
  areas: LegalArea[]
  /** phổ chống vi sinh của từng chất bảo quản */
  covers?: Record<string, Germ[]>
  /** mẫu công thức rút gọn, để gợi ý theo sản phẩm gần giống */
  samples?: Sample[]
}
/** Khu vực ai cũng xem được kết luận khi soạn; khu vực khác thuộc gói Pro như trang Pháp lý */
export const OPEN_AREAS = ['VN', 'ASEAN', 'EU']

export type ProductKind = 'leave_on' | 'rinse_off'
export type LegalHit = { area: string; status: 'ok' | 'exceeds' | 'condition' | 'not_listed' | 'unverified' | 'no_limit'; /** % nguyên liệu tối đa được dùng */ max: number | null; ref: string | null }

export const indexLimits = (limits: LegalLimit[]) => {
  const m = new Map<string, LegalLimit[]>()
  for (const l of limits) {
    const list = m.get(l.id)
    if (list) list.push(l)
    else m.set(l.id, [l])
  }
  return m
}

const floor3 = (n: number) => Math.floor(n * 1000 + 1e-6) / 1000

/** Cùng quy tắc với hàm legal_rows trong CSDL (migration cổng pháp lý), tính ngay khi soạn. */
export function checkLegal(ing: { id: string; functions: string[] }, pct: number, kind: ProductKind, areas: LegalArea[], limits: Map<string, LegalLimit[]>, form?: ProductForm): LegalHit[] {
  const mine = limits.get(ing.id) ?? []
  const preservative = ing.functions.includes('preservative')
  if (!mine.length && !preservative) return []
  return areas.map((a) => {
    const fits = mine.filter((l) => a.jurisdictions.includes(l.j) && (l.t === 'all' || l.t === kind))
    const cap = (l: LegalLimit) => Math.min(l.max, (form?.part && l[form.part]) ?? l.max)
    const lim = [...fits].sort((x, y) => cap(x) / x.factor - cap(y) / y.factor)[0]
    if (lim) {
      const status = pct * lim.factor > cap(lim) + 1e-9 ? 'exceeds' : form?.airborne && fits.some((l) => l.dry) ? 'condition' : 'ok'
      return { area: a.name, status, max: floor3(cap(lim) / lim.factor), ref: lim.ref }
    }
    const status = a.status === 'no_positive_list' ? 'no_limit' : a.status === 'verified' && preservative ? 'not_listed' : 'unverified'
    return { area: a.name, status, max: null, ref: null }
  })
}
/** Mức chặt nhất trong các khu vực đã chọn */
export const legalMax = (hits: LegalHit[]) => hits.reduce<number | null>((m, h) => (h.max !== null && (m === null || h.max < m) ? h.max : m), null)
export const legalState = (hits: LegalHit[]): 'none' | 'ok' | 'check' | 'fail' =>
  hits.some((h) => h.status === 'exceeds') ? 'fail'
    : hits.some((h) => ['unverified', 'not_listed', 'condition'].includes(h.status)) ? 'check'
      : hits.some((h) => h.status === 'ok') ? 'ok' : 'none'

const NUTS = ['tree_nut', 'peanut']
/** Lý do nguyên liệu trái yêu cầu; null nếu hợp */
export function breaksRule(i: Pick<DesignIng, 'vegan' | 'allergens' | 'functions'>, avoid: Avoid[]): string | null {
  if (avoid.includes('vegan') && !i.vegan) return 'Không thuần chay'
  if (avoid.includes('fragrance_free') && (i.functions.includes('fragrance') || i.allergens.includes('fragrance'))) return 'Có hương liệu'
  if (avoid.includes('nut_free') && i.allergens.some((a) => NUTS.includes(a))) return 'Có nguồn gốc hạt cây hoặc đậu phộng'
  return null
}

/** Điểm hợp da trung bình cho các loại da đã chọn; không chọn thì tính cả năm loại */
export function skinFit(i: Pick<DesignIng, 'skin'>, types: string[]): number | null {
  const at = SKIN_KEYS.map((k, n) => (types.includes(k) ? n : -1)).filter((n) => n >= 0)
  const vals = (at.length ? at : SKIN_KEYS.map((_, n) => n)).map((n) => i.skin[n]).filter((v) => v !== undefined)
  return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : null
}

/** Số lẻ gọn khi gợi ý tỷ lệ */
export const tidy = (n: number) => (n >= 10 ? Math.round(n) : n >= 1 ? Math.round(n * 10) / 10 : n >= 0.1 ? Math.round(n * 100) / 100 : floor3(n))

/** Tỷ lệ nên bắt đầu: nghiêng về đầu thấp của khoảng thường dùng (trung bình nhân) để thử an toàn; khi thay thì giữ tỷ lệ đang dùng nếu còn trong khoảng. Không vượt giới hạn pháp lý */
export function startPct(i: Pick<DesignIng, 'min' | 'max'>, cap: number | null, current?: number | null): number {
  const lo = i.min ?? 0
  const hi = i.max ?? (lo || 1)
  let v = current ? Math.min(hi, Math.max(lo, current)) : tidy(lo > 0 ? Math.sqrt(lo * hi) : hi / 4)
  if (cap !== null && v > cap) v = floor3(cap)
  return v
}

export type Brief = { skin: string[]; avoid: Avoid[]; kind: ProductKind; areas: LegalArea[]; form?: ProductForm }
export type Candidate = {
  ing: DesignIng
  pct: number
  skin: number | null
  legal: 'none' | 'ok' | 'check' | 'fail'
  hits: LegalHit[]
  cap: number | null
  /** đồng mỗi gam, null khi chưa có giá */
  price: number | null
  /** tiền góp vào 100 g thành phẩm ở tỷ lệ gợi ý */
  cost: number | null
  owned: boolean
  score: number
}
/** Chọn theo việc nó làm trong công thức, điểm hợp da chỉ là phụ */
const TECHNICAL = ['thickener', 'emulsifier', 'co_emulsifier', 'preservative', 'preservative_booster', 'ph_adjuster', 'solvent', 'antioxidant']
export type SortBy = 'fit' | 'cost'

/** Nguyên liệu cùng chức năng, đã lọc theo yêu cầu. Chất bị cấm, trái yêu cầu hoặc không được phép ở khu vực đã chọn bị loại. */
export function findCandidates(o: {
  fn: string
  ings: DesignIng[]
  brief: Brief
  limits: Map<string, LegalLimit[]>
  prices: Map<string, number>
  owned: Set<string>
  /** đang có trong công thức: không gợi ý lại */
  used: Set<string>
  /** pha nên ưu tiên khi thêm mới, ví dụ chất tạo đặc cho sản phẩm có nước */
  phase?: string | null
  replace?: { ing: DesignIng; pct: number } | null
  sort?: SortBy
}): Candidate[] {
  const list: Candidate[] = []
  // Vi sinh mà các chất bảo quản đang có chưa chống được
  const open = o.fn !== 'preservative' ? [] : (Object.keys(GERMS) as Germ[])
    .filter((g) => !o.ings.some((i) => o.used.has(i.id) && i.id !== o.replace?.ing.id && i.covers?.includes(g)))
  for (const ing of o.ings) {
    if (!ing.functions.includes(o.fn) || o.used.has(ing.id) || ing.max === 0 || breaksRule(ing, o.brief.avoid)) continue
    const cap = legalMax(checkLegal(ing, 0, o.brief.kind, o.brief.areas, o.limits, o.brief.form))
    const pct = startPct(ing, cap, o.replace?.pct)
    if (!(pct > 0)) continue
    const hits = checkLegal(ing, pct, o.brief.kind, o.brief.areas, o.limits, o.brief.form)
    const legal = legalState(hits)
    if (legal === 'fail' || hits.some((h) => h.status === 'not_listed')) continue
    const price = o.prices.get(ing.id) ?? null
    const skin = skinFit(ing, o.brief.skin)
    const owned = o.owned.has(ing.id)
    const score = (skin ?? 55) * (TECHNICAL.includes(o.fn) ? 0.4 : 1)
      + Math.min(16, 4 * Math.log2(1 + ing.uses)) // đã được dùng trong công thức khác: dễ tìm mua, có kinh nghiệm pha
      + (ing.functions[0] === o.fn ? 8 : 0)
      + (o.replace && ing.phase === o.replace.ing.phase ? 12 : 0)
      + (!o.replace && o.phase && ing.phase === o.phase ? 12 : 0)
      - (o.fn === 'thickener' && (ing.max ?? 0) > 15 ? 25 : 0) // bột, sáp dùng lượng lớn: không phải chất tạo đặc chính
      + (open.length && open.every((g) => ing.covers?.includes(g)) ? 60 : 0) // chọn xong là đủ phổ, gửi duyệt được
      + (owned ? 8 : 0)
      + (price !== null ? 4 : 0)
      - (legal === 'check' ? 6 : 0)
    list.push({ ing, pct, skin, legal, hits, cap, price, cost: price === null ? null : price * pct, owned, score })
  }
  const byFit = (a: Candidate, b: Candidate) => b.score - a.score || a.ing.name.localeCompare(b.ing.name, 'vi')
  return list.sort(o.sort === 'cost'
    ? (a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity) || byFit(a, b)
    : byFit)
}

/** Chức năng đổi được để giảm giá mà ít đụng tới hiệu quả và độ an toàn của công thức */
const SWAPPABLE = ['emollient', 'humectant', 'butter', 'wax', 'conditioning', 'solvent', 'fragrance']
export type Saving = { from: DesignIng; to: Candidate; save: number }

/** Gợi ý thay nguyên liệu nền đắt bằng loại cùng chức năng, cùng pha, hợp da không kém quá 5 điểm */
export function findSavings(o: Omit<Parameters<typeof findCandidates>[0], 'fn' | 'replace' | 'sort'> & { items: { ing: DesignIng; pct: number }[] }): Saving[] {
  const out: Saving[] = []
  const priced = o.ings.filter((i) => o.prices.has(i.id))
  for (const it of o.items) {
    const now = o.prices.get(it.ing.id)
    const fn = it.ing.functions[0]
    if (now === undefined || !(it.pct > 0) || !SWAPPABLE.includes(fn)) continue
    const mine = skinFit(it.ing, o.brief.skin) ?? 0
    const best = findCandidates({ ...o, ings: priced, fn, replace: it, sort: 'cost' })
      // Giữ nguyên tỷ lệ để công thức vẫn đủ 100%
      .find((c) => c.ing.functions[0] === fn && c.ing.phase === it.ing.phase && c.pct === it.pct && (c.skin ?? 0) >= mine - 5)
    const save = best?.price != null ? (now - best.price) * it.pct : 0
    if (best && save >= 100) out.push({ from: it.ing, to: best, save })
  }
  return out.sort((a, b) => b.save - a.save)
}

/** Vai trò công thức còn thiếu, theo những gì đang có */
export function missingRoles(items: { functions: string[]; phase: string | null; id: string; covers?: Germ[]; min?: number | null; pct?: number }[], hasWater: boolean, kind: ProductKind): { fn: string; why: string }[] {
  const has = (...f: string[]) => items.some((i) => i.functions.some((x) => f.includes(x)))
  const water = hasWater || items.some((i) => i.id === 'ing_aqua')
  const oil = items.some((i) => i.phase === 'oil' || i.phase === 'solid')
  const out: { fn: string; why: string }[] = []
  if (!items.length) return out
  if (water && !has('preservative')) out.push({ fn: 'preservative', why: 'có nước nên cần chất bảo quản' })
  const kept = items.filter((i) => i.functions.includes('preservative'))
  if (water && kept.length && kept.every((i) => i.covers)) {
    // Dưới liều thường dùng thì không tính, giống khi máy chủ kiểm; chưa điền tỷ lệ thì chưa xét liều
    const strong = kept.filter((i) => !i.pct || i.pct >= (i.min ?? 0))
    const left = (Object.keys(GERMS) as Germ[]).filter((g) => !strong.some((i) => i.covers?.includes(g)))
    if (left.length) out.push({ fn: 'preservative', why: `chất bảo quản đang có chưa chống được ${left.map((g) => GERMS[g]).join(' và ')} ở tỷ lệ này` })
  }
  if (water && oil && !has('emulsifier', 'surfactant')) out.push({ fn: 'emulsifier', why: 'có cả dầu và nước' })
  if (kind === 'rinse_off' && water && !has('surfactant', 'emulsifier')) out.push({ fn: 'surfactant', why: 'sản phẩm rửa trôi' })
  if (water && !has('humectant')) out.push({ fn: 'humectant', why: 'giữ ẩm cho da' })
  if (water && !has('thickener', 'wax')) out.push({ fn: 'thickener', why: 'giữ kết cấu và chống tách lớp' })
  if (oil && !has('antioxidant')) out.push({ fn: 'antioxidant', why: 'dầu dễ ôi' })
  return out
}
