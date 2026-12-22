/**
 * Tối ưu công thức: độ phủ chức năng, cảm giác trên da ước lượng, khả năng thấm của hoạt chất
 * và gợi ý cải tiến có công thức sửa sẵn để thử trong phòng pha chế.
 *
 * Số liệu cảm quan là ước lượng biên tập theo thực hành pha chế phổ biến (tốc độ dàn trải của este nhẹ,
 * độ nhờn của dầu thực vật và bơ, độ dính của chất giữ ẩm theo nồng độ); không thay cho thử mẫu thật.
 * Khả năng thấm dùng phương trình Potts–Guy (1992): log kp (cm/giờ) = −2,7 + 0,71·logP − 0,0061·MW,
 * và quy tắc 500 Da (Bos & Meinardi, 2000). Khối lượng phân tử và logP lấy theo PubChem.
 */

export type OptItem = {
  id: string
  name: string
  pct: number
  functions: string[]
  phase_hint: string | null
  typical_min: number | null
  typical_max: number | null
  is_qs?: boolean
}
export type OptInput = {
  items: OptItem[]
  product_type: string
  contains_water: boolean
  ph: [number, number] | null
}
export type Goal = 'light' | 'balanced' | 'rich'
export const GOALS: { id: Goal; label: string; hint: string }[] = [
  { id: 'light', label: 'Nhẹ, thấm nhanh', hint: 'Da dầu, khí hậu nóng ẩm, dùng ban ngày' },
  { id: 'balanced', label: 'Cân bằng', hint: 'Đa số loại da' },
  { id: 'rich', label: 'Giàu dưỡng, khoá ẩm', hint: 'Da khô, mùa hanh, dùng ban đêm' },
]

// ---------------------------------------------------------------------------
// Bảng cảm quan (1–5): dàn trải, nhờn, khoá ẩm. Chất béo rắn / sáp có thêm "đặc".
// ---------------------------------------------------------------------------
type Emollient = { spread: number; greasy: number; occl: number; body?: number; unsat?: boolean; note: string }
export const EMOLLIENTS: Record<string, Emollient> = {
  ing_coco_caprylate: { spread: 5, greasy: 1, occl: 1, note: 'este rất nhẹ, khô ráo nhanh' },
  ing_ipm: { spread: 5, greasy: 1, occl: 1, note: 'este nhẹ, tăng thấm; dễ gây mụn ở da dầu' },
  ing_dimethicone: { spread: 5, greasy: 1, occl: 3, note: 'màng mượt, giảm dính và giảm vệt trắng' },
  ing_cct: { spread: 4, greasy: 2, occl: 2, note: 'dầu trung tính, ổn định' },
  ing_squalane: { spread: 4, greasy: 1, occl: 2, note: 'mượt, gần với bã nhờn' },
  ing_jojoba: { spread: 3, greasy: 2, occl: 2, note: 'sáp lỏng, cân bằng' },
  ing_argan: { spread: 3, greasy: 2, occl: 2, unsat: true, note: 'thấm vừa' },
  ing_rosehip: { spread: 3, greasy: 2, occl: 2, unsat: true, note: 'giàu axit béo không no, dễ ôi' },
  ing_almond: { spread: 2, greasy: 3, occl: 3, unsat: true, note: 'dầu dày vừa' },
  ing_sunflower: { spread: 2, greasy: 3, occl: 3, unsat: true, note: 'giàu linoleic, dễ ôi' },
  ing_coconut: { spread: 2, greasy: 4, occl: 4, note: 'nhờn, dễ bít tắc ở da mặt' },
  ing_shea: { spread: 1, greasy: 4, occl: 5, body: 3, note: 'bơ đặc, khoá ẩm mạnh' },
  ing_beeswax: { spread: 1, greasy: 3, occl: 5, body: 5, note: 'sáp, tạo màng và độ cứng' },
  ing_tocopherol: { spread: 2, greasy: 4, occl: 2, note: 'chống oxy hoá, dùng ít' },
  ing_cetyl_alcohol: { spread: 2, greasy: 1, occl: 2, body: 4, note: 'rượu béo, kem mịn, khô mặt' },
  ing_cetearyl_alcohol: { spread: 2, greasy: 1, occl: 2, body: 4, note: 'rượu béo, kem dày' },
  ing_stearic_acid: { spread: 1, greasy: 1, occl: 2, body: 4, note: 'axit béo, kem lì' },
  ing_glyceryl_stearate: { spread: 2, greasy: 1, occl: 2, body: 3, note: 'đồng nhũ hoá, mịn' },
}
/** Hệ số dính trên mỗi 1% (glycerin = 1) */
const TACK: Record<string, number> = {
  ing_glycerin: 1, ing_sodium_hyaluronate: 3, ing_sodium_pca: 0.6, ing_panthenol: 0.5, ing_propanediol: 0.35,
  ing_butylene_glycol: 0.35, ing_urea: 0.3, ing_aloe: 0.03, ing_sucrose: 0.4, ing_hexanediol: 0.2, ing_caprylyl_glycol: 0.2,
}
/** Giảm dính: betaine, dimethicone (trên mỗi 1%) */
const ANTI_TACK: Record<string, number> = { ing_betaine: 0.8, ing_dimethicone: 1.5 }
/** Chất làm đặc pha nước: độ đặc trên mỗi 1% và cảm giác riêng */
const GUMS: Record<string, { body: number; feel: string; slimyAbove?: number }> = {
  ing_xanthan: { body: 9, feel: 'hơi nhớt, kéo sợi khi > 0,5%', slimyAbove: 0.5 },
  ing_carbomer: { body: 14, feel: 'gel trong, sạch' },
  ing_hec: { body: 5, feel: 'gel mềm' },
  ing_sclerotium: { body: 6, feel: 'gel mượt, ít nhớt' },
  ing_kaolin: { body: 0.4, feel: 'khô, hút dầu' },
}

