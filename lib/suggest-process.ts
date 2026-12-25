/**
 * Cách làm gợi ý: từ danh sách thành phần (tên, %, chức năng, pha gợi ý) suy ra cách chia pha và các bước làm.
 *
 * Thuật toán:
 *  1. Xếp từng chất vào một vai trò: nước, dầu, chất rắn (sáp, bơ), nhũ hoá, tạo đặc, hoạt động bề mặt, pha nguội
 *     (bảo quản, hương, hoạt chất, chiết xuất, chống oxy hoá) hoặc chỉnh pH. Ưu tiên pha gợi ý của thư viện,
 *     sau đó chức năng (thư viện hoặc danh mục INCI), cuối cùng đoán theo tên (cho nguyên liệu tự nhập).
 *  2. Nhận dạng kiểu sản phẩm: nhũ tương (có nước + dầu + chất nhũ hoá), khan có nấu chảy (sáp, bơ), khan trộn nguội
 *     (chỉ dầu), gốc nước (toner, gel, serum), sữa rửa / dầu gội (chất hoạt động bề mặt), hai lớp (nước + dầu, không nhũ hoá).
 *  3. Chia pha theo kiểu sản phẩm và viết bước: sát khuẩn, cân, phân tán chất tạo đặc, đun (nhũ tương 70–75 °C giữ 20 phút,
 *     nấu chảy sáp), nhũ hoá, làm nguội, thêm pha nguội dưới 40 °C, chỉnh pH (sản phẩm có nước), đóng chai, thử trên da.
 *  4. Chỉnh pH: mục tiêu lấy từ công thức nếu có; nếu không thì theo thành phần (hệ bảo quản axit hữu cơ cần pH ≤ 5,5,
 *     AHA 3,5–4, vitamin C dạng axit ≤ 3,5, niacinamide 5–7, còn lại 5,0–5,5 cho da).
 * Kết quả chỉ là khung khởi đầu: người làm vẫn phải đọc lại, chỉnh nhiệt độ, thời gian theo nguyên liệu thật.
 *
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-process-suggest.mts).
 */

export type SuggestItem = {
  /** tên dùng để nhận vai trò (nên là INCI nếu biết) */
  name: string
  /** tên hiển thị trong các bước (mặc định là name) */
  label?: string
  /** % trong công thức (null nếu chưa biết) */
  pct: number | null
  /** pha gợi ý của thư viện: water | oil | cool_down | solid */
  phase?: string | null
  /** chức năng (thư viện hoặc danh mục INCI) */
  functions?: string[]
  /** nước “vừa đủ” */
  qs?: boolean
}
export type SuggestInput = {
  items: SuggestItem[]
  productType?: 'leave_on' | 'rinse_off'
  phMin?: number | null
  phMax?: number | null
}

export type Role = 'water' | 'oil' | 'solid' | 'powder' | 'emulsifier' | 'thickener' | 'surfactant' | 'cool' | 'ph'
export type ProductKind = 'emulsion' | 'anhydrous_melt' | 'anhydrous_cold' | 'aqueous' | 'cleanser' | 'two_phase'

export const KIND_VI: Record<ProductKind, string> = {
  emulsion: 'Nhũ tương (kem, lotion)',
  anhydrous_melt: 'Sản phẩm khan có nấu chảy (son, sáp, bơ dưỡng)',
  anhydrous_cold: 'Sản phẩm khan trộn nguội (dầu dưỡng, bột, muối)',
  aqueous: 'Sản phẩm gốc nước (toner, gel, serum)',
  cleanser: 'Sản phẩm làm sạch (sữa rửa, dầu gội)',
  two_phase: 'Hai lớp nước và dầu (lắc trước khi dùng)',
}

export type SuggestPhase = { code: string; name_vi: string; temp_min: number | null; temp_max: number | null; items: number[] }
export type SuggestResult = {
  kind: ProductKind
  roles: Role[]
  phases: SuggestPhase[]
  steps: string[]
  notes: string[]
  /** khoảng pH mục tiêu (sản phẩm có nước) */
  ph: [number, number] | null
}

