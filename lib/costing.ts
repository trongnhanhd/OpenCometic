/**
 * Giá vốn, chọn nơi mua và giá bán bộ kit. Hàm thuần, chạy trên trình duyệt; kiểm thử ở scripts/check-design.mts.
 */

/** Một báo giá: của bạn, của cộng đồng hoặc giá niêm yết của cửa hàng */
export type Offer = {
  ingredient_id: string
  supplier: string
  supplierId?: number
  pack_g: number
  price_vnd: number
  kind: 'mine' | 'community' | 'listing'
}
export const OFFER_KIND: Record<Offer['kind'], string> = { mine: 'Giá của bạn', community: 'Cộng đồng báo', listing: 'Cửa hàng niêm yết' }

/** Cùng một nơi mua dù viết hoa hay thường */
export const shopKey = (name: string) => name.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()
export const perGram = (o: Pick<Offer, 'price_vnd' | 'pack_g'>) => o.price_vnd / o.pack_g

/** Thêm giá vừa ghi, thay giá cũ của chính người dùng ở cùng nơi mua */
export const withOffer = (offers: Offer[], o: Offer) =>
  [...offers.filter((x) => !(x.kind === 'mine' && x.ingredient_id === o.ingredient_id && shopKey(x.supplier) === shopKey(o.supplier))), o]

/** Giá mỗi gam rẻ nhất của từng nguyên liệu */
export function cheapestPerGram(offers: Offer[]) {
  const m = new Map<string, number>()
  for (const o of offers) {
    const v = perGram(o)
    const cur = m.get(o.ingredient_id)
    if (cur === undefined || v < cur) m.set(o.ingredient_id, v)
  }
  return m
}

export type Need = { id: string; name: string; g: number }
export type PlanLine = Need & { offer: Offer; packs: number; /** tiền trả cho các gói phải mua */ buy: number; /** tiền của phần thật sự dùng */ used: number }
export type BuyPlan = { lines: PlanLine[]; missing: Need[]; shops: string[]; goods: number; ship: number; total: number }

/** Mua mỗi món ở nơi trả ít tiền nhất trong nhóm cửa hàng cho trước */
function buyFrom(needs: Need[], byId: Map<string, Offer[]>, allow: (key: string) => boolean, shipFee: number): BuyPlan {
  const lines: PlanLine[] = []
  const missing: Need[] = []
  for (const n of needs) {
    let best: PlanLine | null = null
    for (const offer of byId.get(n.id) ?? []) {
      if (!allow(shopKey(offer.supplier))) continue
      const packs = Math.max(1, Math.ceil(n.g / offer.pack_g - 1e-9))
      const line = { ...n, offer, packs, buy: packs * offer.price_vnd, used: n.g * perGram(offer) }
      if (!best || line.buy < best.buy || (line.buy === best.buy && line.used < best.used)) best = line
    }
    if (best) lines.push(best)
    else missing.push(n)
  }
  const seen = new Map<string, string>()
  for (const l of lines) if (!seen.has(shopKey(l.offer.supplier))) seen.set(shopKey(l.offer.supplier), l.offer.supplier)
  const shops = [...seen.values()]
  const goods = lines.reduce((s, l) => s + l.buy, 0)
  const ship = shops.length * shipFee
  return { lines, missing, shops, goods, ship, total: goods + ship }
}

/** Tới từng này nơi mua thì thử hết mọi tổ hợp; nhiều hơn thì thêm, bớt dần từng nơi */
const MAX_EXACT = 12

/**
 * Hai cách mua: tổng tiền thấp nhất (gồm phí gửi mỗi nơi), và ít nơi mua nhất.
 * Cả hai đều mua được mọi món có báo giá.
 */
export function planPurchase(needs: Need[], offers: Offer[], shipFee: number): { cheapest: BuyPlan; fewest: BuyPlan } {
  const wanted = new Set(needs.map((n) => n.id))
  const byId = new Map<string, Offer[]>()
  for (const o of offers) {
    if (!wanted.has(o.ingredient_id) || !(o.pack_g > 0) || !(o.price_vnd > 0)) continue
    byId.set(o.ingredient_id, [...(byId.get(o.ingredient_id) ?? []), o])
  }
  const keys = [...new Set([...byId.values()].flat().map((o) => shopKey(o.supplier)))]
  const run = (set: Set<string>) => buyFrom(needs, byId, (k) => set.has(k), shipFee)
  const full = run(new Set(keys))
  const covers = (p: BuyPlan) => p.missing.length === full.missing.length
  let cheapest = full
  let fewest = full
  const cheaper = (a: BuyPlan, b: BuyPlan) => a.total < b.total || (a.total === b.total && a.shops.length < b.shops.length)
  const fewer = (a: BuyPlan, b: BuyPlan) => a.shops.length < b.shops.length || (a.shops.length === b.shops.length && a.total < b.total)
  if (keys.length <= MAX_EXACT) {
    for (let mask = 1; mask < 1 << keys.length; mask++) {
      const p = run(new Set(keys.filter((_, i) => mask & (1 << i))))
      if (!covers(p)) continue
      if (cheaper(p, cheapest)) cheapest = p
      if (fewer(p, fewest)) fewest = p
    }
    return { cheapest, fewest }
  }
  // Thêm dần cửa hàng mua được nhiều món nhất, rồi bỏ những cửa hàng thừa
  const search = (better: (a: BuyPlan, b: BuyPlan) => boolean) => {
    const rank = (a: BuyPlan, b: BuyPlan) => a.missing.length < b.missing.length || (a.missing.length === b.missing.length && better(a, b))
    let set = new Set<string>()
    let cur = run(set)
    for (let improved = true; improved;) {
      improved = false
      let next: { set: Set<string>; plan: BuyPlan } | null = null
      for (const k of keys) {
        const s = new Set(set)
        if (!s.delete(k)) s.add(k)
        const plan = run(s)
        if (rank(plan, next?.plan ?? cur)) next = { set: s, plan }
      }
      if (next) {
        set = next.set
        cur = next.plan
        improved = true
      }
    }
    return better(full, cur) ? full : cur
  }
  return { cheapest: search(cheaper), fewest: search(fewer) }
}

