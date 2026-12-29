/**
 * Tính một mẻ của Phòng pha chế: kiểm tổng tỷ lệ, quy ra gam theo pha, cảnh báo an toàn và pháp lý, giá vốn và bộ kit.
 *
 * Hàm thuần: không đọc CSDL, không đọc giờ, cùng đầu vào thì cùng kết quả. Dữ liệu nạp ở lib/api/lab.service.ts,
 * kiểm thử ở scripts/check-lab-batch.mts. Giới hạn pháp lý, chất kỵ nhau và cách chọn nơi mua dùng chung với
 * trình soạn công thức (design.ts, hazards.ts, costing.ts) nên hai nơi không thể kết luận khác nhau.
 */
import { cheapestPerGram, kitCost, kitNeeds, perGram, planPurchase, type KitPlan, type Offer } from './costing.ts'
import { checkLegal, missingRoles, productForm, type Germ, type LegalArea, type LegalHit, type LegalLimit, type ProductKind } from './design.ts'
import { checkHazards } from './hazards.ts'
import { isBanned, isWaterBase } from './ingredients.ts'

// ---------------------------------------------------------------- đầu vào

export type BatchInput = {
  /** pct: % khối lượng trong thành phẩm */
  items: { id: string; pct: number }[]
  /** tổng khối lượng mẻ, gam */
  batchG: number
  kind: ProductKind
  /** face_care, body_care, lip_care… Một số chất có mức riêng cho dưỡng thể và môi */
  category: string
  /** tên sản phẩm: có chữ "xịt", "phấn", "bột" thì xét thêm nguy cơ hít phải */
  title: string
  ph: number | null
  /** số bộ, hao hụt, bao bì, công, lãi, phí gửi, cách mua */
  kit: Omit<KitPlan, 'batch_g' | 'excluded'>
}
export type BatchIngredient = {
  id: string
  name_vi: string
  inci_name: string
  functions: string[]
  allergens: string[]
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
}
export type BatchContext = {
  ingredients: Map<string, BatchIngredient>
  limits: Map<string, LegalLimit[]>
  /** khu vực cần xét: Việt Nam, ASEAN, EU */
  areas: LegalArea[]
  /** chất bảo quản chống được gì; thiếu một chất thì hiểu là chưa rõ */
  covers: Record<string, Germ[]>
  offers: Offer[]
  /** nguyên liệu đã có trong tủ, không cần mua */
  owned: Set<string>
}
export type BatchLine = { ing: BatchIngredient; pct: number }

const round = (n: number, digits: number) => Number(n.toFixed(digits))
// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const vn = (n: number) => number.format(n)

/** Gộp các dòng trùng nguyên liệu (cộng %), bỏ dòng 0 %. Mã không có trong thư viện trả riêng để báo cho người dùng. */
export function resolveLines(items: BatchInput['items'], ingredients: BatchContext['ingredients']): { lines: BatchLine[]; unknown: string[] } {
  const lines = new Map<string, BatchLine>()
  const unknown = new Set<string>()
  for (const { id, pct } of items) {
    if (!(pct > 0)) continue
    const ing = ingredients.get(id)
    const line = lines.get(id)
    if (!ing) unknown.add(id)
    else if (line) line.pct += pct
    else lines.set(id, { ing, pct })
  }
  return { lines: [...lines.values()], unknown: [...unknown] }
}

// ---------------------------------------------------------------- 1. tổng tỷ lệ

export type TotalCheck = {
  status: 'ok' | 'missing' | 'excess'
  totalPct: number
  /** phần còn thiếu hoặc bị dư, luôn dương */
  diffPct: number
  /** phần đó tương ứng bao nhiêu gam của mẻ */
  diffG: number
  message: string
}
/** Ba chất 33,33 % cộng lại là 99,99 %: lệch tới mức này là do làm tròn, không phải sai công thức */
const TOTAL_TOLERANCE = 0.01

/**
 * tổng = Σ %          lệch = tổng − 100
 * thiếu khi lệch < 0, dư khi lệch > 0;   gam lệch = |lệch| ÷ 100 × khối lượng mẻ
 */
