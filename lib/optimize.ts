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
  ing_cetyl_alcohol: { spread: 2, greasy: 1, occl: 2, body: 4, note: 'cồn béo, kem mịn, khô mặt' },
  ing_cetearyl_alcohol: { spread: 2, greasy: 1, occl: 2, body: 4, note: 'cồn béo, kem dày' },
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
/** mw: khối lượng phân tử (Da), logp: hệ số phân bố octanol/nước, pka: của nhóm axit, ion: dạng ion ở pH da */
export type Perm = { mw: number; logp: number; pka?: number; polymer?: boolean; ion?: boolean; label?: string; family?: string }
export const PERMEATION: Record<string, Perm> = {
  // Axit tẩy da chết
  ing_glycolic_acid: { mw: 76, logp: -1.11, pka: 3.83, family: 'AHA' },
  ing_lactic_acid: { mw: 90, logp: -0.72, pka: 3.86, family: 'AHA' },
  ing_malic_acid: { mw: 134, logp: -1.26, pka: 3.46, family: 'AHA' },
  ing_mandelic_acid: { mw: 152, logp: 0.9, pka: 3.41, family: 'AHA' },
  ing_citric_acid: { mw: 192, logp: -1.72, pka: 3.13, family: 'AHA' },
  ing_salicylic_acid: { mw: 138, logp: 2.26, pka: 2.97, family: 'BHA' },
  ing_gluconolactone: { mw: 178, logp: -2.0, family: 'PHA' },
  ing_lactobionic_acid: { mw: 358, logp: -3.4, family: 'PHA' },
  ing_azelaic_acid: { mw: 188, logp: 1.57, pka: 4.55 },
  // Dưỡng ẩm, làm dịu
  ing_urea: { mw: 60, logp: -2.11 },
  ing_glycerin: { mw: 92, logp: -1.76 },
  ing_ectoin: { mw: 142, logp: -3.3 },
  ing_hydroxyectoine: { mw: 158, logp: -3.8 },
  ing_allantoin: { mw: 158, logp: -2.2 },
  ing_panthenol: { mw: 205, logp: -0.99 },
  ing_acetyl_glucosamine: { mw: 221, logp: -1.9 },
  ing_hydrolyzed_hyaluronic_acid: { mw: 10000, logp: -4, polymer: true, label: 'oligo-HA' },
  ing_sodium_hyaluronate: { mw: 500000, logp: -4, polymer: true },
  ing_beta_glucan: { mw: 200000, logp: -4, polymer: true },
  // Vitamin B3, C và dẫn xuất
  ing_niacinamide: { mw: 122, logp: -0.37 },
  ing_ascorbic_acid: { mw: 176, logp: -1.85, pka: 4.1, family: 'vitamin C' },
  ing_ethyl_ascorbic_acid: { mw: 204, logp: -0.5, family: 'vitamin C' },
  ing_magnesium_ascorbyl_phosphate: { mw: 289, logp: -2.5, ion: true, family: 'vitamin C' },
  ing_sodium_ascorbyl_phosphate: { mw: 322, logp: -2.6, ion: true, family: 'vitamin C' },
  ing_ascorbyl_glucoside: { mw: 338, logp: -3.2, family: 'vitamin C' },
  ing_thd_ascorbate: { mw: 1129, logp: 14, family: 'vitamin C' },
  // Làm sáng
  ing_kojic_acid: { mw: 142, logp: -0.64 },
  ing_tranexamic_acid: { mw: 157, logp: -2.2, ion: true },
  ing_alpha_arbutin: { mw: 272, logp: -1.35 },
  ing_arbutin: { mw: 272, logp: -1.35 },
  // Retinoid và chất tương tự
  ing_retinal: { mw: 284, logp: 6.3, family: 'retinoid' },
  ing_retinol: { mw: 286, logp: 5.68, family: 'retinoid' },
  ing_retinyl_palmitate: { mw: 525, logp: 13.6, family: 'retinoid' },
  ing_bakuchiol: { mw: 256, logp: 6.6 },
  // Chống oxy hoá
  ing_ferulic_acid: { mw: 194, logp: 1.51, pka: 4.58 },
  ing_resveratrol: { mw: 228, logp: 3.1 },
  ing_green_tea: { mw: 458, logp: 1.2, label: 'EGCG' },
  ing_tocopherol: { mw: 431, logp: 10.7 },
  // Peptide và rau má
  ing_caffeine: { mw: 194, logp: -0.07 },
  ing_adenosine: { mw: 267, logp: -1.05 },
  ing_zinc_pca: { mw: 256, logp: -1.0, ion: true },
  ing_tripeptide_1: { mw: 340, logp: -2.2, label: 'GHK', family: 'peptide' },
  ing_copper_tripeptide_1: { mw: 404, logp: -2.5, ion: true, label: 'GHK-Cu', family: 'peptide' },
  ing_palmitoyl_tripeptide_1: { mw: 569, logp: 3.2, label: 'pal-GHK', family: 'peptide' },
  ing_acetyl_hexapeptide_8: { mw: 889, logp: -4, label: 'argireline', family: 'peptide' },
  ing_asiatic_acid: { mw: 489, logp: 5.4, family: 'rau má' },
  ing_madecassic_acid: { mw: 505, logp: 4.6, family: 'rau má' },
  ing_madecassoside: { mw: 975, logp: -0.4, family: 'rau má' },
  ing_asiaticoside: { mw: 959, logp: -0.3, family: 'rau má' },
  ing_centella: { mw: 959, logp: -0.3, label: 'asiaticoside', family: 'rau má' },
  ing_glycyrrhetinic_acid: { mw: 471, logp: 6.3, family: 'cam thảo' },
  ing_dipotassium_glycyrrhizate: { mw: 899, logp: -2, ion: true, family: 'cam thảo' },
  // Lipid hàng rào
  ing_ceramide_np: { mw: 538, logp: 9.4, family: 'ceramide' },
}
/** Chất tăng thấm trong nền: hệ số nhân ước lượng khi dùng đủ liều */
const ENHANCERS: Record<string, { name: string; boost: number; min: number }> = {
  ing_propanediol: { name: 'propanediol', boost: 1.4, min: 3 },
  ing_butylene_glycol: { name: 'butylene glycol', boost: 1.3, min: 3 },
  ing_pentylene_glycol: { name: 'pentylene glycol', boost: 1.3, min: 3 },
  ing_ipm: { name: 'isopropyl myristate', boost: 1.5, min: 2 },
  ing_urea: { name: 'urê', boost: 1.4, min: 3 },
  ing_lecithin: { name: 'lecithin', boost: 1.4, min: 0.5 },
}