// ---------------------------------------------------------------------------
// Khả năng thấm của hoạt chất
// ---------------------------------------------------------------------------
type Perm = { mw: number; logp: number; pka?: number; polymer?: boolean; label?: string }
export const PERMEATION: Record<string, Perm> = {
  ing_urea: { mw: 60, logp: -2.11 },
  ing_lactic_acid: { mw: 90, logp: -0.72, pka: 3.86 },
  ing_niacinamide: { mw: 122, logp: -0.37 },
  ing_salicylic_acid: { mw: 138, logp: 2.26, pka: 2.97 },
  ing_allantoin: { mw: 158, logp: -2.2 },
  ing_ascorbic_acid: { mw: 176, logp: -1.85, pka: 4.1 },
  ing_gluconolactone: { mw: 178, logp: -2.0 },
  ing_panthenol: { mw: 205, logp: -0.99 },
  ing_adenosine: { mw: 267, logp: -1.05 },
  ing_alpha_arbutin: { mw: 272, logp: -1.35 },
  ing_arbutin: { mw: 272, logp: -1.35 },
  ing_retinol: { mw: 286, logp: 5.68 },
  ing_tocopherol: { mw: 431, logp: 10.7 },
  ing_centella: { mw: 959, logp: -0.3, label: 'asiaticoside' },
  ing_sodium_hyaluronate: { mw: 500000, logp: -4, polymer: true },
}
/** Chất tăng thấm trong nền */
const ENHANCERS: Record<string, string> = {
  ing_propanediol: 'propanediol', ing_butylene_glycol: 'butylene glycol', ing_ipm: 'isopropyl myristate', ing_urea: 'urea', ing_lecithin: 'lecithin',
}

export type Absorption = {
  id: string; name: string; pct: number; mw: number; logp: number; logKp: number | null
  zone: 'window' | 'hydrophilic' | 'lipophilic' | 'large'
  verdict: string; label?: string
  /** Tỷ lệ dạng axit tự do (không ion hoá) ở pH công thức, với axit có pKa */
  freeAcid: number | null
}