export function checkTotal(items: { pct: number }[], batchG: number): TotalCheck {
  const totalPct = round(items.reduce((s, i) => s + i.pct, 0), 3)
  const diffPct = round(Math.abs(totalPct - 100), 3)
  if (diffPct <= TOTAL_TOLERANCE) return { status: 'ok', totalPct, diffPct: 0, diffG: 0, message: 'Tổng tỷ lệ đủ 100%.' }
  const diffG = round((diffPct / 100) * batchG, 2)
  return totalPct < 100
    ? { status: 'missing', totalPct, diffPct, diffG, message: `Tổng tỷ lệ là ${vn(totalPct)}%, còn thiếu ${vn(diffPct)}% (${vn(diffG)} g). Thường bù bằng nước cất hoặc dầu nền.` }
    : { status: 'excess', totalPct, diffPct, diffG, message: `Tổng tỷ lệ là ${vn(totalPct)}%, dư ${vn(diffPct)}% (${vn(diffG)} g). Thường bớt ở nước cất hoặc dầu nền.` }
}

// ---------------------------------------------------------------- 2. quy ra gam, chia pha

export const BATCH_PHASES = [
  { code: 'water', name: 'Pha nước' },
  { code: 'oil', name: 'Pha dầu' },
  { code: 'active', name: 'Pha hoạt chất, bảo quản' },
] as const
export type BatchPhase = (typeof BATCH_PHASES)[number]['code']

const LAST_STEP = ['preservative', 'preservative_booster', 'ph_adjuster']
const ACTIVE = ['active', 'exfoliant']

/**
 * Thứ tự xét:
 *  1. chất bảo quản, chất chỉnh pH, chất ghi "pha nguội" trong thư viện: pha hoạt chất, bảo quản
 *  2. chất ghi pha dầu: pha dầu, kể cả hoạt chất tan trong dầu (retinol, màng lọc nắng) vì phải hoà vào dầu
 *  3. chức năng đầu tiên là hoạt chất hoặc tẩy da chết: pha hoạt chất, bảo quản
 *  4. bột, sáp và chất rắn khác: cân cùng pha dầu; còn lại là pha nước
 */
export function phaseOf(ing: Pick<BatchIngredient, 'functions' | 'phase_hint'>): BatchPhase {
  if (ing.phase_hint === 'cool_down' || ing.functions.some((f) => LAST_STEP.includes(f))) return 'active'
  if (ing.phase_hint === 'oil') return 'oil'
  if (ACTIVE.includes(ing.functions[0])) return 'active'
  return ing.phase_hint === 'solid' ? 'oil' : 'water'
}

export type WeighItem = { id: string; name: string; inci: string; pct: number; grams: number; /** cân 0,01 g sai trên 5 % ở lượng này */ hardToWeigh: boolean }
export type WeighPhase = { code: BatchPhase; name: string; pct: number; grams: number; items: WeighItem[] }

/** Dưới 1 g giữ ba số lẻ, vì làm tròn hai số lẻ đã sai đáng kể với hoạt chất liều nhỏ */
const roundGram = (g: number) => round(g, g < 1 ? 3 : 2)
/** Cân 0,01 g có thể lệch ±0,005 g; dưới 0,1 g thì lệch đó vượt 5 % */
const MIN_WEIGH_G = 0.1

/**
 * gam = % ÷ 100 × khối lượng mẻ
 * Gam của pha cộng từ số chưa làm tròn, nên không dồn sai số làm tròn của từng chất.
 */
export function weighByPhase(lines: BatchLine[], batchG: number): WeighPhase[] {
  return BATCH_PHASES.map(({ code, name }) => {
    const mine = lines.filter((l) => phaseOf(l.ing) === code).sort((a, b) => b.pct - a.pct)
    const pct = mine.reduce((s, l) => s + l.pct, 0)
    return {
      code, name, pct: round(pct, 3), grams: roundGram((pct / 100) * batchG),
      items: mine.map(({ ing, pct }) => {
        const g = (pct / 100) * batchG
        return { id: ing.id, name: ing.name_vi, inci: ing.inci_name, pct: round(pct, 3), grams: roundGram(g), hardToWeigh: g < MIN_WEIGH_G - 1e-9 }
      }),
    }
  }).filter((p) => p.items.length)
}