export type AbsTip = { text: string; sugg?: string }
export type Absorption = {
  id: string; name: string; pct: number; mw: number; logp: number; label?: string; family?: string
  /** Potts–Guy: log hệ số thấm (cm/giờ) */
  logKp: number | null
  /** Ước lượng lượng vào da mỗi giờ trên 1 cm² (µg), đã nhân hệ số nền và điều kiện dùng */
  flux: number | null
  /** Thang 0–100 so sánh các hoạt chất với nhau, từ flux (log) */
  index: number | null
  zone: 'window' | 'hydrophilic' | 'lipophilic' | 'large_oil' | 'large' | 'surface'
  level: Level
  verdict: string
  /** Tỷ lệ dạng axit tự do (không ion hoá) ở pH công thức, với axit có pKa */
  freeAcid: number | null
  tips: AbsTip[]
}
export type Modifier = { factor: number; reasons: string[] }
export type AbsResult = {
  actives: Absorption[]
  vehicle: Modifier
  skin: Modifier
  enhancers: string[]
  occlusive: boolean
  /** Hoạt chất trong công thức chưa có số liệu phân tử để tính */
  unknown: string[]
}

/** Potts–Guy (1992): log kp = −2,7 + 0,71·logP − 0,0061·MW */
const pottsGuy = (mw: number, logp: number) => -2.7 + 0.71 * logp - 0.0061 * mw
/**
 * Hiệu chỉnh giữ lại trong lớp sừng: chất rất ưa dầu (logP > 3) vào lớp sừng tốt nhưng khó
 * rời khỏi đó để xuống lớp dưới, nên lượng thực sự đi qua thấp hơn nhiều so với Potts–Guy.
 */
const retention = (logp: number) => (logp > 3 ? Math.pow(10, -(logp - 3) * 0.5) : 1)

