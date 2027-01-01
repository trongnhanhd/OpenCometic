/**
 * Đánh giá theo điều kiện sử dụng và gợi ý cải tiến.
 *
 * Mỗi đánh giá (chức năng công thức, cảm giác so với khoảng mong muốn, khả năng thấm của hoạt chất)
 * đều kèm một gợi ý cải tiến có công thức sửa sẵn, mở thẳng được trong phòng pha chế.
 * Đổi mục tiêu hoặc điều kiện dùng thì cả đánh giá và danh sách gợi ý tính lại.
 */
import {
  EMOLLIENTS, PERMEATION, SENSORY, absorption, checks, fmt, hasFn, sensory, structure, sumBy,
  type Check, type Level, type OptInput, type OptItem, type Sensory, type SensoryKey,
} from './optimize.ts'
import { ageOf, bandsFor, climateOf, habitsOf, skinFactor, type Bands, type Ctx } from './optimize-ctx.ts'

export type Catalog = Map<string, Omit<OptItem, 'pct'>>
export type Suggestion = {
  id: string; title: string; why: string
  items: { id: string; pct: number }[]
  changes: string[]
  before: Sensory; after: Sensory
  /** Khoảng pH mục tiêu mới, nếu gợi ý này đổi pH chứ không đổi bảng thành phần */
  ph?: [number, number]
}
/** Đánh giá kèm gợi ý: sugg là id của gợi ý cải tiến tương ứng */
export type Finding = Check & { sugg?: string }

const round2 = (x: number) => Math.round(x * 100) / 100
const pctOf = (inp: OptInput, id: string) => inp.items.find((i) => i.id === id)?.pct ?? 0
const has = (inp: OptInput, id: string) => pctOf(inp, id) > 0
const nameOf = (inp: OptInput, cat: Catalog, id: string) => inp.items.find((i) => i.id === id)?.name ?? cat.get(id)?.name ?? id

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
  if (delta !== 0) {
    if (aqua) aqua.pct = round2(Math.max(0, aqua.pct - delta))
    else {
      // Công thức khan (dầu dưỡng, sáp): không có nước để bù thì hạ đều các chất còn lại, để tổng vẫn 100%
      const rest = [...m.values()].filter((i) => !(i.id in edits) && i.pct > 0)
      const sum = rest.reduce((s, i) => s + i.pct, 0)
      if (sum > delta) for (const i of rest) i.pct = round2((i.pct * (sum - delta)) / sum)
    }
  }
  return { ...inp, items: [...m.values()] }
}

/**
 * Bảng sau có khác bảng trước không.
 * Gợi ý nào áp vào mà bảng không đổi (chất đã có đủ tỷ lệ, hoặc chất cần thêm không có trong danh mục)
 * thì nút "Áp dụng" bấm cũng không có gì xảy ra và gợi ý vẫn nằm đó: những gợi ý ấy bị bỏ đi ngay từ đây.
 */
export function changesTable(before: OptInput, after: OptInput): boolean {
  const a = new Map(before.items.filter((i) => i.pct > 0).map((i) => [i.id, round2(i.pct)]))
  const b = new Map(after.items.filter((i) => i.pct > 0).map((i) => [i.id, round2(i.pct)]))
  if (a.size !== b.size) return true
  for (const [id, pct] of a) if (b.get(id) !== pct) return true
  return false
}

// ---------------------------------------------------------------------------
// Đánh giá theo điều kiện sử dụng
// ---------------------------------------------------------------------------
const ACIDS = ['ing_glycolic_acid', 'ing_lactic_acid', 'ing_mandelic_acid', 'ing_salicylic_acid', 'ing_azelaic_acid', 'ing_ascorbic_acid']
const RETINOIDS = ['ing_retinol', 'ing_retinal', 'ing_retinyl_palmitate']

/**
 * Các mục kiểm tra sinh ra từ điều kiện dùng: khí hậu, độ tuổi, thói quen.
 * Mỗi mục nói rõ điều kiện nào gây ra nó, nên đổi điều kiện thì danh sách đổi theo.
 */