export function absorption(inp: OptInput): { actives: Absorption[]; enhancers: string[]; occlusive: boolean } {
  const actives: Absorption[] = []
  const ph = inp.ph ? (inp.ph[0] + inp.ph[1]) / 2 : null
  for (const it of inp.items) {
    const p = PERMEATION[it.id]
    if (!p || it.pct <= 0) continue
    const big = p.polymer || p.mw > 500
    const zone: Absorption['zone'] = big ? 'large' : p.logp < 1 ? 'hydrophilic' : p.logp > 3 ? 'lipophilic' : 'window'
    const verdict = {
      large: p.polymer ? 'Phân tử rất lớn: tạo màng giữ nước trên bề mặt, không đi qua lớp sừng.' : 'Trên 500 Da: thấm rất ít, tác dụng chủ yếu ở bề mặt.',
      hydrophilic: 'Ưa nước: qua lớp sừng chậm, nhưng vẫn có tác dụng ở nồng độ thường dùng; nền có chất tăng thấm giúp thêm.',
      lipophilic: 'Rất ưa dầu: vào lớp sừng tốt nhưng dễ đọng lại đó; cần nền dầu hoặc nhũ tương.',
      window: 'Nằm trong khoảng thấm tốt (dưới 500 Da, logP 1–3): qua da tốt nhất.',
    }[zone]
    const freeAcid = p.pka != null && ph != null && inp.contains_water ? 1 / (1 + Math.pow(10, ph - p.pka)) : null
    actives.push({
      id: it.id, name: it.name, pct: it.pct, mw: p.mw, logp: p.logp, label: p.label,
      logKp: p.polymer ? null : Math.round((-2.7 + 0.71 * p.logp - 0.0061 * p.mw) * 100) / 100,
      zone, verdict, freeAcid,
    })
  }
  const enhancers = inp.items.filter((i) => ENHANCERS[i.id] && i.pct >= 1).map((i) => ENHANCERS[i.id])
  const occlusive = inp.items.some((i) => (EMOLLIENTS[i.id]?.occl ?? 0) >= 5 && i.pct >= 3)
  return { actives, enhancers, occlusive }
}

// ---------------------------------------------------------------------------
// Cảm giác trên da (thang 0–10)
// ---------------------------------------------------------------------------
export type SensoryKey = 'spread' | 'greasy' | 'tack' | 'occlusion' | 'body' | 'dryfast'
export const SENSORY: { key: SensoryKey; label: string; good: 'low' | 'high' | 'goal'; hint: string }[] = [
  { key: 'spread', label: 'Dễ tán', good: 'high', hint: 'Lướt trên da, không kéo' },
  { key: 'dryfast', label: 'Khô ráo nhanh', good: 'goal', hint: 'Bao lâu thì hết cảm giác ướt, bóng' },
  { key: 'greasy', label: 'Nhờn, bóng', good: 'goal', hint: 'Lớp dầu còn lại sau 5 phút' },
  { key: 'tack', label: 'Dính tay', good: 'low', hint: 'Chủ yếu do chất giữ ẩm nồng độ cao' },
  { key: 'occlusion', label: 'Khoá ẩm', good: 'goal', hint: 'Màng giảm mất nước qua da' },
  { key: 'body', label: 'Độ đặc', good: 'goal', hint: 'Từ rượu béo, sáp, bơ và chất làm đặc' },
]
/** Khoảng mong muốn theo mục tiêu (0–10) */
export const TARGET: Record<Goal, Partial<Record<SensoryKey, [number, number]>>> = {
  light: { spread: [6, 10], dryfast: [6, 10], greasy: [0, 3], tack: [0, 3.5], occlusion: [0, 4] },
  balanced: { spread: [5, 10], dryfast: [4, 8], greasy: [1, 5], tack: [0, 4], occlusion: [2, 6] },
  rich: { spread: [3, 8], dryfast: [2, 6], greasy: [3, 7], tack: [0, 5], occlusion: [5, 10] },
}

export type Sensory = Record<SensoryKey, number> & { drivers: Partial<Record<SensoryKey, string[]>>; form: string; oil: number; water: number }
const clamp = (x: number) => Math.max(0, Math.min(10, Math.round(x * 10) / 10))

