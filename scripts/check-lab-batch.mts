/**
 * Kiểm thử phép tính một mẻ của Phòng pha chế (tổng %, gam theo pha, cảnh báo, giá vốn, bộ kit), chạy thẳng bằng Node:
 *   node scripts/check-lab-batch.mts
 * Nguyên liệu và giới hạn pháp lý lấy từ dữ liệu mở data/json/seed_all.json.
 */
import { readFileSync } from 'node:fs'
import { ApiError } from '../lib/api/http.ts'
import { parseBatchInput } from '../lib/api/lab-input.ts'
import type { Offer } from '../lib/costing.ts'
import { indexLimits, type LegalArea, type LegalLimit } from '../lib/design.ts'
import { allergenWarnings, buildKit, calculateBatch, checkSafety, checkTotal, estimateCost, phaseOf, resolveLines, weighByPhase, type BatchContext, type BatchIngredient, type BatchInput } from '../lib/lab-batch.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}

type Seed = {
  ingredients: { id: string; name_vi: string; inci_name: string; functions: string[]; allergens: string[]; phase_hint: string | null; typical_use_pct: { min: number; max: number } | null }[]
  regulatory_limits: { ingredient_id: string; jurisdiction: string; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; ref: string | null }[]
}
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as Seed
const ingredients = new Map(seed.ingredients.map((i): [string, BatchIngredient] => [i.id, {
  id: i.id, name_vi: i.name_vi, inci_name: i.inci_name, functions: i.functions, allergens: i.allergens ?? [], phase_hint: i.phase_hint,
  typical_use_min: i.typical_use_pct?.min ?? null, typical_use_max: i.typical_use_pct?.max ?? null,
}]))
const VN: LegalArea = { code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' }
const EU: LegalArea = { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' }
const ctx: BatchContext = {
  ingredients,
  limits: indexLimits(seed.regulatory_limits.map((l) => ({
    id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: l.max_pct, factor: l.acid_factor, ref: l.ref,
    ...(l.ingredient_id === 'ing_salicylic_acid' && { body: 0.5, lip: 0.5, dry: true }), // cột này chỉ có trong CSDL
  }))),
  areas: [VN, EU],
  covers: { ing_phenoxyethanol: ['bacteria', 'fungi'] },
  offers: [],
  owned: new Set(),
}
const input = (items: Record<string, number>, over: Record<string, unknown> = {}): BatchInput =>
  parseBatchInput({ items: Object.entries(items).map(([id, pct]) => ({ id, pct })), batch: 100, ...over }).input
const linesOf = (items: Record<string, number>) => resolveLines(input(items).items, ingredients).lines
/** Cảnh báo dạng "red:over_limit:ing_x" cho dễ so */
const alerts = (items: Record<string, number>, over: Record<string, unknown> = {}, c = ctx) =>
  checkSafety(linesOf(items), input(items, over), c).map((w) => `${w.level}:${w.code}:${w.ingredientIds.join('+')}`)

console.log('Đầu vào')
const wrong = (raw: unknown) => {
  try { parseBatchInput(raw) } catch (e) { return e instanceof ApiError && e.status === 400 ? e.fields?.map((f) => f.field) : String(e) }
  return 'không báo lỗi'
}
const one = [{ id: 'ing_aqua', pct: 100 }]
eq(['500g', '0,5 kg', 500].map((batch) => parseBatchInput({ items: one, batch }).input.batchG), [500, 500, 500], 'khối lượng mẻ nhận số, "500g", "0,5 kg"')
eq(wrong(null), ['items', 'batch'], 'không gửi gì')
eq(wrong({ items: [{ id: 'A B', pct: 1 }, { id: 'ing_aqua', pct: '5' }, { id: 'ing_aqua', pct: -1 }, { id: 'ing_aqua', pct: NaN }, null], batch: 0, ph: 15, regions: ['US'], productType: 'x', category: 'x', title: 5 }),
  ['items[0].id', 'items[1].pct', 'items[2].pct', 'items[3].pct', 'items[4].id', 'batch', 'title', 'ph', 'regions', 'productType', 'category'], 'báo mọi chỗ sai trong một lần')
eq([wrong({ items: one, batch: '200 tấn' }), wrong({ items: one, batch: 100_001 }), wrong({ items: Array(61).fill(one[0]), batch: 1 })], [['batch'], ['batch'], ['items']], 'mẻ quá lớn, quá nhiều nguyên liệu')
eq(parseBatchInput({ items: one, batch: 100 }).input.kit.sets, 1, 'mặc định một bộ kit')
eq(parseBatchInput({ items: one, batch: 100, kit: { margin: 500, sets: 0 } }).input.kit, { sets: 1, packaging: 0, labor: 0, margin: 90, waste: 3, ship: 30000, buy: 'cheapest' }, 'số của bộ kit được kéo về khoảng cho phép')

console.log('Tổng tỷ lệ')
const total = (pcts: number[], g = 500) => { const { status, diffPct, diffG } = checkTotal(pcts.map((pct) => ({ pct })), g); return [status, diffPct, diffG] }
eq(total([70, 20, 10]), ['ok', 0, 0], 'đủ 100%')
eq(total([0.1, 0.2, 99.7]), ['ok', 0, 0], 'sai số dấu phẩy động không thành cảnh báo')
eq(total([33.33, 33.33, 33.33]), ['ok', 0, 0], 'ba chất 33,33% coi là đủ')
eq(total([70, 20]), ['missing', 10, 50], 'thiếu 10% là 50 g của mẻ 500 g')
eq(total([95, 7.5]), ['excess', 2.5, 12.5], 'dư 2,5% là 12,5 g')
eq(total([99.98]), ['missing', 0.02, 0.1], 'lệch 0,02% đã báo')
eq(total([]), ['missing', 100, 500], 'chưa có chất nào')

console.log('Cân theo pha')
const cream = { ing_aqua: 70, ing_glycerin: 5, ing_shea: 15, ing_beeswax: 4, ing_niacinamide: 4, ing_tocopherol: 0.5, ing_phenoxyethanol: 0.9, ing_ehg: 0.1, ing_retinol: 0.05, ing_kaolin: 0.45 }
eq(weighByPhase(linesOf(cream), 500).map((p) => [p.code, p.pct, p.grams, p.items.map((i) => i.id.slice(4))]), [
  ['water', 75, 375, ['aqua', 'glycerin']],
  ['oil', 20, 100, ['shea', 'beeswax', 'tocopherol', 'kaolin', 'retinol']],
  ['active', 5, 25, ['niacinamide', 'phenoxyethanol', 'ehg']],
], 'kem 500 g: hoạt chất tan trong dầu ở pha dầu, bảo quản ở pha cuối')
eq(phaseOf({ functions: ['preservative'], phase_hint: 'oil' }), 'active', 'chất bảo quản tan trong dầu vẫn thêm cuối')
eq(phaseOf({ functions: ['ph_adjuster'], phase_hint: 'water' }), 'active', 'chất chỉnh pH thêm cuối')
eq(phaseOf({ functions: [], phase_hint: null }), 'water', 'chưa rõ pha thì coi là pha nước')
eq(weighByPhase(linesOf({ ing_glycerin: 3.333 }), 100)[0].items[0].grams, 3.33, 'từ 1 g làm tròn 0,01 g')
eq(weighByPhase(linesOf({ ing_retinol: 0.05 }), 100)[0].items.map((i) => [i.grams, i.hardToWeigh]), [[0.05, true]], 'dưới 0,1 g báo khó cân')
eq(weighByPhase(linesOf({ ing_retinol: 0.1 }), 100)[0].items[0].hardToWeigh, false, 'đúng 0,1 g thì chưa báo')
eq(resolveLines([{ id: 'ing_aqua', pct: 40 }, { id: 'ing_aqua', pct: 30 }, { id: 'ing_khong_co', pct: 1 }, { id: 'ing_glycerin', pct: 0 }], ingredients), { lines: [{ ing: ingredients.get('ing_aqua'), pct: 70 }], unknown: ['ing_khong_co'] }, 'gộp dòng trùng, bỏ dòng 0%, tách mã lạ')

console.log('An toàn, pháp lý')
const base = { ing_aqua: 90, ing_phenoxyethanol: 0.9 }
eq(alerts(base), [], 'công thức nền đạt thì không báo gì')
eq(alerts({ ing_aqua: 90, ing_phenoxyethanol: 1.2 }), ['red:over_limit:ing_phenoxyethanol'], 'phenoxyethanol 1,2% vượt mức, chỉ báo đỏ một lần')
{
  const w = checkSafety(linesOf({ ing_aqua: 90, ing_phenoxyethanol: 1.2 }), input(base), ctx)[0]
  eq([w.areas, w.pct, w.maxPct], [['Việt Nam', 'EU'], 1.2, 1], 'nêu khu vực, tỷ lệ đang dùng và mức tối đa')
}
eq(alerts({ ...base, ing_salicylic_acid: 1.5 }), [], 'axit salicylic 1,5% cho mặt là đạt')
eq(alerts({ ...base, ing_salicylic_acid: 1.5 }, { category: 'body_care' }), ['red:over_limit:ing_salicylic_acid'], 'cùng mức đó vượt ở sản phẩm dưỡng thể')
eq(alerts({ ...base, ing_salicylic_acid: 0.5 }, { title: 'Xịt BHA' }), ['yellow:inhalation:ing_salicylic_acid'], 'dạng xịt là lưu ý')
eq(alerts({ ...base, ing_salicylic_acid: 1.5 }, { title: 'Xịt BHA', category: 'body_care' }), ['red:over_limit:ing_salicylic_acid', 'yellow:inhalation:ing_salicylic_acid'], 'vừa vượt mức vừa là dạng xịt thì báo cả hai')
eq(alerts({ ...base, ing_zinc_pyrithione: 0.5 }), ['red:banned:ing_zinc_pyrithione'], 'chất bị cấm báo đỏ, không báo trùng')
eq(alerts({ ing_aqua: 90, ing_glycerin: 5 }), ['red:no_preservative:'], 'có nước mà thiếu bảo quản là đỏ')
eq(alerts({ ing_shea: 100 }).filter((a) => a.includes('preservative')), [], 'công thức khan không cần bảo quản')
eq(alerts(base, {}, { ...ctx, covers: { ing_phenoxyethanol: ['bacteria'] } }), ['yellow:weak_preservative:ing_phenoxyethanol'], 'bảo quản chưa chống được nấm')
eq(alerts({ ...base, ing_niacinamide: 8 }), ['yellow:over_typical:ing_niacinamide'], 'trên mức thường dùng là lưu ý')
eq(alerts({ ...base, ing_sodium_benzoate: 0.3, ing_ascorbic_acid: 10 }).filter((a) => a.includes('hazard')), ['yellow:hazard:ing_sodium_benzoate+ing_ascorbic_acid'], 'benzoat gặp vitamin C có thể tạo benzen')
const label = (pct: number, kind: 'leave_on' | 'rinse_off') => allergenWarnings(linesOf({ ing_lavender_oil: pct }), kind).map((w) => [w.level, w.message.includes('ghi tên')])
eq([label(0.3, 'leave_on'), label(0.01, 'rinse_off'), label(0.01, 'leave_on')], [[['yellow', true]], [['yellow', false]], [['yellow', true]]], 'tinh dầu oải hương: lưu ý dị ứng, chỉ nhắc ghi nhãn khi trên ngưỡng')
{
  const levels = alerts({ ing_aqua: 80, ing_lavender_oil: 0.3, ing_phenoxyethanol: 1.2 }).map((a) => a.split(':')[0])
  eq(levels, [...levels].sort(), 'cảnh báo đỏ đứng trước')
}

console.log('Giá vốn, bộ kit')
const offer = (id: string, supplier: string, pack_g: number, price_vnd: number): Offer => ({ ingredient_id: id, supplier, pack_g, price_vnd, kind: 'listing' })
const serum = { ing_aqua: 90, ing_glycerin: 5, ing_niacinamide: 4, ing_phenoxyethanol: 1 }
const offers = [offer('ing_glycerin', 'A', 50, 20_000), offer('ing_niacinamide', 'A', 50, 100_000), offer('ing_phenoxyethanol', 'A', 100, 50_000)]
const kitIn = (over: Record<string, unknown> = {}) => parseBatchInput({ items: one, batch: 500, kit: { waste: 0, ship: 30_000, margin: 50, ...over } }).input.kit
{
  // 500 g: glycerin 25 g × 400 đ = 10.000; niacinamide 20 g × 2.000 = 40.000; phenoxyethanol 5 g × 500 = 2.500
  const { kit, vndPerGram } = buildKit(linesOf(serum), 500, kitIn(), offers, new Set())
  const cost = estimateCost(linesOf(serum), 500, vndPerGram)
  eq([cost.items.map((i) => i.costVnd), cost.totalVnd, cost.vndPerGram, cost.missingPrice], [[10_000, 40_000, 2_500], 52_500, 105, []], 'giá vốn mẻ 500 g, không tính nước cất')
  eq([kit.goodsVnd, kit.shipVnd, kit.costPerKitVnd, kit.suggestedPriceVnd], [170_000, 30_000, 82_500, 165_000], 'mua nguyên gói 170.000 đ; giá vốn bộ gồm phí gửi; lãi 50%')
  eq([kit.selfPrepared, kit.items.map((i) => [i.id, i.packs, i.status])], [[ingredients.get('ing_aqua')!.name_vi], [['ing_glycerin', 1, 'buy'], ['ing_niacinamide', 1, 'buy'], ['ing_phenoxyethanol', 1, 'buy']]], 'danh sách cần mua, nước cất tự chuẩn bị')
}
{
  const { kit } = buildKit(linesOf(serum), 500, kitIn({ sets: 3, waste: 10 }), offers, new Set())
  eq(kit.items.map((i) => [i.gramsPerKit, i.gramsNeeded, i.packs]), [[25, 82.5, 2], [20, 66, 2], [5, 16.5, 1]], 'ba bộ, hao hụt 10%: làm tròn lên số gói')
}
{
  const { kit, vndPerGram } = buildKit(linesOf(serum), 500, kitIn(), offers.slice(0, 2), new Set())
  const cost = estimateCost(linesOf(serum), 500, vndPerGram)
  eq([cost.knownVnd, cost.totalVnd, cost.missingPrice, kit.costPerKitVnd, kit.suggestedPriceVnd, kit.items[2].status], [50_000, null, ['ing_phenoxyethanol'], null, null, 'no_price'], 'thiếu giá một chất thì không đưa ra tổng')
}
{
  const { kit, vndPerGram } = buildKit(linesOf(serum), 500, kitIn(), offers, new Set(['ing_niacinamide']))
  eq([kit.items[1].status, kit.goodsVnd, kit.costPerKitVnd, estimateCost(linesOf(serum), 500, vndPerGram).totalVnd], ['owned', 70_000, 82_500, 52_500], 'chất có trong tủ không mua lại nhưng vẫn tính giá vốn')
  const all = buildKit(linesOf(serum), 500, kitIn(), offers, new Set(offers.map((o) => o.ingredient_id))).kit
  eq([all.goodsVnd, all.shipVnd, all.costPerKitVnd, all.suggestedPriceVnd], [0, 0, 52_500, 105_000], 'có sẵn hết thì không phí gửi')
}
{
  const bulk = [...offers, offer('ing_glycerin', 'B', 25_000, 1_000_000)]
  const { kit, vndPerGram } = buildKit(linesOf(serum), 500, kitIn(), bulk, new Set())
  eq([kit.shops, estimateCost(linesOf(serum), 500, vndPerGram).items[0].costVnd], [['A'], 10_000], 'giá vốn theo gói thật sự mua, không theo giá sỉ thùng 25 kg')
}

console.log('Trọn gói')
{
  const run = (items: Record<string, number>, over: Record<string, unknown> = {}) => calculateBatch(input(items, { batch: '500g', kit: { waste: 0 }, ...over }), { ...ctx, offers })
  const r = run(serum)
  eq([r.verdict, r.total.status, r.phases.map((p) => p.code), r.warnings, r.cost.totalVnd, r.unknownIds], ['ok', 'ok', ['water', 'active'], [], 52_500, []], 'serum đạt')
  eq(Object.keys(r), ['verdict', 'batchG', 'total', 'phases', 'warnings', 'cost', 'kit', 'unknownIds'], 'đủ các phần')
  eq(JSON.parse(JSON.stringify(r)), r, 'kết quả là JSON thuần')
  eq([run({ ...serum, ing_aqua: 80 }).verdict, run({ ...serum, ing_phenoxyethanol: 1.2 }).verdict], ['yellow', 'red'], 'tổng thiếu là vàng, vượt mức là đỏ')
  const odd = run({ ...serum, ing_aqua: 85, ing_khong_co: 5 })
  eq([odd.verdict, odd.total.status, odd.unknownIds], ['yellow', 'ok', ['ing_khong_co']], 'mã lạ: báo riêng, vẫn tính vào tổng')
  const none = run({ ing_aqua: 0 })
  eq([none.phases, none.cost.totalVnd, none.kit.costPerKitVnd, none.kit.items], [[], null, null, []], 'mọi dòng 0% không gây lỗi')
}

console.log(failed ? `${failed} kiểm thử phòng pha chế lỗi` : 'Tất cả kiểm thử phòng pha chế đạt')
process.exit(failed ? 1 : 0)