export function contextChecks(inp: OptInput, ctx: Ctx): Finding[] {
  const out: Finding[] = []
  const s = sensory(inp)
  const leaveOn = inp.product_type !== 'rinse_off'
  const hum = sumBy(inp, (i) => hasFn(i, 'humectant'))
  const unsat = inp.items.filter((i) => EMOLLIENTS[i.id]?.unsat && i.pct > 0)
  const acids = inp.items.filter((i) => ACIDS.includes(i.id) && i.pct > 0)
  const retinoids = inp.items.filter((i) => RETINOIDS.includes(i.id) && i.pct > 0)
  const strong = [...acids, ...retinoids]
  const add = (id: string, role: string, level: Level, text: string, fix?: string, sugg?: string) => out.push({ id, role, level, text, fix, sugg })
  const climate = climateOf(ctx).label.toLowerCase()

  // Khí hậu
  if (ctx.climate === 'hot_humid') {
    if (leaveOn && s.occlusion >= 6) add('cl-occl', 'Khí hậu', 'warning', `Khoá ẩm ${fmt(s.occlusion)}/10 là dày với khí hậu ${climate}: mồ hôi không thoát, dễ nổi mụn ẩn.`, 'Giảm bơ, sáp và thay một phần bằng este nhẹ.', 'less-greasy')
    if (inp.contains_water) add('cl-pres', 'Khí hậu', 'info', 'Nhiệt độ 30–35 °C làm vi sinh phát triển nhanh: hạn dùng thực tế khoảng 3 tháng.', 'Dùng chai bơm hoặc tuýp, cất nơi mát, không lấy sản phẩm bằng tay.')
    if (unsat.length) add('cl-oxi', 'Khí hậu', 'warning', `Trời nóng làm ${unsat.map((i) => i.name).join(', ')} ôi nhanh hơn, đổi mùi sau vài tuần.`, 'Thêm vitamin E 0,3–0,5%, chia mẻ nhỏ, chai tối màu.', 'antiox')
  }
  if ((ctx.climate === 'cold_dry' || ctx.climate === 'hot_dry' || ctx.climate === 'air_conditioned') && leaveOn) {
    if (hum >= 3 && s.occlusion < 3) add('cl-dry', 'Khí hậu', 'warning', `Không khí khô mà công thức chỉ có chất hút ẩm (${fmt(hum)}%), gần như không có lớp khoá (${fmt(s.occlusion)}/10): nước bị kéo ngược khỏi da, càng dùng càng khô.`, 'Thêm 2–3% squalane hoặc bơ, hoặc 1–2% cồn béo để giữ nước lại.', 'add-occlusive')
    else if (s.occlusion < 2 && hum < 1) add('cl-dry', 'Khí hậu', 'info', `Khí hậu ${climate} cần cả chất hút ẩm lẫn lớp khoá, công thức hiện chưa có rõ phần nào.`, 'Thêm glycerin 3% và 2% squalane.', 'add-occlusive')
  }

  // Độ tuổi
  if (ctx.age === 'under_18' && strong.length) {
    add('age-strong', 'Độ tuổi', 'serious', `Dưới 18 tuổi không nên tự pha ${strong.map((i) => i.name).join(', ')}: hàng rào da còn mỏng, dễ kích ứng và tăng sắc tố sau viêm.`, 'Đổi sang niacinamide 4% hoặc gluconolactone (PHA) 2%, dịu hơn nhiều.', 'teen-safe')
  }
  if ((ctx.age === '45_59' || ctx.age === '60_plus') && leaveOn) {
    if (s.occlusion < 4) add('age-occl', 'Độ tuổi', 'warning', `Da ${ageOf(ctx).label} tuổi tiết ít bã nhờn, mất nước qua da nhiều hơn, nhưng khoá ẩm mới ${fmt(s.occlusion)}/10.`, 'Thêm bơ shea 3% và squalane 2%, hoặc ceramide 0,5% để vá hàng rào.', 'mature-barrier')
    if (!has(inp, 'ing_panthenol') && !has(inp, 'ing_ceramide_np')) add('age-barrier', 'Độ tuổi', 'info', 'Chưa có thành phần phục hồi hàng rào, phần quan trọng với da trưởng thành.', 'Thêm panthenol 2% (dịu, lành) hoặc ceramide NP 0,5%.', 'mature-barrier')
  }

  // Thói quen sinh hoạt
  if (ctx.habits.includes('sun')) {
    if (strong.length) add('hb-sun-acid', 'Thói quen', 'warning', `Ra nắng nhiều mà công thức có ${strong.map((i) => i.name).join(', ')}: da dễ bắt nắng, rát và sạm hơn.`, 'Dùng vào buổi tối, ban ngày luôn kèm kem chống nắng, và thêm chất chống oxy hoá.', 'sun-shield')
    if (!inp.items.some((i) => hasFn(i, 'antioxidant') && i.pct > 0)) add('hb-sun-ox', 'Thói quen', 'info', 'Ra nắng nhiều: chất chống oxy hoá giúp giảm tác hại của tia UV lên da.', 'Thêm vitamin E 0,5%, hoặc ferulic 0,5% nếu có vitamin C.', 'sun-shield')
  }
  if (ctx.habits.includes('sweat') && leaveOn) {
    if (s.tack >= 4) add('hb-sweat', 'Thói quen', 'warning', `Độ dính ${fmt(s.tack)}/10 sẽ rất khó chịu khi ra mồ hôi, dễ bết và trôi.`, 'Giảm chất giữ ẩm nồng độ cao, thêm betaine hoặc dimethicone.', 'less-tacky')
    if (inp.contains_water) add('hb-sweat-pres', 'Thói quen', 'info', 'Tay ướt mồ hôi khi lấy sản phẩm đưa thêm vi sinh vào hũ.', 'Dùng chai bơm, và giữ chất bảo quản ở mức khuyến nghị.')
  }
  if (ctx.habits.includes('makeup') && leaveOn && (s.greasy >= 5 || s.body >= 7)) {
    add('hb-makeup', 'Thói quen', 'warning', `Nền nhờn ${fmt(s.greasy)}/10, độ đặc ${fmt(s.body)}/10: lớp trang điểm dễ bị đẩy, vón.`, 'Giảm dầu nặng, thêm 1–1,5% dimethicone cho bề mặt mượt và khô ráo.', 'dry-faster')
  }
  if (ctx.habits.includes('mask') && leaveOn && s.occlusion >= 5) {
    add('hb-mask', 'Thói quen', 'warning', `Đeo khẩu trang hoặc mũ bảo hiểm nhiều giờ với lớp khoá ẩm ${fmt(s.occlusion)}/10: vùng bị bịt rất dễ bí và nổi mụn.`, 'Hạ bơ, sáp xuống; để lớp dày cho ban đêm.', 'less-greasy')
  }
  if (ctx.habits.includes('night') && retinoids.length) {
    add('hb-night', 'Thói quen', 'good', `Dùng ban đêm là đúng cho ${retinoids.map((i) => i.name).join(', ')}.`)
  }
  return out
}