const ZONE_TEXT: Record<Absorption['zone'], string> = {
  window: 'Nằm trong khoảng thấm tốt (dưới 500 Da, logP 1–3): qua lớp sừng tốt nhất.',
  hydrophilic: 'Ưa nước: qua lớp sừng chậm, nhưng vẫn có tác dụng ở nồng độ thường dùng; nền có chất tăng thấm giúp thêm.',
  lipophilic: 'Rất ưa dầu: vào lớp sừng tốt nhưng đọng lại ở đó, xuống lớp dưới ít.',
  large_oil: 'Trên 500 Da và ưa dầu: ở lại trong lớp sừng và màng dầu trên da, tác dụng chủ yếu tại chỗ (bổ sung lipid, làm mềm).',
  large: 'Trên 500 Da và ưa nước: gần như không qua lớp sừng, tác dụng ở bề mặt.',
  surface: 'Phân tử rất lớn: tạo màng giữ nước trên bề mặt, không đi qua lớp sừng.',
}

/**
 * Khả năng đưa hoạt chất vào da: tính theo Potts–Guy, nhân nồng độ, tỷ lệ axit tự do ở pH công thức,
 * hệ số nền (chất tăng thấm, lớp khoá ẩm, rửa trôi) và hệ số điều kiện dùng (khí hậu, tuổi, thói quen).
 */