export type KitPlan = {
  /** g thành phẩm mỗi bộ */
  batch_g: number
  /** số bộ dự định làm */
  sets: number
  /** bao bì, nhãn, túi đựng cho mỗi bộ (đồng) */
  packaging: number
  /** công cân, đóng gói mỗi bộ (đồng) */
  labor: number
  /** lãi mong muốn, % trên giá bán */
  margin: number
  /** hao hụt khi cân, % */
  waste: number
  /** phí gửi mỗi nơi mua (đồng) */
  ship: number
  /** cách mua đang chọn: tổng tiền thấp nhất hay ít nơi mua nhất */
  buy: 'cheapest' | 'fewest'
  /** nguyên liệu người mua tự chuẩn bị */
  excluded: string[]
}
export const DEFAULT_KIT: KitPlan = { batch_g: 100, sets: 10, packaging: 0, labor: 0, margin: 30, waste: 3, ship: 30000, buy: 'cheapest', excluded: ['ing_aqua'] }

export type KitCost = {
  /** nguyên liệu tính theo lượng dùng, chia đều phí gửi */
  ingredients: number
  cost: number
  /** null khi còn nguyên liệu chưa có giá: chưa đủ cơ sở để gợi ý giá bán */
  price: number | null
  profit: number | null
  /** tiền phải bỏ ra để làm đủ số bộ */
  outlay: number
  /** cần bán bao nhiêu bộ để thu lại tiền đã bỏ ra */
  breakEven: number | null
}

/** Làm tròn lên nghìn đồng */
const roundUp = (n: number) => Math.ceil(n / 1000 - 1e-9) * 1000

export function kitNeeds(items: { id: string; name: string; pct: number }[], k: KitPlan): Need[] {
  const m = new Map<string, Need>()
  for (const i of items) {
    if (!(i.pct > 0) || k.excluded.includes(i.id)) continue
    const g = (i.pct / 100) * k.batch_g * k.sets * (1 + k.waste / 100)
    const cur = m.get(i.id)
    if (cur) cur.g += g
    else m.set(i.id, { id: i.id, name: i.name, g })
  }
  return [...m.values()]
}

export function kitCost(plan: BuyPlan, k: KitPlan): KitCost {
  const sets = Math.max(1, k.sets)
  const ingredients = (plan.lines.reduce((s, l) => s + l.used, 0) + plan.ship) / sets
  const cost = ingredients + k.packaging + k.labor
  const known = plan.missing.length === 0 && plan.lines.length > 0
  const price = known ? roundUp(cost / (1 - Math.min(90, Math.max(0, k.margin)) / 100)) : null
  const outlay = plan.total + (k.packaging + k.labor) * sets
  return { ingredients, cost, price, profit: price === null ? null : price - cost, outlay, breakEven: price ? Math.ceil(outlay / price) : null }
}

const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v)
  return v !== null && v !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d
}

/** Đọc kế hoạch bộ kit đã lưu, bỏ qua giá trị lạ */
export function readKitPlan(raw: unknown): KitPlan {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_KIT
  return {
    batch_g: num(r.batch_g, 1, 100000, d.batch_g),
    sets: Math.round(num(r.sets, 1, 10000, d.sets)),
    packaging: num(r.packaging, 0, 1e8, d.packaging),
    labor: num(r.labor, 0, 1e8, d.labor),
    margin: num(r.margin, 0, 90, d.margin),
    waste: num(r.waste, 0, 50, d.waste),
    ship: num(r.ship, 0, 1e7, d.ship),
    buy: r.buy === 'fewest' ? 'fewest' : 'cheapest',
    excluded: Array.isArray(r.excluded) ? r.excluded.filter((x): x is string => typeof x === 'string').slice(0, 60) : d.excluded,
  }
}