// ---------------------------------------------------------------- 3. an toàn, pháp lý

export type BatchWarning = {
  /** red: nguy hiểm hoặc bị cấm, không nên làm; yellow: lưu ý */
  level: 'red' | 'yellow'
  code: 'banned' | 'over_limit' | 'hazard' | 'no_preservative' | 'weak_preservative' | 'inhalation' | 'not_listed' | 'unverified' | 'over_typical' | 'allergen'
  ingredientIds: string[]
  message: string
  /** khu vực áp dụng, chỉ có ở cảnh báo pháp lý */
  areas?: string[]
  pct?: number
  /** % nguyên liệu tối đa được dùng, mức chặt nhất trong các khu vực trên */
  maxPct?: number
  ref?: string
}

/**
 * Liều tối đa theo luật. Có giới hạn tính theo axit (muối benzoat, sorbat…) nên so:
 *   % nguyên liệu × hệ số quy về axit > mức cho phép   →  vượt
 *   % nguyên liệu tối đa = mức cho phép ÷ hệ số
 */
export function legalWarnings(lines: BatchLine[], input: Pick<BatchInput, 'kind' | 'category' | 'title'>, ctx: Pick<BatchContext, 'limits' | 'areas'>): BatchWarning[] {
  const form = productForm(input.category, input.kind, input.title)
  return lines.flatMap(({ ing, pct }): BatchWarning[] => {
    if (isBanned(ing)) return [] // đã báo cấm, không cần báo thêm mức
    const hits = checkLegal(ing, pct, input.kind, ctx.areas, ctx.limits, form)
    // checkLegal chỉ trả lỗi nặng nhất; xét ở 0 % để chất vừa vượt mức vừa không được hít vẫn báo đủ cả hai
    const inhaled = checkLegal(ing, 0, input.kind, ctx.areas, ctx.limits, form).filter((h) => h.status === 'condition')
    const of = (status: LegalHit['status']) => hits.filter((h) => h.status === status)
    const warn = (found: LegalHit[], level: BatchWarning['level'], code: BatchWarning['code'], text: (areas: string, max: number | null) => string): BatchWarning[] => {
      if (!found.length) return []
      const strict = found.reduce((a, b) => ((b.max ?? Infinity) < (a.max ?? Infinity) ? b : a))
      const areas = found.map((h) => h.area)
      return [{
        level, code, ingredientIds: [ing.id], areas, pct: round(pct, 3), message: text(areas.join(', '), strict.max),
        ...(strict.max !== null && { maxPct: strict.max }), ...(strict.ref && { ref: strict.ref }),
      }]
    }
    return [
      ...warn(of('exceeds'), 'red', 'over_limit', (at, max) => (max === 0
        ? `${ing.name_vi} không được dùng cho loại sản phẩm này (${at}).`
        : `${ing.name_vi} ${vn(pct)}% vượt mức tối đa ${vn(max ?? 0)}% (${at}).`)),
      ...warn(inhaled, 'yellow', 'inhalation', (at) => `${ing.name_vi} không được dùng ở sản phẩm có thể hít vào phổi (${at}). Với dạng xịt hoặc bột rời, hãy đổi dạng hoặc bỏ chất này.`),
      ...warn(of('not_listed'), 'yellow', 'not_listed', (at) => `Chưa thấy ${ing.name_vi} trong danh mục chất bảo quản được phép (${at}). Cần đối chiếu văn bản gốc trước khi bán.`),
      ...warn(of('unverified'), 'yellow', 'unverified', (at) => `Chưa có giới hạn đã đối chiếu của ${ing.name_vi} ở ${at}.`),
    ]
  })
}

export const ALLERGEN_NAME: Record<string, string> = {
  tree_nut: 'hạt cây', peanut: 'đậu phộng', soy: 'đậu nành', gluten: 'gluten', wheat: 'lúa mì', milk: 'sữa', egg: 'trứng', fish: 'cá', sesame: 'mè',
  lupin: 'đậu lupin', lanolin: 'lanolin', propolis: 'keo ong', bee_venom: 'nọc ong', asteraceae: 'họ cúc',
}
/** Ngưỡng phải ghi tên chất gây dị ứng hương liệu trên nhãn, % trong thành phẩm */
const LABEL_ALLERGEN_PCT: Record<ProductKind, number> = { leave_on: 0.001, rinse_off: 0.01 }