export function absorption(inp: OptInput, skin: Modifier = { factor: 1, reasons: [] }): AbsResult {
  const ph = inp.ph ? (inp.ph[0] + inp.ph[1]) / 2 : null
  const rinse = inp.product_type === 'rinse_off'
  // Hệ số của nền công thức
  const enhancers: string[] = []
  let vFactor = 1
  const vReasons: string[] = []
  for (const it of inp.items) {
    const e = ENHANCERS[it.id]
    if (e && it.pct >= e.min) {
      enhancers.push(`${e.name} ${fmt(it.pct)}%`)
      vFactor *= e.boost
    }
  }
  if (enhancers.length) vReasons.push(`chất tăng thấm trong nền: ${enhancers.join(', ')}`)
  vFactor = Math.min(vFactor, 2.2)
  const occlusive = inp.items.some((i) => (EMOLLIENTS[i.id]?.occl ?? 0) >= 5 && i.pct >= 3)
  if (occlusive) { vFactor *= 1.3; vReasons.push('lớp khoá ẩm (bơ, sáp) giữ lớp sừng ngậm nước nên hoạt chất thấm tốt hơn') }
  if (rinse) { vFactor *= 0.1; vReasons.push('sản phẩm rửa trôi: chỉ tiếp xúc 1–2 phút nên phần lớn hoạt chất bị rửa đi') }
  const vehicle: Modifier = { factor: Math.round(vFactor * 100) / 100, reasons: vReasons }

  const actives: Absorption[] = []
  const unknown: string[] = []
  const has = (id: string) => inp.items.some((i) => i.id === id && i.pct > 0)
  for (const it of inp.items) {
    const p = PERMEATION[it.id]
    if (!p) {
      if (it.pct > 0 && hasFn(it, 'active', 'exfoliant', 'antioxidant') && !hasFn(it, 'preservative', 'uv_filter')) unknown.push(it.name)
      continue
    }
    if (it.pct <= 0) continue
    const big = p.polymer || p.mw > 500
    const zone: Absorption['zone'] = p.polymer || p.mw > 5000 ? 'surface'
      : big ? (p.logp > 3 ? 'large_oil' : 'large')
      : p.logp < 1 ? 'hydrophilic' : p.logp > 3 ? 'lipophilic' : 'window'
    const freeAcid = p.pka != null && ph != null && inp.contains_water ? 1 / (1 + Math.pow(10, ph - p.pka)) : null
    const logKp = p.polymer ? null : Math.round(pottsGuy(p.mw, p.logp) * 100) / 100
    const flux = p.polymer || p.mw > 5000 ? null
      : Math.pow(10, pottsGuy(p.mw, p.logp)) * retention(p.logp) * it.pct * 1e4 * (freeAcid ?? 1) * vehicle.factor * skin.factor
    const index = flux == null ? null : Math.max(0, Math.min(100, Math.round(((Math.log10(Math.max(flux, 1e-6)) + 2) / 4) * 100)))
    const level: Level = index == null ? 'info' : index >= 55 ? 'good' : index >= 30 ? 'info' : 'warning'

    // Gợi ý riêng cho hoạt chất này
    const tips: AbsTip[] = []
    if (p.ion) tips.push({ text: 'Ở dạng muối, mang điện tích nên qua lớp sừng rất ít; chọn dạng không ion hoá nếu muốn tác dụng sâu hơn.' })
    if (zone === 'hydrophilic' && !enhancers.length && !rinse) tips.push({ text: 'Nền chưa có chất tăng thấm: thêm propanediol 3–5% giúp hoạt chất ưa nước đi qua lớp sừng tốt hơn.', sugg: 'add-enhancer' })
    if (zone === 'lipophilic' && inp.contains_water && sumBy(inp, (i) => i.phase_hint === 'oil') < 3)
      tips.push({ text: 'Chất ưa dầu nhưng nền gần như không có pha dầu: dễ kết tinh, tách ra; thêm 3–5% dầu nhẹ để hoà tan.', sugg: 'add-oil-carrier' })
    if ((zone === 'surface' || zone === 'large') && !p.polymer) tips.push({ text: 'Phân tử lớn, tác dụng ở bề mặt: hợp lý khi mục tiêu là làm dịu, giữ nước; đừng kỳ vọng tác dụng sâu.' })
    if (p.polymer && it.id === 'ing_sodium_hyaluronate' && !has('ing_hydrolyzed_hyaluronic_acid'))
      tips.push({ text: 'Thêm axit hyaluronic thuỷ phân (phân tử nhỏ) để vừa giữ nước bề mặt vừa ngấm được lớp sừng.', sugg: 'ha-mix' })
    if (freeAcid != null && freeAcid < 0.4 && p.pka != null)
      tips.push({ text: `Chỉ ${fmt(Math.round(freeAcid * 1000) / 10)}% ở dạng axit tự do. Hạ pH về khoảng ${fmt(p.pka)} thì một nửa ở dạng thấm được, nhưng cũng rát hơn.`, sugg: 'lower-ph' })
    if (freeAcid != null && freeAcid > 0.9) tips.push({ text: 'Gần như toàn bộ ở dạng axit tự do: hiệu quả cao nhưng dễ rát, nên bắt đầu ở nồng độ thấp.' })
    if (rinse) tips.push({ text: 'Dạng rửa trôi: muốn hoạt chất có tác dụng thì tăng thời gian massage hoặc chuyển sang dạng lưu trên da.' })
    if (it.id === 'ing_ascorbic_acid' && !has('ing_ferulic_acid') && !has('ing_tocopherol'))
      tips.push({ text: 'Vitamin C dạng axit nhanh oxy hoá: thêm ferulic 0,5% và vitamin E 0,5% để giữ hoạt tính lâu hơn.', sugg: 'vitc-stable' })
    if (p.family === 'retinoid' && !has('ing_tocopherol'))
      tips.push({ text: 'Retinoid dễ hỏng vì oxy và ánh sáng: thêm vitamin E 0,5%, đóng chai tối, dùng trong 3 tháng.', sugg: 'antiox' })
    if (it.typical_max != null && it.pct > 0 && it.pct < (it.typical_min ?? 0))
      tips.push({ text: `Đang dùng ${fmt(it.pct)}%, thấp hơn mức thường dùng ${fmt(it.typical_min!)}–${fmt(it.typical_max)}%: dù thấm tốt cũng khó đủ tác dụng.` })

    actives.push({
      id: it.id, name: it.name, pct: it.pct, mw: p.mw, logp: p.logp, label: p.label, family: p.family,
      logKp, flux: flux == null ? null : Math.round(flux * 1000) / 1000, index, zone, level,
      verdict: ZONE_TEXT[zone], freeAcid, tips,
    })
  }
  actives.sort((a, b) => (b.index ?? -1) - (a.index ?? -1))
  return { actives, vehicle, skin, enhancers, occlusive, unknown: [...new Set(unknown)] }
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
  { key: 'body', label: 'Độ đặc', good: 'goal', hint: 'Từ cồn béo, sáp, bơ và chất làm đặc' },
]
/** Khoảng mong muốn theo mục tiêu (0–10) */
export const TARGET: Record<Goal, Partial<Record<SensoryKey, [number, number]>>> = {
  light: { spread: [6, 10], dryfast: [6, 10], greasy: [0, 3], tack: [0, 3.5], occlusion: [0, 4] },
  balanced: { spread: [5, 10], dryfast: [4, 8], greasy: [1, 5], tack: [0, 4], occlusion: [2, 6] },
  rich: { spread: [3, 8], dryfast: [2, 6], greasy: [3, 7], tack: [0, 5], occlusion: [5, 10] },
}