// ---------------------------------------------------------------------------
// 1. Vai trò của từng chất
// ---------------------------------------------------------------------------
const FN_ALIAS: Record<string, string> = {
  emulsifying: 'emulsifier', 'emulsion-stabilising': 'co_emulsifier', buffering: 'ph_adjuster', perfuming: 'fragrance',
  masking: 'fragrance', 'viscosity-controlling': 'thickener', 'gel-forming': 'thickener', cleansing: 'surfactant',
  foaming: 'surfactant', 'foam-boosting': 'surfactant', abrasive: 'exfoliant', keratolytic: 'exfoliant',
  moisturising: 'humectant', refatting: 'emollient', 'hair-conditioning': 'conditioning', 'skin-conditioning': 'active',
  soothing: 'active', antimicrobial: 'preservative', chelating: 'chelating',
}
const fnSet = (fns: string[] = []) => new Set(fns.map((f) => FN_ALIAS[f] ?? f))

const RX = {
  water: /^(aqua|water|eau)$|nước cất|nước khử ion|hydrosol|nước hoa hồng|floral water|\bjuice\b|nước ép|distillate/i,
  ph: /citric acid|axit citric|acid citric|sodium hydroxide|natri hydroxit|\bnaoh\b|potassium hydroxide|\bkoh\b|sodium bicarbonate|baking soda|triethanolamine|arginine|lactic acid|axit lactic|sodium citrate|natri citrat|tromethamine/i,
  thickener: /xanthan|gôm|guar|carbomer|hydroxyethylcellulose|\bhec\b|cellulose gum|sclerotium|sepimax|agar|carrageenan|tara gum|gellan|aristoflex|sodium polyacrylate/i,
  surfactant: /glucoside|betaine|sulfate|sulfosuccinate|isethionate|sarcosinate|glutamate|cocamid|lauroyl|cocoyl|xà phòng|soap/i,
  emulsifier: /olivate|glyceryl stearate|cetearyl glucoside|polysorbate|lecithin|emulsifying wax|olivem|montanov|polyglyceryl|ceteareth|steareth|nhũ hoá|nhũ hóa|btms|behentrimonium/i,
  solid: /\bwax\b|cera |cera$|sáp|butter|\bbơ\b|cetyl alcohol|cetearyl alcohol|stearyl alcohol|stearic acid|cồn béo|cocoa|shea/i,
  preservative: /phenoxyethanol|benzoate|sorbate|benzyl alcohol|dehydroacetic|euxyl|geogard|leucidal|cosgard|optiphen|sharomix|bảo quản|preserv|ethylhexylglycerin|caprylyl glycol|1,2-hexanediol/i,
  cool: /tinh dầu|essential oil|\bparfum\b|fragrance|hương|vitamin|tocopherol|niacinamide|panthenol|extract|chiết xuất|ascorbi|retin|peptide|hyaluron|allantoin|ceramide|probiotic|ferment|bakuchiol|tranexamic|arbutin|centella|aloe/i,
  oil: /\boil\b|dầu|squalane|squalan|caprylic\/capric|triglyceride|ester|isopropyl|dimethicone|jojoba/i,
  // Muối sulfat vô cơ (muối Epsom…) không phải chất hoạt động bề mặt dù tên có “sulfate”
  mineralSalt: /^(magnesium|zinc|copper|calcium|aluminium|aluminum|iron|ferrous|sodium|potassium|ammonium) sulfate$/i,
  humectant: /glycerin|propanediol|butylene glycol|propylene glycol|sorbitol|\burea\b|\bure\b|betaine$|sodium pca|honey|mật ong/i,
}

