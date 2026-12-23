/**
 * Tương tác giữa các chất trên một bảng thành phần.
 *
 * Mỗi luật nhìn vào hai chất và nói chúng hỗ trợ nhau, cần điều kiện gì để làm việc được,
 * hay kìm nhau. Luật khớp theo mã nguyên liệu trong thư viện, theo khoá INCI của danh mục,
 * hoặc theo chức năng, nên dùng được cả cho nhãn chỉ có tên INCI.
 *
 * Nguồn: thực hành pha chế mỹ phẩm phổ biến và cảnh báo đã được công bố rộng rãi
 * (chelat tăng hiệu lực bảo quản; bảo quản gốc axit hữu cơ cần pH ≤ 5,5; natri benzoat với
 * axit ascorbic có thể sinh benzen; chất hoạt động bề mặt cation kết tủa với anion).
 * Đây là gợi ý đọc nhãn, không phải kết luận về sản phẩm thật.
 */
import { EMOLLIENTS, fmt, hasFn, type OptInput, type OptItem } from './optimize'

export type Kind = 'support' | 'needs' | 'clash'
export const KIND: Record<Kind, { label: string; hint: string }> = {
  support: { label: 'Hỗ trợ nhau', hint: 'Chất này làm chất kia tốt hơn hoặc bền hơn' },
  needs: { label: 'Cần điều kiện', hint: 'Chỉ làm việc đúng khi pH, nhiệt độ hay bao bì phù hợp' },
  clash: { label: 'Kìm nhau', hint: 'Giảm hiệu lực của nhau, hoặc nên tách ra hai sản phẩm' },
}

export type Pair = { a: string; b: string; kind: Kind; text: string }

const ACIDS = ['ing_salicylic_acid', 'ing_lactic_acid', 'ing_glycolic_acid', 'ing_ascorbic_acid', 'ing_gluconolactone', 'ing_mandelic_acid']
const ORGANIC_PRES = ['ing_sodium_benzoate', 'ing_potassium_sorbate', 'ing_dehydroacetic_acid', 'ing_benzyl_alcohol']
const CHELATORS = ['ing_disodium_edta', 'ing_sodium_phytate']

/** Khoá để so khớp: mã nguyên liệu, hoặc khoá INCI với chất chỉ có trong danh mục */
export const keyOf = (it: OptItem) => it.id
const is = (it: OptItem, ids: string[]) => ids.includes(it.id)
const unsat = (it: OptItem) => !!EMOLLIENTS[it.id]?.unsat
const occl = (it: OptItem) => (EMOLLIENTS[it.id]?.occl ?? 0) >= 3 || hasFn(it, 'wax', 'butter')