/** Phần đóng góp của một nguyên liệu vào một đặc tính, tính trên cùng thang 0–10 của đặc tính đó */
export type Part = { id: string; name: string; value: number }
export type Sensory = Record<SensoryKey, number> & {
  drivers: Partial<Record<SensoryKey, string[]>>
  /** Nguyên liệu nào làm nên đặc tính nào: tổng các phần bằng đúng giá trị của đặc tính */
  parts: Partial<Record<SensoryKey, Part[]>>
  form: string; oil: number; water: number
}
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
  // Phần thô của từng nguyên liệu cho từng đặc tính; cuối hàm quy về đúng thang của đặc tính
  const raw = new Map<SensoryKey, Map<string, Part>>()
  const give = (k: SensoryKey, it: { id: string; name: string }, v: number) => {
    if (!(v > 0)) return
    const m = raw.get(k) ?? new Map<string, Part>()
    const cur = m.get(it.id) ?? { id: it.id, name: it.name, value: 0 }
    cur.value += v
    m.set(it.id, cur)
    raw.set(k, m)
  }
  let oil = 0, spreadW = 0, greasyS = 0, occlS = 0, bodyS = 0, tackS = 0, anti = 0
  const waterItems = inp.items.filter((i) => i.id === 'ing_aqua' || i.id === 'ing_aloe' || i.id === 'ing_witch_hazel')
  const water = waterItems.reduce((s, i) => s + i.pct, 0)
  for (const it of inp.items) {
    const e = EMOLLIENTS[it.id]
    if (e) {
      oil += it.pct
      spreadW += e.spread * it.pct
      greasyS += e.greasy * it.pct
      occlS += e.occl * it.pct
      bodyS += (e.body ?? 0) * it.pct
      give('spread', it, e.spread * it.pct)
      give('greasy', it, e.greasy * it.pct)
      give('occlusion', it, e.occl * it.pct)
      give('body', it, (e.body ?? 0) * it.pct)
      if (e.greasy >= 3 && it.pct >= 2) push('greasy', `${it.name} ${fmt(it.pct)}%`)
      if (e.occl >= 4 && it.pct >= 2) push('occlusion', `${it.name} ${fmt(it.pct)}%`)
      if ((e.body ?? 0) >= 3 && it.pct >= 1) push('body', `${it.name} ${fmt(it.pct)}%`)
      if (e.spread >= 4 && it.pct >= 2) push('spread', `${it.name} ${fmt(it.pct)}%`)
    } else if (it.functions.includes('emollient') || it.functions.includes('butter')) {
      oil += it.pct; spreadW += 3 * it.pct; greasyS += 2.5 * it.pct; occlS += 2.5 * it.pct
      give('spread', it, 3 * it.pct)
      give('greasy', it, 2.5 * it.pct)
      give('occlusion', it, 2.5 * it.pct)
    }
    if (TACK[it.id]) {
      tackS += TACK[it.id] * it.pct
      give('tack', it, TACK[it.id] * it.pct)
      if (TACK[it.id] * it.pct >= 1.5) push('tack', `${it.name} ${fmt(it.pct)}%`)
    }
    if (ANTI_TACK[it.id]) { anti += ANTI_TACK[it.id] * it.pct; push('tack', `giảm nhờ ${it.name}`) }
    const g = GUMS[it.id]
    if (g) {
      bodyS += g.body * it.pct * 4
      give('body', it, g.body * it.pct * 4)
      push('body', `${it.name} ${fmt(it.pct)}%`)
      if (g.slimyAbove && it.pct > g.slimyAbove) {
        push('tack', `${it.name} ${fmt(it.pct)}% (nhớt)`)
        tackS += (it.pct - g.slimyAbove) * 4
        give('tack', it, (it.pct - g.slimyAbove) * 4)
      }
    }
    if (it.functions.includes('emulsifier') || it.functions.includes('co_emulsifier')) {
      if (!EMOLLIENTS[it.id]) {
        bodyS += 2.5 * it.pct
        give('body', it, 2.5 * it.pct)
        push('body', `${it.name} ${fmt(it.pct)}%`)
      }
    }
  }
  const avgSpread = oil > 0 ? spreadW / oil : 3
  // Nền nhiều nước dàn trải dễ; nền khan phụ thuộc hoàn toàn vào dầu
  const spread = inp.contains_water ? avgSpread * 1.2 + Math.min(4, water / 25) : avgSpread * 2
  if (inp.contains_water && water > 0) for (const w of waterItems) give('spread', w, (Math.min(4, water / 25) * w.pct) / water)
  // Nền khan: cảm giác do trung bình của pha dầu quyết định; nền nước: do lượng dầu tuyệt đối
  const anhydrous = !inp.contains_water && oil > 0
  const greasy = (anhydrous ? (greasyS / oil) * 2 : greasyS / 12) - Math.min(2, anti * 0.3)
  const occlusion = anhydrous ? (occlS / oil) * 2 : occlS / 12
  const body = anhydrous ? (bodyS / oil) * 2 + 2 : bodyS / 8
  const tack = (tackS - anti) * 0.9 * (inp.product_type === 'rinse_off' ? 0.3 : 1)
  const dryfast = 10 - greasy * 0.7 - occlusion * 0.25 - Math.max(0, tack - 3) * 0.3 + (avgSpread >= 4 && oil > 0 ? 1 : 0)
  if (water >= 50) push('dryfast', `nền nước ${fmt(water)}%`)
  const out: Record<SensoryKey, number> = {
    spread: clamp(spread), greasy: clamp(greasy), tack: clamp(tack), occlusion: clamp(occlusion), body: clamp(body), dryfast: clamp(dryfast),
  }
  // Quy các phần thô về đúng giá trị cuối để cộng lại bằng chiều dài cột trên biểu đồ
  const parts: Sensory['parts'] = {}
  for (const [k, m] of raw) {
    const list = [...m.values()].filter((x) => x.value > 0)
    const total = list.reduce((s, x) => s + x.value, 0)
    if (!total || !(out[k] > 0)) continue
    parts[k] = list
      .map((x) => ({ ...x, value: Math.round(((x.value / total) * out[k]) * 100) / 100 }))
      .filter((x) => x.value > 0.04)
      .sort((a, b) => b.value - a.value)
  }
  return { ...out, drivers, parts, form: formOf(inp), oil: Math.round(oil * 10) / 10, water: Math.round(water * 10) / 10 }
}

