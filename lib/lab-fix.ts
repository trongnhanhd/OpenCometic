/**
 * Sửa công thức theo mục Cảnh báo và gợi ý, và theo tab Kỹ thuật & Bảo quản của Phòng pha chế.
 *
 * Không có câu trả lời viết sẵn cho từng lỗi: từ bảng thành phần đang có, máy thử lần lượt các cách đổi (giảm hay tăng một chất, giảm cả nhóm,
 * đổi pH, thêm, thay, bỏ chất), bù nước hoặc dầu nền cho đủ 100%, rồi chạy lại đúng các phép kiểm đang hiện trên trang. Cách nào bớt được lỗi
 * nặng nhất mà đổi ít nhất thì giữ, cứ thế cho tới khi không bớt được nữa. Nhờ vậy mọi cách sửa đưa ra đều đã được tính lại trên cả công thức,
 * không sửa chỗ này hỏng chỗ kia, và lỗi nào còn thì nói rõ là còn.
 *
 * Hàm thuần, chạy trong trình duyệt. Kiểm thử: scripts/check-lab-fix.mts
 */
import { CHELATOR_BY_ID } from './antioxidants.ts'
import { missingRoles } from './design.ts'
import { pickEmulsifiers, EMULSIFIERS, isFatty } from './emulsifiers.ts'
import { EO_BY_ID } from './essential-oils.ts'
import { BIG_HA, HUM_BY_ID } from './humectants.ts'
import { pairRatio, suggestPairs } from './hlb.ts'
import { isWaterBase } from './ingredients.ts'
import { buildWarnings, euLimit, mergeRows, phBands, profileFit, skinScores, type LabData, type Merged, type ProductType, type Severity, type Warning } from './lab.ts'
import { baseOf, tidy } from './lab-fill.ts'
import { checkSafety, legalWarnings, type BatchIngredient, type BatchLine } from './lab-batch.ts'
import { techCheck, type EmulsionCheck } from './lab-tech.ts'
import { batchToLab, bySeverity, toBatch, type LegalRules } from './lab-warnings.ts'
import { BUFFERS, bufferFor } from './ph-adjusters.ts'
import { NO_SKIN_SCORE } from './skin.ts'
import { ACTIVES, CONCERN_ACTIVES, judgeActive, type ProfileInput } from './skin-research.ts'
import { activeFrom, pickSurfactants, suppliedFor, SURFACTANT_BY_ID } from './surfactants.ts'
import { isElectrolyte, pickThickeners, THICKENER_BY_ID } from './thickeners.ts'
import { WAX_BY_ID, waxSwap } from './waxes.ts'

// ---------------------------------------------------------------------------
// Đầu vào, đầu ra
// ---------------------------------------------------------------------------
export type FixProblem = {
  rows: { id: string; pct: number }[]
  ph: number | null
  pt: ProductType
  category: string
  airborne: boolean
  profile: ProfileInput
  data: LabData
  /** null: chưa tải được giới hạn Việt Nam, ASEAN; khi đó chỉ xét EU như trang đang làm */
  rules: LegalRules | null
}

export const FIX_LEVELS = ['nhe', 'vua', 'ky'] as const
export type FixLevel = (typeof FIX_LEVELS)[number]
export const FIX_LABEL: Record<FixLevel, string> = { nhe: 'Nhẹ', vua: 'Vừa', ky: 'Kỹ' }
/** `only` nhận tên một lỗi, hoặc TECH_FIX: mọi việc cần xem lại ở tab Kỹ thuật & Bảo quản */
export const TECH_FIX = 'kt'
const isTech = (key: string) => key.startsWith('kt:')
/** Hai lời nhắc cùng nói về hệ bảo quản: sửa một thì phải xét cả hai, không thì đổi sang hệ khác vẫn yếu như cũ */
const KEEPING = /^kt:(weak|preservative)$/
/** Mỗi mức làm gì: sửa cả công thức, sửa riêng một lỗi, và sửa phần kỹ thuật */
export const FIX_HINT: Record<'all' | 'one' | 'tech', Record<FixLevel, string>> = {
  all: {
    nhe: 'Chỉ chỉnh lượng và pH vừa đủ. Lỗi nguy hiểm mới thêm hoặc bỏ chất.',
    vua: 'Đưa liều về giữa khoảng khuyên dùng, thêm hoặc thay chất khi cần.',
    ky: 'Làm cả phần gợi ý: liều hiệu quả, chất hỗ trợ vấn đề da.',
  },
  one: {
    nhe: 'Chỉnh vừa đủ để hết lỗi.',
    vua: 'Chỉnh về giữa khoảng khuyên dùng.',
    ky: 'Thay, thêm hoặc bỏ hẳn chất gây lỗi.',
  },
  tech: {
    nhe: 'Chỉ chỉnh lượng chất đang có. Thiếu hẳn bảo quản hoặc nhũ hoá mới thêm chất.',
    vua: 'Thêm chất hỗ trợ khi cần, đưa liều về giữa khoảng khuyên dùng.',
    ky: 'Thay hẳn hệ bảo quản hoặc nhũ hoá cho khớp công thức.',
  },
}
export const fixHint = (level: FixLevel, only?: string) => FIX_HINT[!only ? 'all' : only.startsWith(TECH_FIX) ? 'tech' : 'one'][level]
/** from null: chất mới thêm; to null: chất bị bỏ; fill: phần nước hoặc dầu nền bù cho đủ 100% */
export type FixChange = { id: string; name: string; from: number | null; to: number | null; fill?: true }
export type FixPlan = {
  level: FixLevel
  rows: { id: string; pct: number }[]
  ph: number | null
  changes: FixChange[]
  phChange: { from: number | null; to: number } | null
  /** Lỗi hết sau khi sửa, lỗi còn, và lỗi mới phát sinh (nếu có). Không tính các lời dặn khi pha */
  cleared: Warning[]
  left: Warning[]
  fresh: Warning[]
  /** Điểm hợp da trước và sau; null với tóc, môi */
  score: { from: number; to: number } | null
}