/** Thứ tự hiển thị: việc phải sửa trước, rồi nên sửa, rồi gợi ý, cuối cùng là mục đã đạt */
const LEVEL_RANK: Record<Level, number> = { serious: 0, warning: 1, info: 2, good: 3 }
export const sortFindings = (xs: Finding[]) => [...xs].sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level])

/** Toàn bộ đánh giá: chức năng công thức + điều kiện sử dụng */
export const allFindings = (inp: OptInput, ctx: Ctx): Finding[] => [...(checks(inp) as Finding[]), ...contextChecks(inp, ctx)]

// ---------------------------------------------------------------------------
// Gợi ý cải tiến
// ---------------------------------------------------------------------------
/** Đặc tính lệch khỏi khoảng mong muốn của điều kiện hiện tại */
export function gaps(s: Sensory, bands: Bands): { key: SensoryKey; label: string; value: number; band: [number, number]; dir: 'high' | 'low' }[] {
  const out = []
  for (const k of SENSORY) {
    const band = bands[k.key]
    if (!band) continue
    const v = s[k.key]
    if (v > band[1]) out.push({ key: k.key, label: k.label, value: v, band, dir: 'high' as const })
    else if (v < band[0]) out.push({ key: k.key, label: k.label, value: v, band, dir: 'low' as const })
  }
  return out
}