export function roleOf(it: SuggestItem): Role {
  const f = fnSet(it.functions)
  const n = it.name
  // Chất chỉnh pH hay được ghi “vừa đủ” (q.s.) nên xét trước nước
  if (f.has('ph_adjuster') || RX.ph.test(n)) return 'ph'
  // Dòng “vừa đủ” thường là nước, trừ khi là dầu nền của công thức khan
  if (RX.water.test(n) || (it.qs && it.phase !== 'oil' && it.phase !== 'solid')) return 'water'
  // Vitamin E bảo vệ dầu khỏi ôi nhưng kém bền nhiệt: thêm lúc nguội
  if (/tocopherol|vitamin e\b/i.test(n) && !/acetate/i.test(n)) return 'cool'
  if (f.has('preservative') || f.has('fragrance') || RX.preservative.test(n)) return 'cool'
  if (it.phase === 'cool_down') return 'cool'
  if (f.has('emulsifier') || f.has('co_emulsifier') || RX.emulsifier.test(n)) return 'emulsifier'
  if (f.has('surfactant') || (RX.surfactant.test(n) && !RX.mineralSalt.test(n.trim()))) return 'surfactant'
  // Bột khô (đất sét, tinh bột, muối, đường…): không nấu chảy, trộn vào sau
  if ((it.phase === 'solid' || RX.mineralSalt.test(n.trim())) && !f.has('wax') && !f.has('butter') && !RX.solid.test(n)) return 'powder'
  if (f.has('thickener') && it.phase !== 'oil' && it.phase !== 'solid' && !f.has('wax')) {
    if (RX.solid.test(n)) return 'solid'
    return 'thickener'
  }
  if (it.phase === 'solid' || f.has('wax') || f.has('butter')) return 'solid'
  if (it.phase === 'oil') return 'oil'
  if (it.phase === 'water') return 'water'
  // Không có pha gợi ý: đoán theo chức năng rồi theo tên
  if (RX.thickener.test(n)) return 'thickener'
  if (RX.solid.test(n)) return 'solid'
  if (RX.cool.test(n) || f.has('active') || f.has('botanical_extract') || f.has('antioxidant')) {
    // Tinh dầu thêm nguội; dầu nền (jojoba, dừa…) vào pha dầu
    if (RX.oil.test(n) && !/tinh dầu|essential|tocopherol|vitamin e/i.test(n)) return 'oil'
    return 'cool'
  }
  if (f.has('emollient') || RX.oil.test(n)) return 'oil'
  if (f.has('humectant') || f.has('solvent') || RX.humectant.test(n)) return 'water'
  // Không đoán được: coi như hoạt chất thêm lúc nguội (an toàn nhất với chất chưa rõ)
  return 'cool'
}

// ---------------------------------------------------------------------------
// 2. pH mục tiêu
// ---------------------------------------------------------------------------
export function targetPh(items: SuggestItem[], phMin?: number | null, phMax?: number | null): { range: [number, number]; why: string } {
  if (phMin != null || phMax != null) {
    const lo = Number(phMin ?? phMax), hi = Number(phMax ?? phMin)
    return { range: [Math.min(lo, hi), Math.max(lo, hi)], why: 'theo công thức' }
  }
  const names = items.map((i) => i.name).join(' | ')
  if (/ascorbic acid|axit ascorbic|l-ascorbic/i.test(names)) return { range: [3.0, 3.5], why: 'vitamin C dạng axit chỉ bền và thấm tốt ở pH thấp' }
  if (/glycolic|lactic acid|axit lactic|mandelic|\baha\b/i.test(names) && !/sodium lactate/i.test(names))
    return { range: [3.5, 4.0], why: 'AHA cần pH khoảng 3,5–4 để có tác dụng mà ít kích ứng' }
  if (/benzoate|sorbate|dehydroacetic|benzoic|sorbic|levulin|anisic/i.test(names))
    return { range: [4.5, 5.5], why: 'hệ bảo quản axit hữu cơ (benzoat, sorbat) chỉ hiệu quả khi pH ≤ 5,5' }
  if (/niacinamide/i.test(names)) return { range: [5.0, 6.5], why: 'niacinamide ổn định ở pH 5–7' }
  return { range: [5.0, 5.5], why: 'gần pH tự nhiên của da' }
}