/**
 * Chất gây dị ứng luôn là lưu ý (vàng): không bị cấm, nhưng người dị ứng phải tránh và có thể phải ghi nhãn.
 * Thư viện ghi "fragrance" cùng tên từng chất; hàm lượng của từng chất trong tinh dầu tuỳ lô nên chỉ nêu ngưỡng,
 * không kết luận đã vượt. Nguyên liệu dùng không quá ngưỡng thì chất bên trong cũng không thể vượt.
 */
export function allergenWarnings(lines: BatchLine[], kind: ProductKind): BatchWarning[] {
  return lines.flatMap(({ ing, pct }): BatchWarning[] => {
    if (!ing.allergens.length || isBanned(ing)) return []
    const scented = ing.allergens.includes('fragrance')
    const names = ing.allergens.filter((a) => a !== 'fragrance').map((a) => ALLERGEN_NAME[a] ?? a.replaceAll('_', ' '))
    const label = scented && names.length > 0 && pct > LABEL_ALLERGEN_PCT[kind]
    return [{
      level: 'yellow', code: 'allergen', ingredientIds: [ing.id], pct: round(pct, 3),
      message: `${ing.name_vi} có thể gây dị ứng${names.length ? `: ${names.join(', ')}` : ' vì là hương liệu'}. Người dị ứng với chất này cần tránh.`
        + (label ? ` Phải ghi tên từng chất trên nhãn khi chất đó vượt ${vn(LABEL_ALLERGEN_PCT[kind])}% trong thành phẩm.` : ''),
    }]
  })
}

/** Mọi cảnh báo của mẻ, đỏ xếp trước */
export function checkSafety(lines: BatchLine[], input: Pick<BatchInput, 'kind' | 'category' | 'title' | 'ph'>, ctx: Pick<BatchContext, 'limits' | 'areas' | 'covers'>): BatchWarning[] {
  const out: BatchWarning[] = []
  for (const { ing, pct } of lines) {
    if (isBanned(ing)) out.push({ level: 'red', code: 'banned', ingredientIds: [ing.id], pct: round(pct, 3), maxPct: 0, message: `${ing.name_vi} bị cấm trong mỹ phẩm hoặc không được tự pha. Bỏ chất này khỏi công thức.` })
  }
  const legal = legalWarnings(lines, input, ctx)
  out.push(...legal)

  // Cặp chất kỵ nhau (tạo nitrosamin, benzen, hydroquinon…) và giới hạn cộng dồn của cả nhóm chất
  const byInci = new Map(lines.map((l) => [l.ing.inci_name, l.ing.id]))
  for (const h of checkHazards(lines.map((l) => ({ name: l.ing.inci_name, pct: l.pct })), input.kind, input.ph)) {
    out.push({ level: h.level === 'fail' ? 'red' : 'yellow', code: 'hazard', ingredientIds: [...new Set(h.names.flatMap((n) => byInci.get(n) ?? []))], message: `${h.title}: ${h.text}`, ref: h.basis })
  }

  // Có nước thì phải chống được cả vi khuẩn lẫn nấm
  const kept = lines.filter((l) => l.ing.functions.includes('preservative')).map((l) => l.ing.id)
  const role = missingRoles(
    lines.map((l) => ({ id: l.ing.id, functions: l.ing.functions, phase: l.ing.phase_hint, min: l.ing.typical_use_min, pct: l.pct, covers: ctx.covers[l.ing.id] })),
    lines.some((l) => isWaterBase(l.ing)), input.kind,
  ).find((r) => r.fn === 'preservative')
  if (role) {
    out.push(kept.length
      ? { level: 'yellow', code: 'weak_preservative', ingredientIds: kept, message: `Hệ bảo quản chưa đủ: ${role.why}.` }
      : { level: 'red', code: 'no_preservative', ingredientIds: [], message: 'Công thức có nước nhưng chưa có chất bảo quản: vi khuẩn, nấm mốc phát triển sau vài ngày.' })
  }

  const over = new Set(legal.filter((w) => w.code === 'over_limit').flatMap((w) => w.ingredientIds))
  for (const { ing, pct } of lines) {
    const max = ing.typical_use_max
    if (max === null || isBanned(ing) || isWaterBase(ing) || over.has(ing.id) || pct <= max + 1e-9) continue
    out.push({ level: 'yellow', code: 'over_typical', ingredientIds: [ing.id], pct: round(pct, 3), maxPct: max, message: `${ing.name_vi} ${vn(pct)}% cao hơn mức thường dùng ${vn(max)}%: dễ kích ứng, nhờn dính hoặc kém ổn định.` })
  }
  out.push(...allergenWarnings(lines, input.kind))
  return [...out.filter((w) => w.level === 'red'), ...out.filter((w) => w.level === 'yellow')]
}