export function formOf(inp: OptInput): string {
  const has = (f: string) => inp.items.some((i) => i.functions.includes(f) && i.pct > 0)
  const water = inp.items.filter((i) => i.phase_hint === 'water' || i.id === 'ing_aqua').reduce((s, i) => s + i.pct, 0)
  const oil = inp.items.filter((i) => EMOLLIENTS[i.id] || i.functions.includes('emollient') || i.functions.includes('butter') || i.functions.includes('wax')).reduce((s, i) => s + i.pct, 0)
  if (has('surfactant') || inp.product_type === 'rinse_off') return 'Sản phẩm rửa trôi'
  if (!inp.contains_water && (has('wax') || has('butter'))) return 'Sáp / bơ khan'
  if (!inp.contains_water) return 'Dầu khan'
  if (oil >= 15) return 'Kem'
  if (oil >= 3) return 'Lotion / sữa'
  if (water > 0 && inp.items.some((i) => GUMS[i.id])) return 'Gel / serum nước'
  return 'Nước / toner'
}

export function sensory(inp: OptInput): Sensory {
  const drivers: Sensory['drivers'] = {}
  const push = (k: SensoryKey, s: string) => (drivers[k] ??= []).push(s)
  let oil = 0, spreadW = 0, greasyS = 0, occlS = 0, bodyS = 0, tackS = 0, anti = 0
  const water = inp.items.filter((i) => i.id === 'ing_aqua' || i.id === 'ing_aloe' || i.id === 'ing_witch_hazel').reduce((s, i) => s + i.pct, 0)
  for (const it of inp.items) {
    const e = EMOLLIENTS[it.id]
    if (e) {
      oil += it.pct
      spreadW += e.spread * it.pct
      greasyS += e.greasy * it.pct
      occlS += e.occl * it.pct
      bodyS += (e.body ?? 0) * it.pct
      if (e.greasy >= 3 && it.pct >= 2) push('greasy', `${it.name} ${fmt(it.pct)}%`)
      if (e.occl >= 4 && it.pct >= 2) push('occlusion', `${it.name} ${fmt(it.pct)}%`)
      if ((e.body ?? 0) >= 3 && it.pct >= 1) push('body', `${it.name} ${fmt(it.pct)}%`)
      if (e.spread >= 4 && it.pct >= 2) push('spread', `${it.name} ${fmt(it.pct)}%`)
    } else if (it.functions.includes('emollient') || it.functions.includes('butter')) {
      oil += it.pct; spreadW += 3 * it.pct; greasyS += 2.5 * it.pct; occlS += 2.5 * it.pct
    }
    if (TACK[it.id]) {
      tackS += TACK[it.id] * it.pct
      if (TACK[it.id] * it.pct >= 1.5) push('tack', `${it.name} ${fmt(it.pct)}%`)
    }
    if (ANTI_TACK[it.id]) { anti += ANTI_TACK[it.id] * it.pct; push('tack', `giảm nhờ ${it.name}`) }
    const g = GUMS[it.id]
    if (g) {
      bodyS += g.body * it.pct * 4
      push('body', `${it.name} ${fmt(it.pct)}%`)
      if (g.slimyAbove && it.pct > g.slimyAbove) push('tack', `${it.name} ${fmt(it.pct)}% (nhớt)`)
      if (g.slimyAbove && it.pct > g.slimyAbove) tackS += (it.pct - g.slimyAbove) * 4
    }
    if (it.functions.includes('emulsifier') || it.functions.includes('co_emulsifier')) {
      if (!EMOLLIENTS[it.id]) { bodyS += 2.5 * it.pct; push('body', `${it.name} ${fmt(it.pct)}%`) }
    }
  }
  const avgSpread = oil > 0 ? spreadW / oil : 3
  // Nền nhiều nước dàn trải dễ; nền khan phụ thuộc hoàn toàn vào dầu
  const spread = inp.contains_water ? avgSpread * 1.2 + Math.min(4, water / 25) : avgSpread * 2
  // Nền khan: cảm giác do trung bình của pha dầu quyết định; nền nước: do lượng dầu tuyệt đối
  const anhydrous = !inp.contains_water && oil > 0
  const greasy = (anhydrous ? (greasyS / oil) * 2 : greasyS / 12) - Math.min(2, anti * 0.3)
  const occlusion = anhydrous ? (occlS / oil) * 2 : occlS / 12
  const body = anhydrous ? (bodyS / oil) * 2 + 2 : bodyS / 8
  const tack = (tackS - anti) * 0.9 * (inp.product_type === 'rinse_off' ? 0.3 : 1)
  const dryfast = 10 - greasy * 0.7 - occlusion * 0.25 - Math.max(0, tack - 3) * 0.3 + (avgSpread >= 4 && oil > 0 ? 1 : 0)
  if (water >= 50) push('dryfast', `nền nước ${fmt(water)}%`)
  return {
    spread: clamp(spread), greasy: clamp(greasy), tack: clamp(tack), occlusion: clamp(occlusion), body: clamp(body), dryfast: clamp(dryfast),
    drivers, form: formOf(inp), oil: Math.round(oil * 10) / 10, water: Math.round(water * 10) / 10,
  }
}