export function suggestions(inp: OptInput, ctx: Ctx, cat: Catalog): Suggestion[] {
  const before = sensory(inp)
  const { bands } = bandsFor(ctx)
  const out: Suggestion[] = []
  const seen = new Set<string>()
  const pct = (id: string) => pctOf(inp, id)
  const name = (id: string) => nameOf(inp, cat, id)
  const add = (id: string, title: string, why: string, edits: Record<string, number>, changes: string[], ph?: [number, number]) => {
    if (seen.has(id)) return
    const next = apply(inp, cat, edits)
    // Không đổi được gì trong bảng và cũng không đổi pH thì đừng mời: bấm "Áp dụng" sẽ không có gì xảy ra
    if (!ph && !changesTable(inp, next)) return
    seen.add(id)
    out.push({ id, title, why, items: next.items.map((i) => ({ id: i.id, pct: i.pct })), changes, before, after: sensory(next), ...(ph ? { ph } : {}) })
  }
  const band = (k: SensoryKey) => bands[k] ?? null
  const over = (k: SensoryKey) => { const b = band(k); return b != null && before[k] > b[1] }
  const under = (k: SensoryKey) => { const b = band(k); return b != null && before[k] < b[0] }
  const why = (k: SensoryKey, label: string) => {
    const b = band(k)!
    return `${label} ${fmt(before[k])}/10, ngoài khoảng mong muốn ${b[0]}–${b[1]} cho điều kiện bạn chọn.`
  }
  const oil = sumBy(inp, (i) => i.phase_hint === 'oil' && !hasFn(i, 'emulsifier', 'active'))
  const emulsion = inp.contains_water && inp.items.some((i) => hasFn(i, 'emulsifier'))
  const total = (x: OptInput) => x.items.reduce((s, i) => s + i.pct, 0)
  const base = total(inp)
  /**
   * Một lần bấm "Áp dụng" phải đưa đặc tính vào khoảng mong muốn, không thì cùng một gợi ý hiện lại và người dùng
   * phải bấm cả chục lần. Ở đây nhân liều lên tới khi đạt, dừng lại khi chạm trần hoặc khi không còn nước để bù.
   */
  const dose = (step: (k: number) => Record<string, number>, reached: (s: Sensory) => boolean, max = 4) => {
    let best = 1
    for (let k = 1; k <= max; k++) {
      const next = apply(inp, cat, step(k))
      if (Math.abs(total(next) - base) > 0.5) break
      best = k
      if (reached(sensory(next))) break
    }
    return best
  }

  // --- Lệch khoảng mong muốn ---
  const heavy = inp.items
    .filter((i) => (EMOLLIENTS[i.id]?.greasy ?? 0) >= 3 && i.id !== 'ing_tocopherol' && !(EMOLLIENTS[i.id]?.body ?? 0))
    .sort((a, b) => b.pct - a.pct)[0]
  if ((over('greasy') || over('occlusion')) && heavy) {
    const light = inp.contains_water ? 'ing_coco_caprylate' : 'ing_squalane'
    const key: SensoryKey = over('greasy') ? 'greasy' : 'occlusion'
    const top = band(key)![1]
    // Chuyển một nửa chất nặng sang este nhẹ; còn nhờn quá thì chuyển tiếp, nhiều nhất là chuyển hết
    const part = (k: number) => ({ [heavy.id]: round2((heavy.pct * (3 - k)) / 4), [light]: round2(pct(light) + (heavy.pct * (k + 1)) / 4) })
    const move = round2((heavy.pct * (dose(part, (s) => s[key] <= top, 3) + 1)) / 4)
    add('less-greasy', 'Nhẹ và thoáng hơn', why(key, key === 'greasy' ? 'Độ nhờn' : 'Khoá ẩm'),
      { [heavy.id]: round2(heavy.pct - move), [light]: round2(pct(light) + move) },
      [`${heavy.name} ${fmt(heavy.pct)}% → ${fmt(heavy.pct - move)}%`, `${name(light)} +${fmt(move)}%`])
  }
  if (over('tack') && pct('ing_glycerin') > 3) {
    const g = pct('ing_glycerin')
    add('less-tacky', 'Bớt dính tay', `${why('tack', 'Độ dính')} Chủ yếu do glycerin ${fmt(g)}%.`,
      { ing_glycerin: 3, ing_betaine: round2(pct('ing_betaine') + 2) },
      [`Glycerin ${fmt(g)}% → 3%`, `${name('ing_betaine')} +2% (giữ ẩm, không dính)`])
  }
  const slimy = inp.items.find((i) => i.id === 'ing_xanthan' && i.pct > 0.5)
  if (over('tack') && slimy) {
    add('less-slimy', 'Bớt nhớt', `${slimy.name} ${fmt(slimy.pct)}% cho cảm giác nhớt, kéo sợi.`,
      { [slimy.id]: 0.3, ing_sclerotium: round2(pct('ing_sclerotium') + 0.5) },
      [`${slimy.name} ${fmt(slimy.pct)}% → 0,3%`, `${name('ing_sclerotium')} +0,5% (gel mượt)`])
  }
  if (under('occlusion')) {
    const lo = band('occlusion')![0]
    const enough = (s: Sensory) => s.occlusion >= lo
    if (emulsion) {
      const k = dose((k) => ({ ing_shea: round2(pct('ing_shea') + 3 * k), ing_squalane: round2(pct('ing_squalane') + 2 * k) }), enough)
      add('add-occlusive', 'Giữ nước lại trên da', why('occlusion', 'Khoá ẩm'),
        { ing_shea: round2(pct('ing_shea') + 3 * k), ing_squalane: round2(pct('ing_squalane') + 2 * k) },
        [`Bơ shea +${fmt(3 * k)}%`, `Squalane +${fmt(2 * k)}%`, oil + 5 * k > 20 ? 'Tăng chất nhũ hoá vì tổng dầu vượt 20%' : 'Tổng dầu vẫn trong mức chất nhũ hoá gánh được'])
    } else if (!inp.contains_water) {
      const k = dose((k) => ({ ing_shea: round2(pct('ing_shea') + 5 * k) }), enough, 3)
      add('add-occlusive', 'Giữ nước lại trên da', why('occlusion', 'Khoá ẩm'), { ing_shea: round2(pct('ing_shea') + 5 * k) }, [`Bơ shea +${fmt(5 * k)}%`])
    } else {
      const k = dose((k) => ({ ing_dimethicone: round2(pct('ing_dimethicone') + 2 * k) }), enough, 3)
      add('add-occlusive', 'Giữ nước lại trên da', `${why('occlusion', 'Khoá ẩm')} Nền nước không dầu nên cần chất tạo màng.`,
        { ing_dimethicone: round2(pct('ing_dimethicone') + 2 * k) }, [`Dimethicone +${fmt(2 * k)}% (màng mượt, giảm mất nước)`])
    }
  }
  if (under('dryfast') && inp.contains_water && !has(inp, 'ing_dimethicone')) {
    add('dry-faster', 'Khô ráo nhanh hơn', why('dryfast', 'Khô ráo'), { ing_dimethicone: 1.5 }, ['Dimethicone +1,5% (màng mượt, giảm bóng và dính)'])
  }
  if (over('body') && inp.items.some((i) => i.id === 'ing_xanthan' && i.pct > 0.3)) {
    add('thinner', 'Loãng bớt', why('body', 'Độ đặc'), { ing_xanthan: 0.2 }, ['Gôm xanthan → 0,2%'])
  }

  // --- Sửa lỗi chức năng và các mục theo điều kiện ---
  const cs = allFindings(inp, ctx)
  const hit = (id: string) => cs.some((c) => c.id === id && c.level !== 'good')
  if (hit('antioxidant') || hit('cl-oxi') || cs.some((c) => c.sugg === 'antiox' && c.level !== 'good')) {
    add('antiox', 'Chống ôi dầu và giữ hoạt chất', 'Dầu không no và retinoid cần chất chống oxy hoá, nhất là ở khí hậu nóng.', { ing_tocopherol: round2(Math.max(0.3, pct('ing_tocopherol'))) }, ['Vitamin E (tocopherol) → 0,3%'])
  }
  if (hit('chelator')) add('chelator', 'Bảo quản bền hơn', 'Chất tạo phức giúp hệ bảo quản hiệu quả với nước có ion kim loại.', { ing_sodium_phytate: 0.1 }, ['Natri phytat +0,1%'])
  const em = cs.find((c) => c.id === 'emulsifier' && c.level !== 'good')
  if (em) {
    const e = inp.items.find((i) => hasFn(i, 'emulsifier'))
    const need = Math.max(2, round2(oil * 0.22))
    const id = e?.id ?? 'ing_olivate_blend'
    add('emulsifier', 'Nhũ tương ổn định', em.text, { [id]: need }, [`${name(id)} → ${fmt(need)}%`])
  }
  if (hit('age-occl') || hit('age-barrier')) {
    const lipid = emulsion || !inp.contains_water
    // Mục "Độ tuổi" chỉ hết khi khoá ẩm đạt 4/10, nên thêm squalane cho đủ ngay trong một lần bấm
    const edits = (k: number) => ({
      ing_panthenol: round2(Math.max(2, pct('ing_panthenol'))),
      ...(lipid ? {
        ing_ceramide_np: round2(Math.max(0.5, pct('ing_ceramide_np'))),
        ing_squalane: round2(pct('ing_squalane') + 2),
        ing_shea: round2(pct('ing_shea') + 3 * k),
      } : {}),
    })
    const k = lipid ? dose(edits, (s) => s.occlusion >= 4) : 1
    add('mature-barrier', 'Vá hàng rào cho da trưởng thành', `Da ${ageOf(ctx).label} tuổi cần lipid hàng rào và thành phần phục hồi.`,
      edits(k), ['Panthenol → 2%', ...(lipid ? ['Ceramide NP → 0,5% (pha dầu, đun tan)', 'Squalane +2%', `Bơ shea +${fmt(3 * k)}%`] : [])])
  }
  if (hit('age-strong')) {
    const drop = Object.fromEntries([...ACIDS, ...RETINOIDS].filter((id) => has(inp, id)).map((id) => [id, 0]))
    add('teen-safe', 'Đổi sang hoạt chất dịu cho tuổi teen', 'Bỏ axit mạnh và retinoid, thay bằng hoạt chất lành hơn nhưng vẫn hợp mụn, lỗ chân lông.',
      { ...drop, ing_niacinamide: round2(Math.max(4, pct('ing_niacinamide'))), ing_gluconolactone: round2(Math.max(2, pct('ing_gluconolactone'))) },
      [...Object.keys(drop).map((id) => `Bỏ ${name(id)}`), 'Niacinamide → 4%', 'Gluconolactone (PHA) → 2%'])
  }
  if (hit('hb-sun-acid') || hit('hb-sun-ox')) {
    add('sun-shield', 'Chống oxy hoá cho người ra nắng nhiều', 'Tia UV tạo gốc tự do; chất chống oxy hoá trong công thức giảm bớt tác hại đó.',
      { ing_tocopherol: round2(Math.max(0.5, pct('ing_tocopherol'))), ...(has(inp, 'ing_ascorbic_acid') ? { ing_ferulic_acid: 0.5 } : {}) },
      ['Vitamin E → 0,5%', ...(has(inp, 'ing_ascorbic_acid') ? ['Ferulic +0,5% (bền hoá vitamin C)'] : []), 'Dùng hoạt chất mạnh vào buổi tối'])
  }

  // --- Từ phần khả năng thấm ---
  const abs = absorption(inp, skinFactor(ctx))
  const tip = (id: string) => abs.actives.some((a) => a.tips.some((t) => t.sugg === id))
  if (tip('add-enhancer')) {
    add('add-enhancer', 'Giúp hoạt chất thấm tốt hơn', 'Hoạt chất ưa nước qua lớp sừng chậm; dung môi glycol mở đường cho chúng đi qua.',
      { ing_propanediol: round2(Math.max(4, pct('ing_propanediol'))) }, ['Propanediol → 4% (thay một phần nước)'])
  }
  if (tip('add-oil-carrier')) {
    add('add-oil-carrier', 'Hoà tan hoạt chất ưa dầu', 'Hoạt chất rất ưa dầu cần pha dầu để tan và phân tán đều, nếu không sẽ kết tinh.',
      { ing_cct: round2(pct('ing_cct') + 4) }, ['Triglyceride caprylic/capric +4%', 'Nếu nền là gel nước thì cần thêm chất nhũ hoá'])
  }
  if (tip('ha-mix')) {
    add('ha-mix', 'Hyaluronic hai kích thước', 'Phân tử lớn giữ nước trên bề mặt, phân tử nhỏ ngấm được vào lớp sừng.',
      { ing_hydrolyzed_hyaluronic_acid: round2(Math.max(0.1, pct('ing_hydrolyzed_hyaluronic_acid'))) }, ['Axit hyaluronic thuỷ phân +0,1%'])
  }
  if (tip('vitc-stable')) {
    add('vitc-stable', 'Giữ vitamin C lâu hỏng', 'Vitamin C dạng axit oxy hoá nhanh; ferulic và vitamin E kéo dài hoạt tính.',
      { ing_ferulic_acid: 0.5, ing_tocopherol: round2(Math.max(0.5, pct('ing_tocopherol'))) }, ['Ferulic +0,5%', 'Vitamin E → 0,5%', 'Chai tối, mẻ nhỏ, dùng trong 1 tháng'])
  }
  const lowPh = abs.actives.find((a) => a.tips.some((t) => t.sugg === 'lower-ph'))
  if (lowPh) {
    const pka = PERMEATION[lowPh.id]?.pka ?? 4
    // Khoảng pH đặt quanh pKa: đúng ở pKa thì một nửa hoạt chất ở dạng axit tự do, đủ để mục này thôi hiện ra sau khi áp dụng.
    // Đặt cao hơn pKa thì áp xong vẫn dưới ngưỡng, gợi ý hiện lại và bấm mãi không hết.
    const from = round2(pka - 0.25)
    const to = round2(pka + 0.25)
    add('lower-ph', 'Hạ pH để hoạt chất có tác dụng', `${lowPh.name} chỉ có tác dụng ở dạng axit tự do, hiện mới ${fmt((lowPh.freeAcid ?? 0) * 100)}%.`,
      {}, [`Đặt pH mục tiêu ${fmt(from)}–${fmt(to)} (quanh pKa ${fmt(round2(pka))}: một nửa ở dạng thấm được)`, 'Chỉnh bằng axit citric hoặc natri hydroxit loãng, đo lại sau khi làm', 'pH thấp rát hơn: thử trên vùng da nhỏ trước'],
      [from, to])
  }
  return out
}