// ---------------------------------------------------------------- 4. giá vốn, bộ kit

/** Nước cất người làm tự chuẩn bị: không tính tiền, không đưa vào bộ kit */
const SELF_PREPARED = ['ing_aqua']

export type CostItem = { id: string; name: string; grams: number; vndPerGram: number | null; costVnd: number | null }
export type BatchCost = {
  /** tổng tiền các chất đã có giá */
  knownVnd: number
  /** giá vốn nguyên liệu của mẻ; null khi còn chất chưa có giá, vì tổng thiếu sẽ thấp hơn thật */
  totalVnd: number | null
  vndPerGram: number | null
  items: CostItem[]
  missingPrice: string[]
}
/**
 * tiền mỗi chất = gam cần dùng × (giá gói ÷ gam mỗi gói)
 * giá vốn mẻ = Σ tiền mỗi chất;   giá mỗi gam thành phẩm = giá vốn ÷ khối lượng mẻ
 */
export function estimateCost(lines: BatchLine[], batchG: number, vndPerGram: Map<string, number>): BatchCost {
  const items = lines.filter((l) => !SELF_PREPARED.includes(l.ing.id)).map(({ ing, pct }): CostItem => {
    const g = (pct / 100) * batchG
    const unit = vndPerGram.get(ing.id) ?? null
    return { id: ing.id, name: ing.name_vi, grams: roundGram(g), vndPerGram: unit === null ? null : round(unit, 2), costVnd: unit === null ? null : Math.round(g * unit) }
  })
  const missingPrice = items.filter((i) => i.costVnd === null).map((i) => i.id)
  const knownVnd = items.reduce((s, i) => s + (i.costVnd ?? 0), 0)
  const totalVnd = missingPrice.length || !items.length ? null : knownVnd
  return { knownVnd, totalVnd, vndPerGram: totalVnd === null ? null : round(totalVnd / batchG, 2), items, missingPrice }
}

export type KitItem = {
  id: string
  name: string
  /** gam cho mỗi bộ kit, chưa tính hao hụt */
  gramsPerKit: number
  /** gam cần có cho tất cả các bộ, đã cộng hao hụt khi cân */
  gramsNeeded: number
  /** buy: cần mua; owned: đã có trong tủ; no_price: cần mua nhưng chưa có báo giá */
  status: 'buy' | 'owned' | 'no_price'
  supplier: string | null
  packG: number | null
  packs: number | null
  buyVnd: number | null
}
export type BatchKit = {
  sets: number
  items: KitItem[]
  /** người mua kit tự chuẩn bị */
  selfPrepared: string[]
  shops: string[]
  /** tiền hàng phải trả khi mua nguyên gói, và phí gửi của các nơi mua */
  goodsVnd: number
  shipVnd: number
  /** cho mỗi bộ; null khi còn chất chưa có giá */
  costPerKitVnd: number | null
  suggestedPriceVnd: number | null
}

/**
 * gam cần có   = % ÷ 100 × mẻ × số bộ × (1 + hao hụt ÷ 100)
 * số gói mua   = làm tròn lên (gam cần có ÷ gam mỗi gói)
 * giá vốn/bộ   = (tiền phần nguyên liệu dùng tới + phí gửi) ÷ số bộ + bao bì + công
 * giá bán/bộ   = giá vốn ÷ (1 − lãi ÷ 100), làm tròn lên nghìn đồng
 * Chất đã có trong tủ không cần mua nhưng vẫn tính vào giá vốn mỗi bộ.
 */