// ---------------------------------------------------------------------------
// Chất dùng để thêm hoặc thay, đều có trong thư viện và dễ mua
// ---------------------------------------------------------------------------
const PRESERVE: Record<string, number>[] = [
  { ing_phenoxyethanol: 0.9, ing_ehg: 0.1 },
  { ing_phenoxyethanol: 0.9 },
  { ing_phenoxyethanol: 0.8, ing_potassium_sorbate: 0.2 },
  { ing_sodium_benzoate: 0.4, ing_potassium_sorbate: 0.2 },
  { ing_benzyl_alcohol: 0.8, ing_dehydroacetic_acid: 0.2 },
]
const OILS = ['ing_squalane', 'ing_sunflower', 'ing_coco_caprylate', 'ing_cct', 'ing_jojoba']
const BUTTERS = ['ing_shea', 'ing_mango_butter', 'ing_squalane']
const HUMECTANTS = ['ing_glycerin', 'ing_betaine', 'ing_propanediol', 'ing_panthenol']
const PLANT_WAX = ['ing_candelilla_wax', 'ing_rice_bran_wax', 'ing_carnauba_wax']
/** Đệm dễ mua nhất; loại khác chỉ dùng khi hai loại này không hợp công thức */
const COMMON_BUFFER = ['ing_sodium_citrate', 'ing_sodium_lactate']
/** Chất làm đặc pha nước dễ mua, chịu muối và pH thấp */
const COMMON_THICK = ['ing_xanthan', 'ing_hec', 'ing_sclerotium']
const RARE_BUFFER = BUFFERS.map((b) => b.saltId).filter((id) => !COMMON_BUFFER.includes(id))
const CHELATE = ['ing_sodium_phytate', 'ing_disodium_edta']
/** Chất nhũ hoá dễ mua, hợp với kem tự làm; loại khác chỉ dùng khi các loại này không hợp công thức */
const COMMON_EMUL = ['ing_olivate_blend', 'ing_montanov68_blend', 'ing_glyceryl_stearate', 'ing_polysorbate20', 'ing_glyceryl_stearate_citrate']
/** Chất tăng hiệu lực bảo quản, thêm khi pha dầu giữ mất một phần chất bảo quản */
const BOOST: [string, number][] = [['ing_ehg', 0.2], ['ing_caprylyl_glycol', 0.5], ['ing_potassium_sorbate', 0.2]]
const POOL = [
  'ing_aqua', 'ing_tocopherol', 'ing_cetearyl_alcohol', 'ing_caprylyl_glycol', 'ing_citric_acid', 'ing_polyquaternium_7', 'ing_arginine',
  ...PRESERVE.flatMap(Object.keys), ...OILS, ...BUTTERS, ...HUMECTANTS, ...PLANT_WAX, ...CHELATE, ...BUFFERS.flatMap((b) => [b.saltId, b.acidId]),
]

// ---------------------------------------------------------------------------
// Tính lại một phương án
// ---------------------------------------------------------------------------
type State = { pct: Record<string, number>; ph: number | null }
type Judged = { warnings: Warning[]; score: number | null; missing: string[]; emulsion: EmulsionCheck | null }

/** Lỗi nặng hơn luôn được sửa trước; số đủ xa nhau để vài lỗi nhẹ không đổi được một lỗi nặng */
const WEIGHT: Record<Severity, number> = { critical: 400, serious: 100, warning: 20, info: 4 }
const r3 = (x: number) => Math.round(x * 1000) / 1000