// ---------------------------------------------------------------------------
// Cấu trúc công thức: mỗi nguyên liệu thuộc nhóm nào, nhóm đó chiếm bao nhiêu
// ---------------------------------------------------------------------------
export type GroupKey = 'water' | 'oil' | 'emulsifier' | 'thickener' | 'humectant' | 'active' | 'preservative' | 'other'
export const GROUPS: { key: GroupKey; label: string; hint: string }[] = [
  { key: 'water', label: 'Nước', hint: 'Nước và dịch chiết nền: phần hoà tan và bay hơi' },
  { key: 'oil', label: 'Dầu, bơ, sáp', hint: 'Quyết định độ nhờn, khoá ẩm và độ dày' },
  { key: 'emulsifier', label: 'Nhũ hoá, cồn béo', hint: 'Giữ dầu và nước thành một khối, tạo độ đặc' },
  { key: 'thickener', label: 'Làm đặc', hint: 'Gôm, gel: tạo độ đặc cho pha nước' },
  { key: 'humectant', label: 'Giữ ẩm', hint: 'Hút nước vào lớp sừng, nhiều thì dính tay' },
  { key: 'active', label: 'Hoạt chất', hint: 'Phần mang tác dụng chính' },
  { key: 'preservative', label: 'Bảo quản, pH', hint: 'Giữ sản phẩm an toàn trong hạn dùng' },
  { key: 'other', label: 'Khác', hint: 'Hương, màu và các phần còn lại' },
]

export function groupOfItem(it: OptItem): GroupKey {
  if (it.id === 'ing_aqua' || it.id === 'ing_aloe' || it.id === 'ing_witch_hazel') return 'water'
  if (hasFn(it, 'preservative', 'preservative_booster', 'ph_adjuster', 'chelator')) return 'preservative'
  if (hasFn(it, 'emulsifier', 'co_emulsifier')) return 'emulsifier'
  if (EMOLLIENTS[it.id] || hasFn(it, 'emollient', 'butter', 'wax', 'oil')) return 'oil'
  if (GUMS[it.id] || hasFn(it, 'thickener')) return 'thickener'
  if (hasFn(it, 'humectant')) return 'humectant'
  if (hasFn(it, 'active', 'exfoliant', 'antioxidant', 'botanical_extract', 'uv_filter')) return 'active'
  if (hasFn(it, 'surfactant')) return 'other'
  return 'other'
}