// ---------------------------------------------------------------------------
// Độ phủ chức năng
// ---------------------------------------------------------------------------
export type Level = 'good' | 'warning' | 'serious' | 'info'
export type Check = { id: string; role: string; level: Level; text: string; fix?: string }

const fmt = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
const sumBy = (inp: OptInput, f: (i: OptItem) => boolean) => inp.items.filter(f).reduce((s, i) => s + i.pct, 0)
const hasFn = (i: OptItem, ...fs: string[]) => fs.some((f) => i.functions.includes(f))

export const ROLE_ORDER = ['Bảo quản', 'pH', 'Nhũ hoá', 'Ổn định nhũ tương', 'Chống oxy hoá', 'Tạo phức kim loại', 'Giữ ẩm', 'Liều dùng']
const roleRank = (r: string) => (ROLE_ORDER.indexOf(r) + ROLE_ORDER.length + 1) % (ROLE_ORDER.length + 1)

export function checks(inp: OptInput): Check[] {
  const out: Check[] = []
  const oil = sumBy(inp, (i) => i.phase_hint === 'oil' && !hasFn(i, 'emulsifier', 'active'))
  const emul = sumBy(inp, (i) => hasFn(i, 'emulsifier'))
  const coEmul = sumBy(inp, (i) => hasFn(i, 'co_emulsifier') && !hasFn(i, 'emulsifier'))
  const surf = sumBy(inp, (i) => hasFn(i, 'surfactant'))
  const pres = inp.items.filter((i) => hasFn(i, 'preservative') && i.pct > 0)
  const thick = sumBy(inp, (i) => hasFn(i, 'thickener'))
  const hum = sumBy(inp, (i) => hasFn(i, 'humectant'))
  const water = inp.contains_water
  const phMax = inp.ph?.[1] ?? null

  // Nhũ hoá
  if (water && oil >= 1 && surf === 0) {
    const ratio = emul / oil
    const need = Math.max(2, Math.round(oil * 0.22 * 10) / 10)
    if (emul === 0) out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'serious', text: `Có ${fmt(oil)}% dầu trong nền nước nhưng không có chất nhũ hoá: sẽ tách lớp.`, fix: `Thêm chất nhũ hoá khoảng ${fmt(need)}% (ví dụ olivate hoặc Montanov 68), cộng 1–2% rượu béo.` })
    else if (ratio < 0.15) out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'warning', text: `Chất nhũ hoá ${fmt(emul)}% cho ${fmt(oil)}% dầu (tỷ lệ ${fmt(ratio * 100)}%, nên 20–25%): dễ tách sau vài tuần.`, fix: `Tăng chất nhũ hoá lên khoảng ${fmt(need)}%.` })
    else out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'good', text: `Chất nhũ hoá ${fmt(emul)}% cho ${fmt(oil)}% dầu (tỷ lệ ${fmt(ratio * 100)}%).` })
    if (oil >= 8 && coEmul === 0 && thick === 0) out.push({ id: 'coemulsifier', role: 'Ổn định nhũ tương', level: 'warning', text: 'Nhũ tương nhiều dầu nhưng không có rượu béo hay chất làm đặc pha nước: kem loãng, dễ tách khi nóng.', fix: 'Thêm 1–2% cetyl alcohol hoặc 0,2–0,3% xanthan.' })
  }
  // Bảo quản
  if (water) {
    if (pres.length === 0) out.push({ id: 'preservative', role: 'Bảo quản', level: 'serious', text: 'Có nước nhưng không có chất bảo quản: vi sinh phát triển trong vài ngày.', fix: 'Thêm phenoxyethanol 0,8–1% (+ ethylhexylglycerin 0,1–0,3%) ở pha nguội.' })
    else {
      const low = pres.filter((p) => p.typical_min != null && p.pct < p.typical_min)
      const acidOnly = pres.every((p) => ['ing_sodium_benzoate', 'ing_potassium_sorbate', 'ing_dehydroacetic_acid', 'ing_benzyl_alcohol'].includes(p.id))
      if (low.length) out.push({ id: 'preservative', role: 'Bảo quản', level: 'warning', text: `Dưới liều tối thiểu: ${low.map((p) => `${p.name} ${fmt(p.pct)}% (tối thiểu ${fmt(p.typical_min!)}%)`).join(', ')}.`, fix: 'Nâng lên ít nhất mức tối thiểu.' })
      else if (acidOnly && (phMax == null || phMax > 5.5)) out.push({ id: 'preservative', role: 'Bảo quản', level: 'warning', text: 'Hệ bảo quản gốc axit hữu cơ chỉ hiệu quả khi pH ≤ 5,5.', fix: 'Đặt pH mục tiêu 4,5–5,5 hoặc dùng phenoxyethanol.' })
      else out.push({ id: 'preservative', role: 'Bảo quản', level: 'good', text: `Có ${pres.map((p) => `${p.name} ${fmt(p.pct)}%`).join(', ')}.` })
    }
  }
  // Chống oxy hoá cho dầu dễ ôi
  const unsat = inp.items.filter((i) => EMOLLIENTS[i.id]?.unsat && i.pct > 0)
  const unsatPct = unsat.reduce((s, i) => s + i.pct, 0)
  if (unsatPct >= 5 && !inp.items.some((i) => i.id === 'ing_tocopherol')) out.push({ id: 'antioxidant', role: 'Chống oxy hoá', level: 'warning', text: `${fmt(unsatPct)}% dầu giàu axit béo không no (${unsat.map((i) => i.name).join(', ')}) dễ ôi, đổi mùi sau 1–2 tháng.`, fix: 'Thêm tocopherol 0,2–0,5% vào pha dầu.' })
  else if (unsatPct >= 5) out.push({ id: 'antioxidant', role: 'Chống oxy hoá', level: 'good', text: 'Có tocopherol bảo vệ dầu dễ ôi.' })
  // Giữ ẩm
  if (water && inp.product_type === 'leave_on' && hum === 0) out.push({ id: 'humectant', role: 'Giữ ẩm', level: 'info', text: 'Sản phẩm lưu trên da có nước nhưng không có chất giữ ẩm.', fix: 'Thêm glycerin 2–3% hoặc propanediol 3–5%.' })
  else if (hum > 0) out.push({ id: 'humectant', role: 'Giữ ẩm', level: 'good', text: `Chất giữ ẩm tổng ${fmt(hum)}%.` })
  // Tạo phức kim loại
  if (water && (surf > 0 || pres.some((p) => ['ing_sodium_benzoate', 'ing_potassium_sorbate'].includes(p.id))) && !inp.items.some((i) => ['ing_disodium_edta', 'ing_sodium_phytate'].includes(i.id)))
    out.push({ id: 'chelator', role: 'Tạo phức kim loại', level: 'info', text: 'Nước máy hoặc nước khoáng có ion kim loại làm giảm hiệu lực bảo quản và gây đổi màu.', fix: 'Thêm sodium phytate 0,1%.' })
  // Hoạt chất cần pH
  const acids = inp.items.filter((i) => ['ing_salicylic_acid', 'ing_lactic_acid', 'ing_ascorbic_acid'].includes(i.id))
  if (acids.length && water && !inp.ph) out.push({ id: 'ph', role: 'pH', level: 'serious', text: `${acids.map((a) => a.name).join(', ')} cần pH xác định để vừa hiệu quả vừa an toàn.`, fix: 'Đặt pH mục tiêu và đo pH sau khi làm.' })
  // Liều dùng
  for (const it of inp.items) {
    if (it.is_qs || it.pct <= 0) continue
    if (it.typical_max != null && it.pct > it.typical_max * 1.001) out.push({ id: `dose-${it.id}`, role: 'Liều dùng', level: 'warning', text: `${it.name} ${fmt(it.pct)}% vượt mức thường dùng ${fmt(it.typical_min ?? 0)}–${fmt(it.typical_max)}%.`, fix: `Giảm về tối đa ${fmt(it.typical_max)}%.` })
    else if (it.typical_min != null && it.pct < it.typical_min * 0.999 && !hasFn(it, 'preservative')) out.push({ id: `dose-${it.id}`, role: 'Liều dùng', level: 'info', text: `${it.name} ${fmt(it.pct)}% thấp hơn mức thường dùng ${fmt(it.typical_min)}–${fmt(it.typical_max ?? it.typical_min)}%: có thể chưa đủ tác dụng.` })
  }
  // An toàn trước (bảo quản, pH), rồi độ bền của hệ, sau cùng là tinh chỉnh
  return out.sort((a, b) => roleRank(a.role) - roleRank(b.role))
}