export function buildKit(lines: BatchLine[], batchG: number, kit: BatchInput['kit'], offers: Offer[], owned: Set<string>): { kit: BatchKit; vndPerGram: Map<string, number> } {
  const plan: KitPlan = { ...kit, batch_g: batchG, excluded: SELF_PREPARED }
  const needs = kitNeeds(lines.map((l) => ({ id: l.ing.id, name: l.ing.name_vi, pct: l.pct })), plan)
  const buy = planPurchase(needs.filter((n) => !owned.has(n.id)), offers, kit.ship)[kit.buy]
  const line = new Map(buy.lines.map((l) => [l.id, l]))
  // Giá mỗi gam: nơi đã chọn mua; chất có sẵn thì lấy giá rẻ nhất đang có
  const vndPerGram = new Map([...cheapestPerGram(offers.filter((o) => o.pack_g > 0 && o.price_vnd > 0)), ...buy.lines.map((l) => [l.id, perGram(l.offer)] as const)])
  const stocked = needs.filter((n) => owned.has(n.id))
  const known = needs.length > 0 && needs.every((n) => vndPerGram.has(n.id))
  const stockVnd = stocked.reduce((s, n) => s + n.g * (vndPerGram.get(n.id) ?? 0), 0) / kit.sets
  // Phần có sẵn cộng như một khoản cố định của mỗi bộ, để lãi tính trên toàn bộ giá vốn
  const cost = kitCost(buy, { ...plan, packaging: kit.packaging + stockVnd })
  const margin = 1 - kit.margin / 100
  return {
    vndPerGram,
    kit: {
      sets: kit.sets,
      items: needs.map((n): KitItem => {
        const l = line.get(n.id)
        return {
          id: n.id, name: n.name, gramsPerKit: roundGram(n.g / kit.sets / (1 + kit.waste / 100)), gramsNeeded: roundGram(n.g),
          status: owned.has(n.id) ? 'owned' : l ? 'buy' : 'no_price',
          supplier: l?.offer.supplier ?? null, packG: l?.offer.pack_g ?? null, packs: l?.packs ?? null, buyVnd: l?.buy ?? null,
        }
      }),
      selfPrepared: lines.filter((l) => SELF_PREPARED.includes(l.ing.id)).map((l) => l.ing.name_vi),
      shops: buy.shops, goodsVnd: buy.goods, shipVnd: buy.ship,
      costPerKitVnd: known ? Math.round(cost.cost) : null,
      suggestedPriceVnd: known ? Math.ceil(cost.cost / margin / 1000 - 1e-9) * 1000 : null,
    },
  }
}

// ---------------------------------------------------------------- trọn gói

export type BatchResult = {
  /** red khi có cảnh báo đỏ; yellow khi có cảnh báo vàng, tổng khác 100 % hoặc có mã lạ */
  verdict: 'ok' | 'yellow' | 'red'
  batchG: number
  total: TotalCheck
  phases: WeighPhase[]
  warnings: BatchWarning[]
  cost: BatchCost
  kit: BatchKit
  /** mã không có trong thư viện: không nằm trong phần cân, cảnh báo và giá, chỉ được cộng vào tổng % */
  unknownIds: string[]
}

/** Chạy cả bốn bước. Kết quả là JSON thuần, gửi thẳng cho trình duyệt được. */
export function calculateBatch(input: BatchInput, ctx: BatchContext): BatchResult {
  const { lines, unknown } = resolveLines(input.items, ctx.ingredients)
  const total = checkTotal(input.items, input.batchG)
  const warnings = checkSafety(lines, input, ctx)
  const { kit, vndPerGram } = buildKit(lines, input.batchG, input.kit, ctx.offers, ctx.owned)
  return {
    verdict: warnings.some((w) => w.level === 'red') ? 'red' : warnings.length || total.status !== 'ok' || unknown.length ? 'yellow' : 'ok',
    batchG: input.batchG,
    total,
    phases: weighByPhase(lines, input.batchG),
    warnings,
    cost: estimateCost(lines, input.batchG, vndPerGram),
    kit,
    unknownIds: unknown,
  }
}