const vn = (x: number) => x.toFixed(1).replace('.', ',')
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`)

// ---------------------------------------------------------------------------
// 3. Chia pha và viết bước
// ---------------------------------------------------------------------------
export function suggestProcess(input: SuggestInput): SuggestResult {
  const items = input.items.filter((i) => i.name.trim())
  const roles = items.map(roleOf)
  const idx = (pred: (r: Role) => boolean) => roles.map((r, i) => (pred(r) ? i : -1)).filter((i) => i >= 0)
  const nameOf = (is: number[]) => is.map((i) => (items[i].label ?? items[i].name).trim())

  const water = idx((r) => r === 'water')
  const oil = idx((r) => r === 'oil')
  const solid = idx((r) => r === 'solid')
  const emul = idx((r) => r === 'emulsifier')
  const thick = idx((r) => r === 'thickener')
  const surf = idx((r) => r === 'surfactant')
  const cool = idx((r) => r === 'cool')
  const ph = idx((r) => r === 'ph')
  const powder = idx((r) => r === 'powder')

  const hasWater = water.length > 0 || surf.length > 0
  // Sản phẩm khan: chất tạo đặc (muối…) và chất chỉnh pH dạng bột (axit citric, baking soda) chỉ là bột trộn vào
  if (!hasWater) {
    powder.push(...thick.splice(0), ...ph.splice(0))
    powder.sort((a, b) => a - b)
  }
  const hasOil = oil.length + solid.length > 0
  const kind: ProductKind =
    surf.length > 0 && hasWater ? 'cleanser'
    : hasWater && (hasOil || emul.length > 0) && emul.length > 0 ? 'emulsion'
    : hasWater && hasOil ? 'two_phase'
    : hasWater ? 'aqueous'
    : solid.length > 0 || emul.length > 0 ? 'anhydrous_melt'
    : 'anhydrous_cold'

  const phases: SuggestPhase[] = []
  const add = (name_vi: string, members: number[], t: [number, number] | null) => {
    if (!members.length) return null
    const code = String.fromCharCode(65 + phases.length)
    phases.push({ code, name_vi, temp_min: t ? t[0] : null, temp_max: t ? t[1] : null, items: members })
    return code
  }
  const steps: string[] = []
  const notes: string[] = []
  const humectants = water.filter((i) => /glycerin|propanediol|butylene glycol|glycol/i.test(items[i].name))

  steps.push('Sát khuẩn dụng cụ, cốc và bao bì bằng cồn 70 %, để khô tự nhiên. Đeo găng tay.')
  steps.push('Cân riêng từng nguyên liệu theo tỷ lệ, xếp theo pha.')

  let A: string | null = null, B: string | null = null, C: string | null = null
  const thickStep = (into: string) => {
    if (!thick.length) return
    const t = list(nameOf(thick))
    steps.push(humectants.length
      ? `Trộn ${t} với ${nameOf([humectants[0]])[0]} thành hỗn hợp sệt, rồi đổ từ từ vào ${into} vừa đổ vừa khuấy đều cho tới khi tan hết, không còn vón cục.`
      : `Rắc thật chậm ${t} lên bề mặt ${into}, vừa rắc vừa khuấy (hoặc xay) cho tới khi tan hết, không còn vón cục.`)
  }

  if (kind === 'emulsion') {
    A = add('Pha nước', [...water, ...thick, ...powder], [70, 75])
    B = add('Pha dầu', [...oil, ...solid, ...emul], [70, 75])
    C = add('Pha nguội (dưới 40 °C)', cool, null)
    if (A) thickStep(`pha ${A}`)
    steps.push(`Đun cách thuỷ riêng pha ${A ?? 'nước'} và pha ${B} tới 70–75 °C. Giữ pha nước ở nhiệt độ này khoảng 20 phút để hạn chế vi sinh; pha dầu đun tới khi chất nhũ hoá và sáp chảy hết.`)
    steps.push(`Khi hai pha cùng khoảng 70–75 °C, đổ pha ${B} vào pha ${A ?? 'nước'}, xay bằng máy xay cầm tay 1–2 phút (xay từng đợt 15–20 giây, xen kẽ khuấy tay) tới khi hỗn hợp trắng đều.`)
    steps.push('Đặt cốc vào chậu nước mát, khuấy nhẹ liên tục để nguội đều tới dưới 40 °C. Kem sẽ đặc dần khi nguội.')
  } else if (kind === 'anhydrous_melt') {
    A = add('Pha nấu chảy', [...solid, ...emul, ...oil], [70, 75])
    B = add('Pha bột (thêm khi đã nguội bớt)', powder, null)
    C = add('Pha nguội (dưới 40 °C)', cool, null)
    const hasButter = solid.some((i) => /butter|\bbơ\b|shea|cocoa/i.test(items[i].name))
    steps.push(`Đun cách thuỷ pha ${A} ở khoảng 70 °C tới khi sáp và bơ chảy hoàn toàn, khuấy đều.`)
    if (hasButter) notes.push('Bơ thực vật (shea, cacao) nấu chảy rồi để nguội chậm dễ bị lợn cợn: sau khi thêm pha nguội nên làm lạnh nhanh (tủ lạnh 15–20 phút).')
    steps.push(C || B ? 'Nhấc khỏi bếp, khuấy nhẹ cho nguội bớt tới khoảng 40 °C (hỗn hợp vẫn lỏng).' : 'Nhấc khỏi bếp, khuấy đều.')
    if (B) steps.push(`Rây pha ${B} vào từng ít một, khuấy đều cho tới khi không còn vón cục.`)
  } else if (kind === 'anhydrous_cold') {
    A = add('Pha dầu', oil, null)
    B = add('Pha bột', powder, null)
    C = add('Pha thêm sau', cool, null)
    if (A) steps.push(`Trộn đều các nguyên liệu pha ${A} ở nhiệt độ phòng.`)
    if (B) steps.push(A
      ? `Trộn đều pha ${B} trong một cốc khô, rồi đổ từ từ pha ${A} vào, trộn tới khi đều (đeo khẩu trang khi rây bột mịn).`
      : `Rây và trộn thật đều các chất của pha ${B} trong cốc khô (đeo khẩu trang khi rây bột mịn).`)
  } else if (kind === 'cleanser') {
    A = add('Pha nước và chất làm sạch', [...water, ...thick, ...powder, ...surf], null)
    B = add('Pha dầu', [...oil, ...solid, ...emul], solid.length ? [60, 70] : null)
    C = add('Pha nguội (dưới 40 °C)', cool, null)
    if (A) thickStep(`phần nước của pha ${A}`)
    steps.push(`Cho chất hoạt động bề mặt vào phần nước của pha ${A}, khuấy chậm bằng thìa (không xay, không đánh mạnh) để tránh tạo bọt.`)
    if (B) steps.push(solid.length
      ? `Đun cách thuỷ pha ${B} tới khi chảy, đun ấm pha ${A} tới cùng nhiệt độ rồi đổ pha ${B} vào pha ${A}, khuấy chậm.`
      : `Thêm pha ${B} vào pha ${A}, khuấy chậm tới khi đồng nhất.`)
  } else if (kind === 'two_phase') {
    A = add('Pha nước', [...water, ...thick, ...powder], null)
    B = add('Pha dầu', [...oil, ...solid], solid.length ? [60, 70] : null)
    C = add('Pha nguội (dưới 40 °C)', cool, null)
    notes.push('Có cả nước và dầu nhưng chưa có chất nhũ hoá: sản phẩm sẽ tách hai lớp. Thêm chất nhũ hoá nếu muốn làm kem/lotion, hoặc giữ dạng hai lớp và ghi “lắc đều trước khi dùng”.')
    if (A) thickStep(`pha ${A}`)
    steps.push(`Trộn đều pha ${A ?? 'nước'} và pha ${B} riêng từng pha${solid.length ? ` (đun cách thuỷ pha ${B} tới khi chảy)` : ''}.`)
  } else {
    // gốc nước
    A = add('Pha nước', [...water, ...thick, ...powder], null)
    C = add('Pha nguội (hoạt chất, bảo quản)', cool, null)
    if (A) thickStep(`pha ${A}`)
    steps.push(`Khuấy đều pha ${A ?? 'nước'} tới khi các chất tan hết, dung dịch trong (hoặc gel mịn).`)
  }

  if (C) {
    const names = nameOf(phases.find((p) => p.code === C)!.items)
    const warm = kind === 'anhydrous_cold' || kind === 'aqueous' ? '' : 'Khi hỗn hợp dưới 40 °C, '
    steps.push(`${warm}${warm ? 'thêm' : 'Thêm'} lần lượt từng chất của pha ${C}: ${list(names)}. Khuấy đều sau mỗi lần thêm.`)
  }

  // Chỉnh pH: chỉ với sản phẩm có nước
  let phRange: [number, number] | null = null
  if (hasWater) {
    const t = targetPh(items, input.phMin, input.phMax)
    phRange = t.range
    const adj = nameOf(ph)
    const a = adj.find((n) => /acid|axit/i.test(n))
    const b = adj.find((n) => /hydroxide|hydroxit|naoh|koh|bicarbonate|arginine|triethanolamine|tromethamine|citrate/i.test(n))
    const acid = a ? `dung dịch ${a} pha loãng 10–20 %` : 'dung dịch axit citric 10–20 %'
    const base = b ? `dung dịch ${b} pha loãng 10 %` : 'dung dịch natri hydroxit (NaOH) 10 % hoặc natri bicarbonat'
    steps.push(
      `Đo pH (máy đo pH hoặc giấy quỳ; sản phẩm đặc thì pha 1 phần với 9 phần nước cất rồi đo). Mục tiêu pH ${t.range[0] === t.range[1] ? vn(t.range[0]) : `${vn(t.range[0])}–${vn(t.range[1])}`} (${t.why}). ` +
      `Nếu pH cao hơn, nhỏ từng giọt ${acid}; nếu thấp hơn, nhỏ từng giọt ${base}. Khuấy kỹ và đo lại sau mỗi lần nhỏ, ghi lại lượng đã dùng.`,
    )
    if (!cool.some((i) => RX.preservative.test(items[i].name) || fnSet(items[i].functions).has('preservative')))
      notes.push('Sản phẩm có nước nhưng chưa thấy chất bảo quản phổ rộng: chỉ làm lượng nhỏ, giữ trong tủ lạnh và dùng hết trong 3–5 ngày, hoặc thêm chất bảo quản.')
  }

  steps.push(kind === 'anhydrous_melt'
    ? 'Rót ngay vào hũ, thỏi son hoặc khuôn đã sát khuẩn khi còn lỏng, để đông ở nhiệt độ phòng (hoặc tủ lạnh nếu có bơ). Đậy nắp, dán nhãn tên, ngày làm, hạn dùng.'
    : 'Rót vào chai, hũ đã sát khuẩn, đậy kín, dán nhãn tên, ngày làm, hạn dùng.')
  if (hasWater) steps.push('Để ổn định 24 giờ rồi kiểm tra lại pH, màu, mùi, độ đặc. Bỏ đi nếu tách lớp, đổi màu, đổi mùi hoặc có đốm mốc.')
  steps.push('Thử trên một vùng da nhỏ ở mặt trong cánh tay 24–48 giờ trước khi dùng.')

  // Chất chỉnh pH dùng “đủ lượng”: để ở pha nguội cùng bước chỉnh pH
  if (ph.length) {
    const last = phases[phases.length - 1]
    if (last && /nguội|thêm sau/i.test(last.name_vi)) last.items.push(...ph)
    else add('Chỉnh pH (đủ lượng)', ph, null)
  }
  return { kind, roles, phases, steps, notes, ph: phRange }
}