/** Chuỗi f= cho /lab */
export const labParam = (items: { id: string; pct: number }[]) =>
  items.filter((i) => i.pct > 0).map((i) => `${i.id.replace(/^ing_/, '')}:${round2(i.pct)}`).join(',')

/** Tóm tắt một dòng cho phần đầu trang: bao nhiêu việc phải sửa, bao nhiêu đặc tính lệch */
export function summary(inp: OptInput, ctx: Ctx) {
  const f = allFindings(inp, ctx)
  const s = sensory(inp)
  const { bands } = bandsFor(ctx)
  const g = gaps(s, bands)
  const serious = f.filter((x) => x.level === 'serious').length
  const warning = f.filter((x) => x.level === 'warning').length
  const level: Level = serious ? 'serious' : warning || g.length ? 'warning' : 'good'
  const text = serious
    ? `${serious} việc phải sửa trước khi làm.`
    : warning || g.length
      ? `${warning ? `${warning} việc nên sửa` : ''}${warning && g.length ? ', ' : ''}${g.length ? `${g.length} đặc tính lệch khỏi điều kiện bạn chọn` : ''}.`
      : 'Đủ chức năng và khớp điều kiện bạn chọn.'
  return { level, text, serious, warning, gaps: g, habits: habitsOf(ctx).length }
}