/** Các cặp tương tác tìm thấy trong một công thức hoặc một nhãn đã ước lượng tỷ lệ */
export function interactions(inp: OptInput): Pair[] {
  const items = inp.items.filter((i) => i.pct > 0 || i.is_qs)
  const out: Pair[] = []
  const add = (a: OptItem, b: OptItem, kind: Kind, text: string) => out.push({ a: a.id, b: b.id, kind, text })
  const phMax = inp.ph?.[1] ?? null
  const phMin = inp.ph?.[0] ?? null
  const big = (xs: OptItem[]) => xs.sort((a, b) => b.pct - a.pct)[0] ?? null

  // Các vai trò chính: mỗi luật cấu trúc chỉ nói một lần, với chất tiêu biểu nhất của vai trò kia,
  // để lưới không đầy những dòng lặp lại.
  const oils = items.filter((i) => i.phase_hint === 'oil' && !hasFn(i, 'emulsifier', 'co_emulsifier', 'active', 'antioxidant'))
  const topOil = big([...oils])
  const emuls = items.filter((i) => hasFn(i, 'emulsifier'))
  const thicks = items.filter((i) => hasFn(i, 'thickener'))
  const hums = items.filter((i) => hasFn(i, 'humectant'))
  const occls = items.filter(occl)
  const pres = items.filter((i) => hasFn(i, 'preservative'))
  const chelats = items.filter((i) => is(i, CHELATORS) || hasFn(i, 'chelator'))
  const antiox = items.filter((i) => i.id === 'ing_tocopherol' || (hasFn(i, 'antioxidant') && i.phase_hint === 'oil'))
  const unsats = items.filter(unsat)
  const acids = items.filter((i) => is(i, ACIDS))
  const phAdj = items.filter((i) => hasFn(i, 'ph_adjuster'))
  const water = items.find((i) => i.id === 'ing_aqua') ?? null

  // Hỗ trợ
  if (chelats.length && pres.length) {
    const a = big([...chelats]), b = big([...pres])
    add(a, b, 'support', `${a.name} khoá ion kim loại trong nước, nhờ đó ${b.name.toLowerCase()} giữ được hiệu lực lâu hơn và sản phẩm ít đổi màu.`)
  }
  if (antiox.length && unsats.length) {
    const a = big([...antiox]), b = big([...unsats])
    if (a.id !== b.id) add(a, b, 'support', `${a.name} chống oxy hoá cho ${b.name.toLowerCase()}, loại dầu giàu axit béo không no dễ ôi và đổi mùi sau 1–2 tháng.`)
  }
  if (inp.contains_water && emuls.length && topOil) {
    const a = big([...emuls])
    const oilTotal = oils.reduce((s, i) => s + i.pct, 0)
    const emulTotal = emuls.reduce((s, i) => s + i.pct, 0)
    add(a, topOil, 'support', `${a.name} giữ ${fmt(oilTotal)}% pha dầu phân tán trong nước (chất nhũ hoá ${fmt(emulTotal)}%, bền khi bằng 20–25% pha dầu); không có nó thì hai pha tách lớp.`)
  }
  if (hums.length && occls.length) {
    const a = big([...hums]), b = big([...occls])
    if (a.id !== b.id) add(a, b, 'support', `${a.name} hút nước vào lớp sừng, ${b.name.toLowerCase()} phủ lên trên giữ lại phần nước đó.`)
  }
  if (inp.contains_water && thicks.length && (emuls.length || topOil)) {
    const a = big([...thicks]), b = big([...emuls]) ?? topOil
    if (b && a.id !== b.id) add(a, b, 'support', `${a.name} làm đặc nền nên hạt dầu khó nổi lên, nhũ tương bền hơn khi trời nóng.`)
  }
  if (phAdj.length && acids.length) {
    const a = big([...phAdj]), b = big([...acids])
    add(a, b, 'support', `${a.name} kéo pH về khoảng mà ${b.name.toLowerCase()} vừa đủ hiệu quả vừa không rát.`)
  }

  // Cần điều kiện
  if (acids.length && water && !inp.ph) {
    const a = big([...acids])
    add(a, water, 'needs', `${a.name} trong nền nước cần một pH xác định: pH cao thì không còn tác dụng, pH thấp quá thì rát.`)
  }
  const vitc = items.find((i) => i.id === 'ing_ascorbic_acid')
  if (vitc && water) add(vitc, water, 'needs', 'Axit ascorbic trong nước oxy hoá dần, ngả vàng rồi mất tác dụng: cần pH dưới 3,5, chai tối kín và dùng trong vài tuần.')
  const organic = items.filter((i) => is(i, ORGANIC_PRES))
  if (organic.length && water && (phMax == null || phMax > 5.5)) {
    const a = big([...organic])
    add(a, water, 'needs', `${a.name} chỉ diệt khuẩn tốt ở pH ≤ 5,5 vì cần dạng axit tự do; pH cao hơn thì gần như không bảo quản.`)
  }
  const nia = items.find((i) => i.id === 'ing_niacinamide')
  const strongAcid = big(acids.filter((i) => i.id !== 'ing_ascorbic_acid'))
  if (nia && strongAcid && phMin != null && phMin < 4) {
    add(nia, strongAcid, 'needs', 'Niacinamide ở pH dưới 4 có thể chuyển một phần thành axit nicotinic gây đỏ bừng tạm thời: giữ pH từ 5 trở lên hoặc tách hai bước.')
  }
  const extract = big(items.filter((i) => hasFn(i, 'botanical_extract') && i.pct >= 5))
  if (extract && pres.length) {
    const a = big([...pres])
    add(a, extract, 'needs', `Dịch chiết thực vật như ${extract.name.toLowerCase()} là thức ăn cho vi sinh: ${a.name.toLowerCase()} cần ở liều đủ và nên kiểm tra lại bằng test vi sinh.`)
  }

  // Kìm nhau
  const benzoate = items.find((i) => i.id === 'ing_sodium_benzoate')
  if (benzoate && vitc) add(benzoate, vitc, 'clash', 'Natri benzoat đi cùng axit ascorbic trong nước có thể sinh benzen, nhất là khi nóng hoặc gặp ánh sáng: nên đổi hệ bảo quản.')
  const retinol = items.find((i) => i.id === 'ing_retinol')
  const exfo = big(items.filter((i) => is(i, ['ing_salicylic_acid', 'ing_lactic_acid', 'ing_glycolic_acid'])))
  if (retinol && exfo) add(retinol, exfo, 'clash', 'Retinol dùng chung buổi với axit tẩy da chết làm da dễ rát và bong: tách ra hai sản phẩm, dùng xen kẽ ngày.')
  const cation = big(items.filter((i) => /quaternium|trimonium|amodimethicone/i.test(i.name)))
  const anion = big(items.filter((i) => hasFn(i, 'surfactant') && /sulfate|sulfat|sulfosuccinate|isethionate|carboxylate/i.test(i.name)))
  if (cation && anion) add(cation, anion, 'clash', 'Chất hoạt động bề mặt cation gặp loại anion sẽ kết tủa, làm đục và giảm tạo bọt.')

  // Mỗi cặp chỉ giữ một dòng, lấy dòng nặng nhất; giữ tối đa 10 dòng cho dễ đọc
  const rank: Record<Kind, number> = { clash: 0, needs: 1, support: 2 }
  const seen = new Map<string, Pair>()
  for (const p of out) {
    const k = [p.a, p.b].sort().join('|')
    const old = seen.get(k)
    if (!old || rank[p.kind] < rank[old.kind]) seen.set(k, p)
  }
  return [...seen.values()].sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 10)
}