/** `extra`: chất sẽ được thử thêm qua `judge` mà không nằm sẵn trong bảng (lib/formula-grow.ts) */
export function createFixer(p: FixProblem, extra: string[] = []) {
  const start: Record<string, number> = {}
  for (const r of p.rows) if (r.id && r.pct > 0) start[r.id] = r3((start[r.id] ?? 0) + r.pct)
  const all = new Map(p.data.ingredients.map((i) => [i.id, i]))
  for (const id of Object.keys(start)) if (!all.has(id)) delete start[id]

  // Chỉ giữ những nguyên liệu có thể dùng tới: phép kiểm chạy hàng nghìn lần nên không thể kéo theo cả thư viện
  const thick = pickThickeners({ phase: 'nước' }).map((x) => x.t.id)
  const wash = pickSurfactants({}).map((s) => s.id)
  const need = new Set([...Object.keys(start), ...extra, ...POOL, ...thick, ...wash, ...EMULSIFIERS.flatMap((e) => e.ids), ...Object.keys(p.data.hlb ?? {}), ...Object.keys(ACTIVES)])
  const byId = new Map([...need].flatMap((id) => { const i = all.get(id); return i && i.typical_max !== 0 ? [[id, i] as const] : i && start[id] ? [[id, i] as const] : [] }))
  const data: LabData = { ...p.data, ingredients: [...byId.values()], limits: p.data.limits.filter((l) => byId.has(l.ingredient_id)) }
  const lines = (s: State): BatchLine[] => Object.entries(s.pct).map(([id, pct]) => ({ ing: batchOf(id), pct }))
  const cache = new Map<string, BatchIngredient>()
  const batchOf = (id: string) => { let b = cache.get(id); if (!b) cache.set(id, b = toBatch(byId.get(id)!)); return b }
  const kind = { kind: p.pt, category: p.category, title: p.airborne ? 'xịt' : '' }

  const fnHas = (id: string, ...f: string[]) => byId.get(id)!.functions.some((x) => f.includes(x))
  const isWater = (id: string) => isWaterBase(byId.get(id)!)
  const isOil = (id: string) => byId.get(id)!.phase_hint === 'oil'
  const wet = (s: State) => Object.keys(s.pct).some(isWater)
  const emulsified = (s: State) => Object.keys(s.pct).some((id) => fnHas(id, 'emulsifier'))
  /** Thêm dầu vào gel nước mà không có chất nhũ hoá thì tách lớp, thêm chất tan trong nước vào dầu cũng vậy */
  const mixes = (s: State, id: string) => (isOil(id) ? !wet(s) || emulsified(s) : wet(s))

  const total = Object.values(start).reduce((s, x) => s + x, 0)
  const { anhydrous, filler } = baseOf(Object.entries(start).map(([id, pct]) => ({ id, pct })), byId)

  // Mức cao nhất được dùng: khoảng khuyên dùng và giới hạn pháp lý, lấy mức thấp hơn
  const caps = new Map<string, number>()
  const legalMax = (id: string) => {
    let m = caps.get(id)
    if (m === undefined) {
      m = p.rules
        ? Math.min(Infinity, ...legalWarnings([{ ing: batchOf(id), pct: 100 }], kind, p.rules).flatMap((w) => (w.code === 'over_limit' ? [w.maxPct ?? 0] : [])))
        : euLimit(data, id, p.pt)?.max ?? Infinity
      caps.set(id, m)
    }
    return m
  }
  const range = (id: string): [number, number] => {
    const i = byId.get(id)!, a = anhydrous && fnHas(id, 'emollient', 'butter') ? undefined : ACTIVES[id]
    const lo = a?.min ?? i.typical_min ?? 0
    const hi = Math.min(a?.max ?? i.typical_max ?? 100, HUM_BY_ID[id]?.solub ?? 100, EO_BY_ID[id]?.maxSkin ?? 100, legalMax(id))
    return [Math.min(lo, hi), hi]
  }

  const balance = (pct: Record<string, number>, ph: number | null): State | null => {
    const out: Record<string, number> = {}
    let sum = 0
    for (const [id, x] of Object.entries(pct)) if (id !== filler && x > 0) { out[id] = r3(x); sum += out[id] }
    const rest = r3(100 - sum)
    if (rest < 0 || (anhydrous && rest <= 0)) return null
    if (rest > 0) out[filler] = rest
    return { pct: out, ph }
  }

  const conflicts = (pct: Record<string, number>) => {
    const items = mergeRows(Object.entries(pct).map(([id, x]) => ({ key: id, id, pct: x })), data)
    return profileFit(items, skinScores(items, data, p.pt, null), data, p.profile)?.conflicts ?? []
  }
  const judge = (s: State): Judged => {
    const items: Merged[] = mergeRows(Object.entries(s.pct).map(([id, pct]) => ({ key: id, id, pct })), data)
    const scores = skinScores(items, data, p.pt, s.ph)
    const fit = profileFit(items, scores, data, p.profile)
    const own = buildWarnings({ items, data, pt: p.pt, ph: s.ph, profile: p.profile, fit, scores, legalChecked: !!p.rules })
    const ls = lines(s)
    const safety = p.rules ? checkSafety(ls, { ...kind, ph: s.ph }, p.rules) : []
    const tech = techCheck(items, data, p.pt, s.ph, safety.flatMap((w) => (w.code === 'weak_preservative' ? [w.message] : [])))
    return {
      warnings: [
        ...batchToLab(safety, (id) => byId.get(id)?.name_vi), ...own,
        ...tech.alerts.map((a): Warning => ({ key: a.key, severity: a.level === 'serious' ? 'critical' : 'warning', title: a.text, why: '', fix: a.fix })),
      ].sort(bySeverity),
      emulsion: tech.emulsion,
      score: NO_SKIN_SCORE.includes(p.category) ? null : fit?.score ?? null,
      missing: missingRoles(ls.map((l) => ({ id: l.ing.id, functions: l.ing.functions, phase: l.ing.phase_hint })), wet(s), p.pt).map((m) => m.fn),
    }
  }

  const base: State = { pct: start, ph: p.ph }
  const before = judge(base)
  const known = new Set(before.warnings.map((w) => w.key))

  type Aim = { level: FixLevel; only?: string }
  /** Đổi càng nhiều càng tốn: thà giảm một chất còn hơn bỏ nó, thà chỉnh còn hơn thay. Hoạt chất là lý do người ta làm công thức, nên chỉ bỏ khi lỗi thật nặng */
  const effort = (s: State, aim: Aim) => {
    let c = 0
    for (const id of new Set([...Object.keys(start), ...Object.keys(s.pct)])) {
      const a = start[id] ?? 0, b = s.pct[id] ?? 0
      if (a === b || id === filler) continue
      c += !a ? 3 + (ACTIVES[id] ? (ACTIVES[id].evidence === 'strong' ? 0 : 1.5) + ACTIVES[id].irritancy : 0) + (RARE_BUFFER.includes(id) || (fnHas(id, 'emulsifier') && !COMMON_EMUL.includes(id)) ? 2 : 0)
        : !b ? (ACTIVES[id] && !isOil(id) ? 40 : SURFACTANT_BY_ID[id] ? 24 : THICKENER_BY_ID[id] || fnHas(id, 'emulsifier') ? 9 : 6)
          // Sửa phần kỹ thuật thì pha dầu là thứ cần giữ: chỉ bớt dầu khi không còn cách nào khác, mức Nhẹ không bớt quá ba phần mười, mức nào cũng không quá nửa
          : aim.only && isTech(`${aim.only}:`) && b < a && isOil(id) && !fnHas(id, 'emulsifier') ? (b < a * (aim.level === 'nhe' ? 0.7 : 0.5) - 0.05 ? 1000 : 1 + 6 * Math.log(a / b))
            : 1 + 2 * Math.abs(Math.log(a / b))
    }
    if (s.ph !== p.ph) c += p.ph == null || s.ph == null ? 1 : 1 + 2 * Math.abs(s.ph - p.ph)
    return c
  }
  /** Lỗi đang nhắm sửa. Sửa cả công thức là sửa mục Cảnh báo và gợi ý; phần kỹ thuật có nút riêng ở tab của nó */
  const aimed = (w: Warning, { only }: Aim) => !w.advice && (!only ? !isTech(w.key) : only === TECH_FIX ? isTech(w.key) : w.key === only || (KEEPING.test(only) && KEEPING.test(w.key)))
  /** Lỗi phải tính tới khi thử: lỗi đang nhắm, và lỗi mới sinh ra ở bất kỳ mục nào */
  const counts = (w: Warning, aim: Aim) => !w.advice && (aimed(w, aim) || !known.has(w.key))
  const cost = (j: Judged, s: State, aim: Aim) => {
    // Mất hẳn một vai (nhũ hoá, làm đặc, tẩy rửa…) thì công thức không còn là sản phẩm ấy nữa
    let c = effort(s, aim) + j.missing.filter((f) => !before.missing.includes(f)).length * 150
    for (const w of j.warnings) {
      if (!counts(w, aim)) continue
      if (aim.only) c += aimed(w, aim) ? (w.severity === 'critical' || aim.only !== TECH_FIX ? 400 : 200) : WEIGHT[w.severity]
      else c += w.severity === 'info' && aim.level !== 'ky' ? 1 : WEIGHT[w.severity]
    }
    return c - (aim.only ? 0.02 : aim.level === 'ky' ? 0.3 : 0.1) * (j.score ?? 0)
  }

  // ---- các cách đổi thử
  const GROUPS: { ids: (s: State) => string[]; up?: boolean }[] = [
    { ids: (s) => Object.keys(s.pct).filter((id) => HUM_BY_ID[id] && id !== filler) },
    { ids: (s) => Object.keys(s.pct).filter((id) => BIG_HA.includes(id)) },
    { ids: (s) => (wet(s) ? Object.keys(s.pct).filter((id) => isOil(id) && fnHas(id, 'emollient', 'butter')) : []) },
    { ids: (s) => Object.keys(s.pct).filter((id) => EO_BY_ID[id]) },
    { ids: (s) => Object.keys(s.pct).filter((id) => SURFACTANT_BY_ID[id]) },
    { ids: (s) => Object.keys(s.pct).filter((id) => WAX_BY_ID[id] && id !== filler), up: true },
  ]
  /** Chất nhũ hoá tính theo HLB và lượng nhũ hoá cần cho pha dầu đang có */
  const emulsion = (s: State, j: Judged) => {
    const e = j.emulsion, main = Object.keys(s.pct).filter((id) => fnHas(id, 'emulsifier'))
    const calc = e ? main.filter((id) => !e.blend.nonHlb.some((x) => x.id === id)) : []
    const oil = Object.keys(s.pct).reduce((sum, id) => sum + (isOil(id) && !fnHas(id, 'emulsifier', 'active') ? s.pct[id] : 0), 0)
    return { main, calc, total: main.reduce((sum, id) => sum + s.pct[id], 0), need: Math.max(2, tidy(oil * 0.22)), target: e?.target ?? null, blend: e?.blend.value ?? null }
  }
  const hlbOf = (id: string) => data.hlb?.[id]?.hlb ?? null
  /** Chỉnh lượng chất nhũ hoá đang có: tăng cho đủ pha dầu, hoặc chia lại cặp cao thấp cho khớp HLB */
  function* tuneEmulsion(s: State, j: Judged, keys: string[]): Generator<State | null> {
    const { main, calc, total: sum, need, target } = emulsion(s, j)
    if (keys.includes('kt:emulsifier') && sum > 0) {
      const up = Object.fromEntries(main.map((id) => [id, tidy(inRange(id, s.pct[id] * need / sum))]))
      const reach = Object.values(up).reduce((a, b) => a + b, 0) / 0.2
      yield balance({ ...s.pct, ...up }, s.ph)
      // Tăng hết mức vẫn chưa đủ thì bớt cả dầu, bơ, sáp theo cùng tỷ lệ
      const fats = Object.keys(s.pct).filter((id) => isOil(id) && !fnHas(id, 'emulsifier', 'active'))
      const oil = fats.reduce((a, id) => a + s.pct[id], 0)
      if (oil > reach) yield balance({ ...s.pct, ...up, ...Object.fromEntries(fats.map((id) => [id, tidy(s.pct[id] * reach / oil)])) }, s.ph)
    }
    if (keys.includes('kt:hlb') && target != null) {
      const low = calc.filter((id) => hlbOf(id)! < target), high = calc.filter((id) => hlbOf(id)! > target)
      for (const a of low) for (const b of high) {
        const both = s.pct[a] + s.pct[b], part = pairRatio(target, hlbOf(a)!, hlbOf(b)!)
        if (part != null) yield balance({ ...s.pct, [a]: tidy(inRange(a, both * (1 - part))), [b]: tidy(inRange(b, both * part)) }, s.ph)
      }
    }
  }
  function* tune(s: State, just?: (id: string) => boolean): Generator<State | null> {
    for (const [id, x] of Object.entries(s.pct)) {
      if (id === filler || (just && !just(id))) continue
      const [lo, hi] = range(id)
      const marks = [hi, (lo + hi) / 2, lo, x * 0.75, x * 0.5, x * 0.25, ...(id === 'ing_glycerin' ? [10, 5] : id === 'ing_sodium_lactate' || id === 'ing_triethanolamine' ? [2.5] : id === 'ing_cocoa_butter' ? [20] : []), ...(EO_BY_ID[id]?.photo ? [EO_BY_ID[id].photo!] : [])]
      for (const m of new Set(marks.map((v, i) => (i === 0 ? r3(v) : tidy(v))))) {
        // Chỉ tăng khi đang dưới liều có tác dụng
        if (m <= 0 || m === x || (m > x && (x >= lo || !start[id])) || (m < x && m < Math.min(lo, x * 0.99))) continue
        yield balance({ ...s.pct, [id]: m }, s.ph)
      }
    }
    if (just) return
    for (const g of GROUPS) {
      const ids = g.ids(s)
      if (!ids.length) continue
      for (const k of [0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.35, ...(g.up ? [1.5, 2, 3] : [])])
        yield balance({ ...s.pct, ...Object.fromEntries(ids.map((id) => [id, tidy(s.pct[id] * k)])) }, s.ph)
    }
  }
  const phWorry = (j: Judged, aim: Aim) => j.warnings.some((w) => (isTech(w.key) ? counts(w, aim) && /^kt:(preservative|weak)/.test(w.key) : !w.advice) && (isTech(w.key) || /(^|:)ph|-ph|:ph-|pH/.test(w.key) || /pH \d/.test(w.title)))
  function* phs(s: State): Generator<State | null> {
    for (let ph = 3; ph <= 8.01; ph += 0.25) if (r3(ph) !== s.ph) yield { ...s, ph: r3(ph) }
  }
  const swap = (s: State, drop: string[], add: Record<string, number>) => {
    if (Object.keys(add).some((id) => !byId.has(id))) return null
    const next = { ...s.pct }
    for (const id of drop) delete next[id]
    for (const [id, x] of Object.entries(add)) next[id] = r3(Math.max(next[id] ?? 0, x))
    return balance(next, s.ph)
  }
  /** Chất làm đặc pha nước chịu được muối và pH của công thức, loại dễ mua trước */
  const sturdy = (ph: number | null) => {
    const list = pickThickeners({ ph, salty: true, phase: 'nước' }).map((x) => x.t).filter((t) => byId.has(t.id))
    const common = COMMON_THICK.flatMap((id) => list.find((t) => t.id === id) ?? [])
    return common.length ? common : list.slice(0, 3)
  }
  /** Thêm muối vào gel polymer là loãng gel: thử cả cách thêm muối kèm đổi luôn chất làm đặc */
  function* put(s: State, drop: string[], add: Record<string, number>): Generator<State | null> {
    const next = swap(s, drop, add)
    yield next
    if (!next || !Object.keys(add).some(isElectrolyte)) return
    const ok = sturdy(s.ph), weak = Object.keys(next.pct).filter((id) => THICKENER_BY_ID[id]?.phase === 'nước' && !ACTIVES[id] && !ok.some((t) => t.id === id))
    if (weak.length && judged(next).warnings.some((w) => w.key.startsWith('dac:'))) for (const t of ok) yield swap(next, weak, { [t.id]: tidy((t.min + t.max) / 2) })
  }
  const helperFor = (s: State, h: string) =>
    tidy(inRange(h, suppliedFor(h, Object.keys(s.pct).reduce((sum, id) => sum + (SURFACTANT_BY_ID[id]?.charge === 'anion' ? activeFrom(id, s.pct[id]) : 0), 0) / 2) ?? 5))
  const inRange = (id: string, x: number) => { const [lo, hi] = range(id); return Math.min(hi, Math.max(lo, x)) }
  function* remake(s: State, j: Judged, aim: Aim): Generator<State | null> {
    const { level, only } = aim
    const tech = !!only && isTech(`${only}:`), whole = tech && level === 'ky'
    const keys = j.warnings.filter((w) => (tech || isTech(w.key) ? counts(w, aim) : !w.advice)).map((w) => w.key)
    const any = (...xs: string[]) => keys.some((k) => xs.some((x) => k.startsWith(x)))
    const ids = Object.keys(s.pct)
    const guilty = new Set(keys.flatMap((k) => k.split(/[:,]/).filter((x) => x.startsWith('ing_'))))
    const salts = ids.filter(isElectrolyte)

    // Bảo quản: thêm khi thiếu, thay cả hệ khi hệ cũ hết tác dụng
    const kept = ids.filter((id) => fnHas(id, 'preservative'))
    if (any('kt:dau:') && (!whole || s.ph == null || s.ph > 5.5)) for (const [id, x] of BOOST) yield* put(s, [], { [id]: x })
    if (any('bao-quan', 'me:weak', 'me:not_listed', 'kt:preservative', 'kt:weak') || kept.some((id) => guilty.has(id))) {
      const old = kept
      // Mức Kỹ của phần kỹ thuật: đổi hẳn sang hệ khác, không vá hệ cũ
      for (const c of PRESERVE) if (!whole || !old.some((id) => id in c)) { yield* put(s, old, c); if (old.length && !whole) yield* put(s, [], c) }
      if (old.length && !whole) for (const [id, x] of [['ing_potassium_sorbate', 0.2], ['ing_caprylyl_glycol', 0.5]] as const) yield swap(s, [], { [id]: x })
    }
    // Dầu ôi, hoạt chất đổi màu, pH trôi
    if (any('oxy:')) { yield swap(s, [], { ing_tocopherol: 0.2 }); for (const id of CHELATE) if (s.ph == null || (s.ph >= CHELATOR_BY_ID[id].phMin && s.ph <= CHELATOR_BY_ID[id].phMax)) yield* put(s, [], { [id]: 0.1 }) }
    if (any('ph:thieu-dem', 'ph:dem-lech')) {
      const old = ids.filter((id) => BUFFERS.some((b) => b.saltId === id) && !fnHas(id, 'humectant'))
      const fits = (s.ph == null ? BUFFERS : bufferFor(s.ph)).filter((b) => byId.has(b.saltId))
      for (const b of fits) yield* put(s, any('ph:dem-lech') ? old : [], { [b.saltId]: inRange(b.saltId, b.min) })
      if (old.length) yield swap(s, old, {})
    }
    // Nhũ hoá
    if (any('kt:emulsifier', 'kt:hlb')) {
      const { main, calc, total: sum, need, target, blend } = emulsion(s, j)
      const amount = any('kt:emulsifier') || sum < need * 0.7 ? need : sum
      const fatty = (e: (typeof EMULSIFIERS)[number]): Record<string, number> => (e.fatty && !ids.some(isFatty) ? { ing_cetearyl_alcohol: tidy((e.fatty[0] + e.fatty[1]) / 2) } : {})
      const oil = ids.reduce((a, id) => a + (isOil(id) ? s.pct[id] : 0), 0)
      // Hệ phải mua đủ hai, ba chất rời thì bỏ qua: chỉ dùng loại bán sẵn thành một nguyên liệu
      const fits = pickEmulsifiers({ kind: 'dầu trong nước', ph: s.ph, salty: salts.length > 0, oil }).filter((e) => byId.has(e.ids[0]) && fnHas(e.ids[0], 'emulsifier') && (e.ids.length === 1 || /_blend$/.test(e.ids[0])))
      const common = fits.filter((e) => COMMON_EMUL.includes(e.ids[0]))
      for (const e of common.length ? common : fits.slice(0, 3)) {
        const id = e.ids[0], put = (drop: string[], x: number) => swap(s, drop, { [id]: tidy(inRange(id, Math.min(e.max, Math.max(e.min, x)))), ...fatty(e) })
        yield put(main, amount)
        if (calc.length && calc.length < main.length) yield put(calc, amount)
      }
      if (target != null && !whole) {
        const library = Object.keys(data.hlb ?? {}).filter((id) => byId.has(id) && fnHas(id, 'emulsifier')).map((id) => ({ id, name: id, info: data.hlb![id] }))
        // Giữ một chất đang có, thêm đúng một chất ở phía bên kia để kéo HLB về mức cần; tổng lượng nhũ hoá giữ nguyên, chỉ tăng khi còn ít
        if (calc.length === 1 && blend != null) for (const { id, info } of library) {
          const mine = calc[0], held = s.pct[mine]
          if (info.hlb == null || s.pct[id] || (info.hlb - target) * (blend - target) >= 0 || info.kind === 'lc' || info.kind === 'cationic') continue
          const more = tidy(inRange(id, held * (blend - target) / (target - info.hlb)))
          if (held + more <= need * 1.25) yield swap(s, [], { [id]: more })
          const part = (target - info.hlb) / (blend - info.hlb), sum = Math.max(held, any('kt:emulsifier') ? need : 0)
          yield balance({ ...s.pct, [mine]: tidy(inRange(mine, sum * part)), [id]: tidy(inRange(id, sum * (1 - part))) }, s.ph)
        }
        for (const pair of suggestPairs(target, Math.max(1, amount), library, ids, 4)) yield swap(s, calc, { [pair.low.id]: tidy(pair.low.pct), [pair.high.id]: tidy(pair.high.pct) })
      }
      // Đã có hệ nhũ hoá không tính theo HLB thì bỏ hẳn chất lệch HLB
      if (calc.length && calc.length < main.length && !whole) yield swap(s, calc, {})
    }
    if (any('kt:coemulsifier')) {
      for (const x of [1.5, 2]) yield swap(s, [], { ing_cetearyl_alcohol: x })
      for (const t of sturdy(s.ph)) yield swap(s, [], { [t.id]: Math.min(0.3, tidy((t.min + t.max) / 2)) })
    }
    if (any('nhu:fatty')) for (const x of [1.5, 2.5]) if (!ids.some(isFatty)) yield swap(s, [], { ing_cetearyl_alcohol: x })
    if (any('nhu:')) {
      const old = ids.filter((id) => EMULSIFIERS.some((e) => e.ids.includes(id)) && fnHas(id, 'emulsifier'))
      const oil = ids.reduce((sum, id) => sum + (isOil(id) ? s.pct[id] : 0), 0)
      for (const e of pickEmulsifiers({ kind: 'dầu trong nước', ph: s.ph, salty: salts.length > 0, oil, limit: 4 })) {
        const main = e.ids[0]
        if (byId.has(main)) yield swap(s, old, { [main]: tidy((e.min + e.max) / 2), ...(e.fatty && !ids.some(isFatty) && { ing_cetearyl_alcohol: tidy((e.fatty[0] + e.fatty[1]) / 2) }) })
      }
    }
    // Khoá ẩm, dầu dễ bít tắc
    if (any('am:thieu-khoa-am')) for (const x of [2, 3]) if (mixes(s, 'ing_squalane')) yield swap(s, [], { ing_squalane: x })
    for (const id of ids) {
      const ing = byId.get(id)!, x = s.pct[id]
      const worry = guilty.has(id) || any('ho-so', 'me:hazard') || (any('bit-tac', 'diem-da') && ing.comedogenic >= 3) || (any('dac:', 'ph:muoi') && !!THICKENER_BY_ID[id])
      if (!worry) continue
      const to = (list: string[], amount = x) => list.filter((k) => k !== id && !s.pct[k] && byId.has(k)).map((k) => swap(s, [id], { [k]: tidy(inRange(k, amount)) }))
      if (THICKENER_BY_ID[id]?.phase === 'nước') for (const t of sturdy(s.ph)) yield* to([t.id], (t.min + t.max) / 2)
      else if (WAX_BY_ID[id]) for (const k of PLANT_WAX) { const w = waxSwap(id, k, x); if (w && k !== id && byId.has(k)) yield swap(s, [id], { [k]: w.pct }) }
      else if (SURFACTANT_BY_ID[id]) for (const k of ['ing_coco_glucoside', 'ing_decyl_glucoside', 'ing_sodium_cocoyl_glutamate']) yield* to([k], suppliedFor(k, activeFrom(id, x)) ?? x)
      else if (fnHas(id, 'butter')) yield* to(BUTTERS)
      else if (isOil(id) && fnHas(id, 'emollient')) yield* to(OILS)
      else if (HUM_BY_ID[id] && !ACTIVES[id]) yield* to(HUMECTANTS)
      if (id === 'ing_hydrochloric_acid' || (guilty.size === 0 && any('ph:acid-manh') && fnHas(id, 'ph_adjuster'))) yield* to(['ing_citric_acid'])
      // Bỏ hẳn: chất tạo khung (nước, nhũ hoá, làm đặc, tẩy rửa, dầu nền) thì không, trừ khi còn chất khác cùng vai
      const banish = (only && level === 'ky') || !ACTIVES[id] || keys.some((k) => k.includes(id) && /^(loai|ky|ho-so|me:banned|me:hazard)/.test(k)) || any('ho-so') || legalMax(id) <= 0
      if (banish && !only?.startsWith('duoi:') && !isWater(id) && !(isOil(id) && fnHas(id, 'emollient', 'butter') && !EO_BY_ID[id] && !ACTIVES[id])) yield swap(s, [id], {})
    }
    // Trái hồ sơ da (hương liệu, gốc động vật, chất phải tránh…): bỏ hết các chất phạm cùng lúc, vì bỏ một chất thì điều trái vẫn còn. Sáp thì đổi sang sáp thực vật
    if (any('ho-so')) {
      const guiltyIds = ids.filter((id) => !isWater(id) && conflicts({ [id]: s.pct[id] }).length)
      const wax = guiltyIds.find((id) => WAX_BY_ID[id])
      yield swap(s, guiltyIds, {})
      if (wax) for (const k of PLANT_WAX) { const w = waxSwap(wax, k, s.pct[wax]); if (w && !guiltyIds.includes(k)) yield swap(s, guiltyIds, { [k]: w.pct }) }
    }
    if (any('dac:', 'rua:muoi', 'nhu:salt')) for (const id of salts) if (!ACTIVES[id]) yield swap(s, [id], {})
    if (any('ph:soda')) yield swap(s, ['ing_sodium_bicarbonate'], {})
    // Tẩy rửa: chất anion cần chất lưỡng tính, chất xả cation thì thay bằng polymer
    if (any('rua:thieu')) {
      for (const h of ['ing_capb', 'ing_sodium_cocoamphoacetate']) if (byId.has(h)) yield swap(s, [], { [h]: helperFor(s, h) })
    }
    if (any('rua:cation', 'nhu:cation')) {
      const cat = ids.filter((id) => /trimonium|btms/.test(id))
      if (cat.length && byId.has('ing_polyquaternium_7')) yield swap(s, cat, { ing_polyquaternium_7: 1 })
    }
    // Sản phẩm khan: sáp chịu nóng, giọt nước lọt vào
    if (any('sap:chay')) for (const k of ['ing_carnauba_wax', 'ing_rice_bran_wax']) for (const x of [1, 2, 3]) yield swap(s, [], { [k]: x })
    if (any('sap:nuoc')) {
      const water = ids.filter(isWater), oil = ids.filter((id) => isOil(id) && !WAX_BY_ID[id]).sort((a, b) => s.pct[b] - s.pct[a])[0]
      if (oil) { const next = { ...s.pct, [oil]: r3(s.pct[oil] + water.reduce((sum, id) => sum + s.pct[id], 0)) }; for (const id of water) delete next[id]; yield { pct: next, ph: s.ph } }
    }
    // Vấn đề da chưa có chất hỗ trợ
    if (level === 'ky')
      for (const k of keys) if (k.startsWith('van-de:'))
        for (const id of CONCERN_ACTIVES[k.slice(7)]?.ids ?? []) {
          const a = ACTIVES[id]
          if (!a || a.phase === 'none' || !byId.has(id) || s.pct[id] || !mixes(s, id)) continue
          const v = judgeActive(a, p.profile).status
          if (v !== 'excluded') yield swap(s, [], { [id]: v === 'caution' ? a.min : tidy((a.min + range(id)[1]) / 2) })
        }
  }

  const sign = (s: State) => `${s.ph}|${Object.entries(s.pct).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, x]) => `${id}${x}`).join()}`
  const seen = new Map<string, Judged>()
  const judged = (s: State) => { const k = sign(s); let j = seen.get(k); if (!j) seen.set(k, j = judge(s)); return j }
  const dangers = (j: Judged) => j.warnings.filter((w) => w.severity === 'critical' && !w.advice).length

  const climb = (from: State, aim: Aim): { s: State; j: Judged; c: number } => {
    let s = from, j = judged(s), c = cost(j, s, aim)
    for (let step = 0; step < 14; step++) {
      let best: { s: State; j: Judged; c: number } | null = null
      const consider = (next: State | null, needDanger = false) => {
        if (!next) return
        const nj = judged(next)
        if (needDanger && dangers(nj) >= dangers(j)) return
        const nc = cost(nj, next, aim)
        if (nc < (best?.c ?? c) - 0.05) best = { s: next, j: nj, c: nc }
      }
      const structural = aim.only && aim.level === 'ky'
      const found = () => !!best
      if (!structural) {
        for (const n of tune(s)) consider(n)
        const tech = j.warnings.filter((w) => isTech(w.key) && counts(w, aim)).map((w) => w.key)
        if (tech.length) for (const n of tuneEmulsion(s, j, tech)) consider(n)
        if (phWorry(j, aim) || (aim.level === 'ky' && s.ph == null)) for (const n of phs(s)) consider(n)
      }
      // Mức nhẹ chỉ thêm, bỏ chất khi đang có lỗi nguy hiểm; sửa riêng một lỗi thì lỗi ấy phải là lỗi nguy hiểm
      if (aim.level !== 'nhe' || !aim.only || before.warnings.some((w) => aimed(w, aim) && w.severity === 'critical'))
        for (const n of remake(s, j, aim)) consider(n, aim.level === 'nhe')
      // Mức Kỹ của phần kỹ thuật: không có hệ bảo quản nào khác hợp thì mới tăng liều hệ đang có
      if (structural && isTech(`${aim.only}:`) && !found()) for (const n of tune(s, (id) => fnHas(id, 'preservative'))) consider(n)
      if (!best) break
      ;({ s, j, c } = best as { s: State; j: Judged; c: number })
    }
    return { s, j, c }
  }

  /** Mức Vừa và Kỹ: chất nào ban đầu ngoài khoảng thì đưa về giữa khoảng thay vì dừng sát mép, miễn không sinh thêm lỗi */
  const settle = (r: { s: State; j: Judged; c: number }, aim: Aim) => {
    const pain = (j: Judged) => j.warnings.reduce((sum, w) => sum + (counts(w, aim) ? WEIGHT[w.severity] : 0), 0)
    let { s, j } = r
    for (const [id, x] of Object.entries(start)) {
      if (id === filler || !s.pct[id] || s.pct[id] === x) continue
      const [lo, hi] = range(id)
      if (x >= lo && x <= hi) continue
      const next = balance({ ...s.pct, [id]: tidy((lo + hi) / 2) }, s.ph)
      if (next && pain(judged(next)) <= pain(j)) { s = next; j = judged(next) }
    }
    // Chất lưỡng tính mới thêm đi theo lượng chất tẩy rửa vừa giảm: khoảng một nửa, tính theo hoạt chất
    const helper = Object.keys(s.pct).find((id) => !start[id] && SURFACTANT_BY_ID[id]?.charge === 'lưỡng tính')
    if (helper) { const next = balance({ ...s.pct, [helper]: helperFor(s, helper) }, s.ph); if (next && pain(judged(next)) <= pain(j)) { s = next; j = judged(next) } }
    if (s.ph != null && s.ph !== p.ph) {
      // Giữa khoảng pH mà mọi thứ vẫn yên, thay vì sát mép: pH hay trôi khi để lâu
      const ok = (ph: number) => pain(judged({ ...s, ph })) <= pain(j)
      let lo = s.ph, hi = s.ph
      while (lo - 0.25 >= 3 && ok(r3(lo - 0.25))) lo -= 0.25
      while (hi + 0.25 <= 8 && ok(r3(hi + 0.25))) hi += 0.25
      // Khoảng rộng thì chỉ lấy phần từ 4,5 trở lên, gần pH của da
      if (hi >= 5) lo = Math.max(lo, 4.5)
      s = { ...s, ph: Math.round((lo + hi) * 5) / 10 }
      if (pain(judged(s)) > pain(j)) s = { ...s, ph: r.s.ph }
      j = judged(s)
    }
    return { s, j }
  }

  const solve = (aim: Aim) => {
    const first = balance(start, p.ph) ?? balance(Object.fromEntries(Object.entries(start).map(([id, x]) => [id, Math.floor((x / total) * 100 * 99) / 9900 * 100])), p.ph) ?? base
    let best = climb(first, aim)
    // Còn vướng pH thì làm lại từ đầu ở khoảng pH mà mọi hoạt chất cùng chịu được: có khi phải đổi pH, hệ bảo quản và chất làm đặc cùng lúc mới hết lỗi
    const window = phBands(mergeRows(p.rows.map((r) => ({ key: r.id, ...r })), data)).window
    if (window && window[0] <= window[1] && !(aim.only && aim.level === 'ky') && best.j.warnings.some((w) => aimed(w, aim) && w.severity !== 'info') && phWorry(best.j, aim)) {
      const r = climb({ ...first, ph: Math.round((window[0] + window[1]) * 5) / 10 }, aim)
      if (r.c < best.c - 0.05) best = r
    }
    return aim.level === 'nhe' ? best : settle(best, aim)
  }

  const plan = (aim: Aim): FixPlan | null => {
    const { s, j } = solve(aim)
    const changes: FixChange[] = []
    for (const id of [...Object.keys(start), ...Object.keys(s.pct).filter((k) => !(k in start))]) {
      const from = start[id] ?? null, to = s.pct[id] ?? null
      if (from !== to) changes.push({ id, name: byId.get(id)!.name_vi, from, to, ...(id === filler && { fill: true as const }) })
    }
    const phChange = s.ph != null && s.ph !== p.ph ? { from: p.ph, to: s.ph } : null
    if (!changes.length && !phChange) return null
    // Chỉ kể lỗi của mục đang sửa, để con số khớp với danh sách người dùng đang nhìn; lỗi mới thì kể ở mọi mục
    const tech = !!aim.only && isTech(`${aim.only}:`)
    const mine = (w: Warning) => !w.advice && isTech(w.key) === tech
    const after = new Set(j.warnings.filter((w) => !w.advice).map((w) => w.key))
    const cleared = before.warnings.filter((w) => mine(w) && !after.has(w.key))
    if (!cleared.length || !cleared.some((w) => aimed(w, aim))) return null
    return {
      level: aim.level,
      rows: [...Object.keys(start).filter((id) => id in s.pct), ...Object.keys(s.pct).filter((id) => !(id in start))].map((id) => ({ id, pct: s.pct[id] })),
      ph: s.ph,
      // Phần bù đứng cuối: người xem cần thấy chất được sửa trước
      changes: changes.sort((a, b) => Number(!!a.fill) - Number(!!b.fill)),
      phChange, cleared,
      left: j.warnings.filter((w) => mine(w) && known.has(w.key)),
      fresh: j.warnings.filter((w) => !w.advice && !known.has(w.key)),
      score: before.score != null && j.score != null ? { from: before.score, to: j.score } : null,
    }
  }
  return { warnings: before.warnings.filter((w) => !isTech(w.key)), tech: before.warnings.filter((w) => isTech(w.key)), plan, evaluated: () => seen.size, score: before.score, missing: before.missing, judge }
}

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
/** Một câu nói rõ phải làm gì: "tăng Phenoxyethanol từ 0,4% lên 0,75%, thêm Kali sorbat 0,2%". Phần nước bù thì không kể */
export function describeFix(x: Pick<FixPlan, 'changes' | 'phChange'>): string {
  const vn = (v: number) => number.format(v)
  return [
    ...x.changes.filter((c) => !c.fill).map((c) => (c.from === null ? `thêm ${c.name} ${vn(c.to!)}%` : c.to === null ? `bỏ ${c.name}` : `${c.to > c.from ? 'tăng' : 'giảm'} ${c.name} từ ${vn(c.from)}% ${c.to > c.from ? 'lên' : 'xuống'} ${vn(c.to)}%`)),
    ...(x.phChange ? [x.phChange.from === null ? `đặt pH ${vn(x.phChange.to)}` : `${x.phChange.to > x.phChange.from ? 'nâng' : 'hạ'} pH từ ${vn(x.phChange.from)} ${x.phChange.to > x.phChange.from ? 'lên' : 'xuống'} ${vn(x.phChange.to)}`] : []),
  ].join(', ')
}

/** Các cách sửa theo ba mức; hai mức ra cùng một kết quả thì chỉ giữ mức nhẹ hơn. `only`: sửa riêng một lỗi, hoặc TECH_FIX */
export function planFixes(p: FixProblem, only?: string): FixPlan[] {
  const f = createFixer(p)
  const out: FixPlan[] = []
  const same = (a: FixPlan, b: FixPlan) => a.ph === b.ph && a.rows.length === b.rows.length && a.rows.every((r) => b.rows.some((q) => q.id === r.id && q.pct === r.pct))
  for (const level of FIX_LEVELS) {
    const x = f.plan({ level, only })
    if (x && !out.some((y) => same(x, y))) out.push(x)
  }
  // Cách nào sửa xong lại sinh lỗi mới thì bỏ, miễn còn cách khác sạch hơn
  const clean = out.filter((x) => !x.fresh.some((w) => w.severity !== 'info'))
  return clean.length ? clean : out
}