/** Nối cấu trúc với kết cấu: nhóm vai trò nào đang quyết định đặc tính nào */
export function structureLinks(inp: OptInput): { label: string; text: string }[] {
  const st = structure(inp)
  const s = sensory(inp)
  const pct = (k: string) => st.groups.find((g) => g.key === k)?.pct ?? 0
  const out: { label: string; text: string }[] = []
  const num = (x: number) => fmt(Math.round(x * 10) / 10)
  if (pct('oil') > 0) out.push({ label: `Dầu, bơ, sáp ${fmt(pct('oil'))}%`, text: `làm nên độ nhờn ${num(s.greasy)}/10 và khoá ẩm ${num(s.occlusion)}/10.` })
  if (st.emul) {
    out.push({
      label: `Nhũ hoá ${fmt(st.emul.pct)}%`,
      text: `bằng ${fmt(st.emul.ratio)}% của ${fmt(st.emul.oilPct)}% pha dầu (bền khi 20–25%), đồng thời góp vào độ đặc ${num(s.body)}/10.`,
    })
  }
  if (pct('water') > 0) out.push({ label: `Nước ${fmt(pct('water'))}%`, text: `giúp dễ tán ${num(s.spread)}/10 và khô ráo ${num(s.dryfast)}/10.` })
  if (pct('humectant') > 0) out.push({ label: `Giữ ẩm ${fmt(pct('humectant'))}%`, text: `là phần chính của độ dính ${num(s.tack)}/10.` })
  if (pct('thickener') > 0) out.push({ label: `Làm đặc ${fmt(pct('thickener'))}%`, text: `kéo độ đặc lên ${num(s.body)}/10, quá tay thì nhớt và kéo sợi.` })
  if (pct('active') > 0) out.push({ label: `Hoạt chất ${fmt(pct('active'))}%`, text: 'phần mang tác dụng chính; khả năng thấm xem ở phần riêng.' })
  return out
}