/** Lưới các chất có tham gia ít nhất một tương tác, để vẽ ma trận */
export function interactionGrid(inp: OptInput, pairs: Pair[]) {
  const used = new Set(pairs.flatMap((p) => [p.a, p.b]))
  const items = inp.items.filter((i) => used.has(i.id)).sort((a, b) => b.pct - a.pct).slice(0, 12)
  const at = new Map(pairs.map((p) => [[p.a, p.b].sort().join('|'), p]))
  return {
    items: items.map((i) => ({ id: i.id, name: i.name, pct: i.pct })),
    cell: (a: string, b: string) => at.get([a, b].sort().join('|')) ?? null,
  }
}

/** Một câu tóm tắt cho phần tương tác */
export function interactionSummary(pairs: Pair[]) {
  const n = (k: Kind) => pairs.filter((p) => p.kind === k).length
  if (!pairs.length) return 'Chưa thấy cặp nào đáng lưu ý giữa các chất nhận diện được.'
  const parts = (['clash', 'needs', 'support'] as Kind[]).filter((k) => n(k) > 0).map((k) => `${n(k)} cặp ${KIND[k].label.toLowerCase()}`)
  return `Tìm thấy ${parts.join(', ')}.`
}

export const pairPct = (inp: OptInput, id: string) => fmt(inp.items.find((i) => i.id === id)?.pct ?? 0)