// ---------------------------------------------------------------------------
// Gợi ý cải tiến: mỗi gợi ý là một công thức sửa sẵn
// ---------------------------------------------------------------------------
export type Suggestion = { id: string; title: string; why: string; items: { id: string; pct: number }[]; changes: string[]; before: Sensory; after: Sensory }

type Catalog = Map<string, Omit<OptItem, 'pct'>>
const round2 = (x: number) => Math.round(x * 100) / 100

/** Áp thay đổi, bù phần chênh vào nước (vừa đủ) nếu có */
function apply(inp: OptInput, cat: Catalog, edits: Record<string, number>): OptInput {
  const m = new Map(inp.items.map((i) => [i.id, { ...i }]))
  let delta = 0
  for (const [id, pct] of Object.entries(edits)) {
    const cur = m.get(id)
    delta += pct - (cur?.pct ?? 0)
    if (pct <= 0) m.delete(id)
    else if (cur) cur.pct = round2(pct)
    else { const c = cat.get(id); if (c) m.set(id, { ...c, pct: round2(pct) }) }
  }
  const aqua = m.get('ing_aqua')
  if (aqua && delta !== 0) aqua.pct = round2(Math.max(0, aqua.pct - delta))
  return { ...inp, items: [...m.values()] }
}

export function suggestions(inp: OptInput, goal: Goal, cat: Catalog): Suggestion[] {
  const before = sensory(inp)
  const t = TARGET[goal]
  const out: Suggestion[] = []
  const pct = (id: string) => inp.items.find((i) => i.id === id)?.pct ?? 0
  const name = (id: string) => inp.items.find((i) => i.id === id)?.name ?? cat.get(id)?.name ?? id
  const add = (id: string, title: string, why: string, edits: Record<string, number>, changes: string[]) => {
    const next = apply(inp, cat, edits)
    out.push({ id, title, why, items: next.items.map((i) => ({ id: i.id, pct: i.pct })), changes, before, after: sensory(next) })
  }

  // Quá nhờn so với mục tiêu: thay một nửa dầu nặng nhất bằng este nhẹ
  const heavy = inp.items.filter((i) => (EMOLLIENTS[i.id]?.greasy ?? 0) >= 3 && i.id !== 'ing_tocopherol' && !(EMOLLIENTS[i.id]?.body ?? 0)).sort((a, b) => b.pct - a.pct)[0]
  if (t.greasy && before.greasy > t.greasy[1] && heavy) {
    const light = inp.contains_water ? 'ing_coco_caprylate' : 'ing_squalane'
    const move = round2(heavy.pct / 2)
    add('less-greasy', 'Giảm nhờn', `Độ nhờn ${fmt(before.greasy)}/10, cao hơn mục tiêu (tối đa ${t.greasy[1]}).`,
      { [heavy.id]: heavy.pct - move, [light]: pct(light) + move },
      [`${heavy.name} ${fmt(heavy.pct)}% → ${fmt(heavy.pct - move)}%`, `${name(light)} +${fmt(move)}%`])
  }
  // Dính: giảm glycerin và thêm betaine
  if (t.tack && before.tack > t.tack[1] && pct('ing_glycerin') > 3) {
    const g = pct('ing_glycerin')
    add('less-tacky', 'Giảm dính', `Độ dính ${fmt(before.tack)}/10, chủ yếu do glycerin ${fmt(g)}%.`,
      { ing_glycerin: 3, ing_betaine: pct('ing_betaine') + 2 },
      [`Glycerin ${fmt(g)}% → 3%`, `${name('ing_betaine')} +2% (giữ ẩm, không dính)`])
  } else if (t.tack && before.tack > t.tack[1] && inp.items.some((i) => GUMS[i.id]?.slimyAbove && i.pct > GUMS[i.id].slimyAbove!)) {
    const x = inp.items.find((i) => GUMS[i.id]?.slimyAbove && i.pct > GUMS[i.id].slimyAbove!)!
    add('less-slimy', 'Bớt nhớt', `${x.name} ${fmt(x.pct)}% cho cảm giác nhớt, kéo sợi.`,
      { [x.id]: 0.3, ing_sclerotium: pct('ing_sclerotium') + 0.5 },
      [`${x.name} ${fmt(x.pct)}% → 0,3%`, `${name('ing_sclerotium')} +0,5% (gel mượt)`])
  }
  // Muốn giàu dưỡng hơn
  if (goal === 'rich' && t.occlusion && before.occlusion < t.occlusion[0]) {
    if (inp.contains_water && inp.items.some((i) => hasFn(i, 'emulsifier'))) {
      add('richer', 'Khoá ẩm tốt hơn', `Khoá ẩm ${fmt(before.occlusion)}/10, thấp so với mục tiêu giàu dưỡng.`,
        { ing_shea: pct('ing_shea') + 3, ing_squalane: pct('ing_squalane') + 2 },
        ['Bơ shea +3%', 'Squalane +2%', 'Nhớ tăng chất nhũ hoá nếu tổng dầu vượt 20%'])
    } else if (!inp.contains_water) {
      add('richer', 'Khoá ẩm tốt hơn', `Khoá ẩm ${fmt(before.occlusion)}/10.`, { ing_shea: pct('ing_shea') + 5 }, ['Bơ shea +5%'])
    }
  }
  // Khô ráo chậm khi mục tiêu nhẹ
  if (goal === 'light' && t.dryfast && before.dryfast < t.dryfast[0] && inp.contains_water && !inp.items.some((i) => i.id === 'ing_dimethicone')) {
    add('dry-faster', 'Khô ráo nhanh hơn', `Khô ráo ${fmt(before.dryfast)}/10, chậm so với mục tiêu nhẹ.`,
      { ing_dimethicone: 1.5 }, ['Dimethicone +1,5% (màng mượt, giảm bóng và dính)'])
  }
  // Sửa lỗi chức năng có liều cụ thể
  const cs = checks(inp)
  if (cs.some((c) => c.id === 'antioxidant' && c.level !== 'good')) add('antiox', 'Chống ôi dầu', 'Dầu giàu axit béo không no cần chất chống oxy hoá.', { ing_tocopherol: 0.3 }, ['Tocopherol +0,3%'])
  if (cs.some((c) => c.id === 'chelator')) add('chelator', 'Bảo quản bền hơn', 'Chất tạo phức giúp hệ bảo quản hiệu quả với nước có ion kim loại.', { ing_sodium_phytate: 0.1 }, ['Sodium phytate +0,1%'])
  const em = cs.find((c) => c.id === 'emulsifier' && c.level !== 'good')
  if (em) {
    const oil = sumBy(inp, (i) => i.phase_hint === 'oil' && !hasFn(i, 'emulsifier', 'active'))
    const e = inp.items.find((i) => hasFn(i, 'emulsifier'))
    const need = Math.max(2, round2(oil * 0.22))
    const id = e?.id ?? 'ing_olivate_blend'
    add('emulsifier', 'Nhũ tương ổn định', em.text, { [id]: need }, [`${name(id)} → ${fmt(need)}%`])
  }
  return out
}

/** Chuỗi f= cho /lab */
export const labParam = (items: { id: string; pct: number }[]) => items.filter((i) => i.pct > 0).map((i) => `${i.id.replace(/^ing_/, '')}:${round2(i.pct)}`).join(',')