// ---------------------------------------------------------------------------
// Áp dụng hết gợi ý trong một lần bấm
// ---------------------------------------------------------------------------
/** Kết quả của việc áp lần lượt mọi gợi ý: công thức cuối, pH mục tiêu mới, các bước đã làm */
export type PlanAll = {
  items: { id: string; pct: number }[]
  /** Khoảng pH mục tiêu mới, null nếu không gợi ý nào đụng tới pH */
  ph: [number, number] | null
  steps: { id: string; title: string; changes: string[] }[]
  before: Sensory
  after: Sensory
  /** Gợi ý còn lại sau khi đã áp hết mức: bình thường là 0 */
  left: number
}

const stateOf = (inp: OptInput) => `${inp.items.filter((i) => i.pct > 0).map((i) => `${i.id}:${round2(i.pct)}`).sort().join(',')}|${inp.ph?.join('-') ?? ''}`
const relist = (inp: OptInput, cat: Catalog, items: { id: string; pct: number }[]): OptInput => ({
  ...inp,
  items: items.map((i) => {
    const cur = inp.items.find((x) => x.id === i.id) ?? cat.get(i.id)
    return cur ? { ...cur, pct: i.pct } : { id: i.id, name: i.id, functions: [], phase_hint: null, typical_min: null, typical_max: null, pct: i.pct }
  }),
})