export type Structure = {
  groups: { key: GroupKey; label: string; hint: string; pct: number; items: { id: string; name: string; pct: number }[] }[]
  total: number
  form: string
  /** Tỷ lệ chất nhũ hoá trên pha dầu, mốc đủ bền là khoảng 20–25%; tính như phần kiểm tra nhũ hoá */
  emul: { pct: number; oilPct: number; ratio: number } | null
}

/** Chia công thức theo vai trò để vẽ dải cấu trúc */
export function structure(inp: OptInput): Structure {
  const by = new Map<GroupKey, { id: string; name: string; pct: number }[]>()
  for (const it of inp.items) {
    if (!(it.pct > 0)) continue
    const k = groupOfItem(it)
    by.set(k, [...(by.get(k) ?? []), { id: it.id, name: it.name, pct: it.pct }])
  }
  const groups = GROUPS
    .map((g) => {
      const items = (by.get(g.key) ?? []).sort((a, b) => b.pct - a.pct)
      return { ...g, pct: Math.round(items.reduce((s, i) => s + i.pct, 0) * 100) / 100, items }
    })
    .filter((g) => g.pct > 0)
  // Dùng đúng cách tính của phần kiểm tra nhũ hoá để hai chỗ không nói hai con số khác nhau
  const oilPct = Math.round(sumBy(inp, (i) => i.phase_hint === 'oil' && !hasFn(i, 'emulsifier', 'active')) * 100) / 100
  const emulPct = Math.round(sumBy(inp, (i) => hasFn(i, 'emulsifier')) * 100) / 100
  return {
    groups,
    total: Math.round(groups.reduce((s, g) => s + g.pct, 0) * 100) / 100,
    form: formOf(inp),
    emul: oilPct > 0 && emulPct > 0 ? { pct: emulPct, oilPct, ratio: Math.round((emulPct / oilPct) * 1000) / 10 } : null,
  }
}

// ---------------------------------------------------------------------------
// Độ phủ chức năng
// ---------------------------------------------------------------------------
export type Level = 'good' | 'warning' | 'serious' | 'info'
export type Check = { id: string; role: string; level: Level; text: string; fix?: string }

// Dựng sẵn bộ định dạng: phần tính cách sửa của Phòng pha chế gọi hàng nghìn lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
export const fmt = (x: number) => number.format(x)
export const sumBy = (inp: OptInput, f: (i: OptItem) => boolean) => inp.items.filter(f).reduce((s, i) => s + i.pct, 0)
export const hasFn = (i: OptItem, ...fs: string[]) => fs.some((f) => i.functions.includes(f))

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
    if (emul === 0) out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'serious', text: `Có ${fmt(oil)}% dầu trong nền nước nhưng không có chất nhũ hoá: sẽ tách lớp.`, fix: `Thêm chất nhũ hoá khoảng ${fmt(need)}% (ví dụ olivate hoặc Montanov 68), cộng 1–2% cồn béo.` })
    else if (ratio < 0.15) out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'warning', text: `Chất nhũ hoá ${fmt(emul)}% cho ${fmt(oil)}% dầu (tỷ lệ ${fmt(ratio * 100)}%, nên 20–25%): dễ tách sau vài tuần.`, fix: `Tăng chất nhũ hoá lên khoảng ${fmt(need)}%.` })
    else out.push({ id: 'emulsifier', role: 'Nhũ hoá', level: 'good', text: `Chất nhũ hoá ${fmt(emul)}% cho ${fmt(oil)}% dầu (tỷ lệ ${fmt(ratio * 100)}%).` })
    if (oil >= 8 && coEmul === 0 && thick === 0) out.push({ id: 'coemulsifier', role: 'Ổn định nhũ tương', level: 'warning', text: 'Nhũ tương nhiều dầu nhưng không có cồn béo hay chất làm đặc pha nước: kem loãng, dễ tách khi nóng.', fix: 'Thêm 1–2% cetyl alcohol hoặc 0,2–0,3% xanthan.' })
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