/**
 * Áp lần lượt mọi gợi ý cho tới khi không còn gợi ý nào: mỗi lần lấy gợi ý đầu danh sách, áp vào, rồi tính lại
 * cả danh sách trên công thức mới (gợi ý sau có thể đổi vì công thức đã khác). Dừng khi hết gợi ý, khi công thức
 * quay lại trạng thái đã gặp, hoặc khi chạm trần số bước.
 */
export function applyAll(inp: OptInput, ctx: Ctx, cat: Catalog, max = 12): PlanAll {
  const seen = new Set([stateOf(inp)])
  const steps: PlanAll['steps'] = []
  let cur = inp
  let phMoved = false
  for (let i = 0; i < max; i++) {
    const list = suggestions(cur, ctx, cat)
    if (!list.length) break
    const s = list[0]
    const next: OptInput = { ...relist(cur, cat, s.items), ph: s.ph ?? cur.ph }
    const key = stateOf(next)
    if (seen.has(key)) break
    seen.add(key)
    if (s.ph) phMoved = true
    steps.push({ id: s.id, title: s.title, changes: s.changes })
    cur = next
  }
  return {
    items: cur.items.map((i) => ({ id: i.id, pct: i.pct })),
    ph: phMoved ? cur.ph : null,
    steps, before: sensory(inp), after: sensory(cur),
    left: suggestions(cur, ctx, cat).length,
  }
}
