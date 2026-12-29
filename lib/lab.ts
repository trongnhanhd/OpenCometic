/**
 * Phòng pha chế theo hồ sơ da: tính lại trên trình duyệt cùng cách chấm điểm của cơ sở dữ liệu
 * (skin_compat_core và profile_recipe_fit, migration 20261212010000 và 20261212020000) để người dùng
 * thấy điểm thay đổi ngay khi chỉnh tỷ lệ, kèm giải thích và cảnh báo theo hồ sơ.
 * Nếu đổi công thức chấm điểm trong SQL, phải đổi ở đây cho khớp (đã đối chiếu: 105 điểm của 22 công thức mẫu trùng khớp).
 */
import type { HlbInfo } from './hlb'
import { isWaterBase } from './ingredients.ts'
import { AVOID, CONCERN, label } from './labels.ts'
import { outOfRange, suggestLine } from './preservatives.ts'
import { isElectrolyte, thickenerIssues } from './thickeners.ts'
import { emulsifierIssues } from './emulsifiers.ts'
import { EO_BY_ID, allergensToLabel, eoIssues } from './essential-oils.ts'
import { oxidationIssues } from './antioxidants.ts'
import { humectantIssues } from './humectants.ts'
import { phIssues } from './ph-adjusters.ts'
import { waxIssues } from './waxes.ts'
import { SURFACTANT_BY_ID, cleanserIssues } from './surfactants.ts'
import { ACTIVES, CONCERN_ACTIVES, CONFLICTS, CONFLICT_FIX, conflictWhy, judgeActive, type Active, type ProfileInput } from './skin-research.ts'

export const SKIN_TYPES = ['dry', 'oily', 'combination', 'normal', 'sensitive'] as const
export type SkinType = (typeof SKIN_TYPES)[number]

export type LabTrait = { code: string; name_vi: string; ref_pct: number; rinse_off_full: boolean }
export type LabIngredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci: string
  functions: string[]
  allergens: string[]
  is_vegan: boolean
  phase_hint: string | null
  typical_min: number | null
  typical_max: number | null
  /** null: chưa khai báo, suy ra từ chức năng */
  traits: string[] | null
  full_pct: number | null
  comedogenic: number
  /** Chỉ số bít tắc có nguồn, chỉ ghi khi từ 3/5 */
  clog?: number
  /** Nguy cơ kích ứng từ 4/5 */
  harsh?: boolean
  /** Số công thức đang mở có dùng, chỉ ghi khi từ 1 */
  used?: number
}
export type LabLimit = { ingredient_id: string; product_type: 'all' | 'leave_on' | 'rinse_off'; max_pct: number; acid_factor: number; ref: string | null }
export type LabData = {
  traits: LabTrait[]
  weights: Record<string, Record<string, number>>
  concernTraits: Record<string, string[]>
  ingredients: LabIngredient[]
  limits: LabLimit[]
  /** Dữ liệu HLB và hệ số phân bố theo id nguyên liệu (bảng ingredient_hlb) */
  hlb?: Record<string, HlbInfo>
}
export type LabRow = { key: string; id: string; pct: number }
export type ProductType = 'leave_on' | 'rinse_off'

const round1 = (x: number) => Math.sign(x) * Math.round(Math.abs(x) * 10) / 10
const roundInt = (x: number) => Math.sign(x) * Math.round(Math.abs(x))
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/** Như skin_default_traits trong SQL */
export function defaultTraits(functions: string[], allergens: string[]) {
  const map: Record<string, string> = {
    humectant: 'humectant', emollient: 'light_emollient', butter: 'rich_emollient', wax: 'occlusive',
    fragrance: 'fragrance', exfoliant: 'exfoliant_acid', surfactant: 'mild_surfactant', antioxidant: 'antioxidant',
  }
  const out = new Set(functions.map((f) => map[f]).filter(Boolean))
  if (allergens.includes('fragrance')) out.add('fragrance')
  return [...out]
}
export const traitsOf = (i: LabIngredient) => i.traits ?? defaultTraits(i.functions, i.allergens)

export const skinVerdict = (s: number) => (s >= 80 ? 'Rất phù hợp' : s >= 65 ? 'Phù hợp' : s >= 50 ? 'Cân nhắc' : 'Không khuyến nghị')

export type Contribution = { code: string; label: string; names: string; pts: number }
export type TraitDose = { code: string; name_vi: string; dose: number; names: string }
export type SkinResult = { skin_type: SkinType; score: number; contributions: Contribution[] }
export type Merged = { ing: LabIngredient; pct: number }

/** Gộp các dòng trùng nguyên liệu, bỏ dòng 0% hoặc chưa chọn nguyên liệu */
export function mergeRows(rows: LabRow[], data: LabData): Merged[] {
  const byId = new Map(data.ingredients.map((i) => [i.id, i]))
  const m = new Map<string, Merged>()
  for (const r of rows) {
    const ing = byId.get(r.id)
    if (!ing || !(r.pct > 0)) continue
    const prev = m.get(r.id)
    if (prev) prev.pct += r.pct
    else m.set(r.id, { ing, pct: r.pct })
  }
  return [...m.values()].sort((a, b) => b.pct - a.pct)
}

/** Liều từng đặc tính (0–1), như CTE "tr" của skin_compat_core */
export function traitDoses(items: Merged[], data: LabData, pt: ProductType): TraitDose[] {
  const out: TraitDose[] = []
  for (const t of data.traits) {
    const carriers = items.filter((x) => traitsOf(x.ing).includes(t.code))
    if (!carriers.length) continue
    const factor = pt === 'rinse_off' && !t.rinse_off_full ? 0.35 : 1
    const dose = Math.min(1, carriers.reduce((s, x) => s + Math.min(1, x.pct / (x.ing.full_pct ?? t.ref_pct)) * factor, 0))
    out.push({ code: t.code, name_vi: t.name_vi, dose, names: carriers.map((x) => x.ing.name_vi).join(', ') })
  }
  return out.sort((a, b) => b.dose - a.dose)
}

const COMEDO_FACTOR: Record<SkinType, number> = { oily: 1, combination: 0.7, normal: 0.3, sensitive: 0.2, dry: 0 }
const LOW_PH_PENALTY: Record<SkinType, number> = { sensitive: -10, dry: -4, oily: 0, combination: 0, normal: 0 }

export function comedoLoad(items: Merged[]) {
  const hits = items.filter((x) => x.ing.comedogenic >= 3)
  return { load: hits.reduce((s, x) => s + x.pct * (x.ing.comedogenic - 2), 0), names: hits.map((x) => x.ing.name_vi).join(', ') }
}

/** Điểm 5 loại da, như skin_compat_core */
export function skinScores(items: Merged[], data: LabData, pt: ProductType, ph: number | null): SkinResult[] {
  if (!items.length) return []
  const doses = traitDoses(items, data, pt)
  const co = comedoLoad(items)
  return SKIN_TYPES.map((st) => {
    const c: Contribution[] = []
    for (const d of doses) {
      const w = data.weights[d.code]?.[st]
      if (w == null) continue
      c.push({ code: d.code, label: d.name_vi, names: d.names, pts: round1(w * d.dose) })
    }
    if (co.load > 0 && pt === 'leave_on')
      c.push({ code: 'comedogenic', label: 'Dầu, bơ dễ gây bít tắc lỗ chân lông', names: co.names, pts: -round1(Math.min(20, co.load * 0.8) * COMEDO_FACTOR[st]) })
    if (pt === 'leave_on' && ph != null && ph < 4)
      c.push({ code: 'low_ph', label: 'pH thấp (dưới 4)', names: '', pts: LOW_PH_PENALTY[st] })
    const sum = c.reduce((s, x) => s + x.pts, 0)
    return { skin_type: st, score: clamp(roundInt(60 + sum), 5, 98), contributions: c.filter((x) => x.pts !== 0).sort((a, b) => b.pts - a.pts) }
  })
}

const allergyTerms = (s: string | null) =>
  (s ?? '').toLowerCase().split(/[,;\n]+/).map((t) => t.trim()).filter((t) => t.length >= 3)

export type ProfileFit = {
  score: number
  skinScore: number
  sensScore: number
  blend: string
  matched: string[]
  bonus: number
  conflicts: string[]
}

/** Điểm hợp hồ sơ, như profile_recipe_fit */
const hasAvoid = (i: LabIngredient, code: string) => {
  const a = AVOID[code]
  return a.codes.some((c) => i.allergens.includes(c) || traitsOf(i).includes(c))
    || (!!a.byName && `${i.name_vi} ${i.name_en ?? ''} ${i.inci}`.toLowerCase().includes(code))
}

export function profileFit(items: Merged[], scores: SkinResult[], data: LabData, p: ProfileInput): ProfileFit | null {
  const main = scores.find((s) => s.skin_type === p.skin_type)
  const sens = scores.find((s) => s.skin_type === 'sensitive')
  if (!main || !sens) return null
  const traits = new Set(items.flatMap((x) => traitsOf(x.ing)))
  const terms = allergyTerms(p.allergies)
  const hits = items
    .filter((x) => terms.some((t) => x.ing.name_vi.toLowerCase().includes(t) || x.ing.inci.toLowerCase().includes(t)
      || (x.ing.name_en ?? '').toLowerCase().includes(t) || x.ing.allergens.includes(t)))
    .map((x) => x.ing.name_vi)
  const matched = Object.entries(data.concernTraits)
    .filter(([c, ts]) => p.concerns.includes(c) && ts.some((t) => traits.has(t)))
    .map(([c]) => c)
    .sort()
  const conflicts: string[] = []
  if (p.preferences.includes('fragrance_free') && (traits.has('fragrance') || traits.has('essential_oil')))
    conflicts.push('Có hương liệu hoặc tinh dầu, trái với ưu tiên không hương liệu của bạn')
  else if (p.preferences.includes('essential_oil_free') && traits.has('essential_oil'))
    conflicts.push('Có tinh dầu, trái với ưu tiên không tinh dầu của bạn')
  if (p.preferences.includes('vegan') && items.some((x) => !x.ing.is_vegan)) conflicts.push('Có nguyên liệu không thuần chay')
  if (p.preferences.includes('no_nut_oils') && items.some((x) => x.ing.allergens.includes('tree_nut')))
    conflicts.push('Có dầu từ hạt cây, trái với ưu tiên không dầu hạt')
  if (p.pregnant_or_nursing && traits.has('retinoid')) conflicts.push('Có retinoid, không nên dùng khi đang mang thai hoặc cho con bú')
  if (hits.length) conflicts.push(`Có thành phần trùng với dị ứng bạn đã ghi: ${hits.join(', ')}`)
  // Chất cần tránh đã chọn; ba ưu tiên ở trên đã có câu riêng
  const covered = new Set(p.preferences.flatMap((x) => (x === 'fragrance_free' || x === 'essential_oil_free' ? ['fragrance', 'essential_oil'] : x === 'no_nut_oils' ? ['tree_nut'] : [])))
  const avoided = (p.avoid_ingredients ?? []).filter((c) => AVOID[c] && !covered.has(c) && items.some((x) => hasAvoid(x.ing, c)))
  if (avoided.length) conflicts.push(`Có chất bạn cần tránh: ${avoided.map((c) => AVOID[c].label.toLowerCase()).join(', ')}`)

  const blended = p.sensitivity === 'high' ? 0.6 * main.score + 0.4 * sens.score : p.sensitivity === 'medium' ? 0.8 * main.score + 0.2 * sens.score : main.score
  const blend = p.sensitivity === 'high' ? '60% điểm loại da + 40% điểm da nhạy cảm' : p.sensitivity === 'medium' ? '80% điểm loại da + 20% điểm da nhạy cảm' : 'điểm loại da'
  const bonus = Math.min(12, 4 * matched.length)
  let score = Math.min(98, roundInt(blended) + bonus)
  if (conflicts.length) score = Math.min(score, 40)
  return { score, skinScore: main.score, sensScore: sens.score, blend, matched, bonus, conflicts }
}

// ---------------------------------------------------------------------------
// Hoạt chất, pH, giới hạn pháp lý
// ---------------------------------------------------------------------------
export type ActiveDose = { active: Active; pct: number; limit: number | null; limitRef: string | null; status: 'below' | 'in' | 'above' | 'over_limit' }

/** Giới hạn EU chặt nhất (theo % nguyên liệu) cho loại sản phẩm */
export function euLimit(data: LabData, id: string, pt: ProductType) {
  const c = data.limits
    .filter((l) => l.ingredient_id === id && (l.product_type === 'all' || l.product_type === pt))
    .map((l) => ({ max: Math.round((l.max_pct / l.acid_factor) * 1000) / 1000, ref: l.ref }))
    .sort((a, b) => a.max - b.max)
  return c[0] ?? null
}

export function activeDoses(items: Merged[], data: LabData, pt: ProductType): ActiveDose[] {
  return items
    .filter((x) => ACTIVES[x.ing.id])
    .map((x) => {
      const a = ACTIVES[x.ing.id]
      const lim = euLimit(data, x.ing.id, pt)
      const status = lim && x.pct > lim.max ? 'over_limit' : x.pct < a.min ? 'below' : x.pct > a.max ? 'above' : 'in'
      return { active: a, pct: x.pct, limit: lim?.max ?? null, limitRef: lim?.ref ?? null, status }
    })
}

export type PhBand = { active: Active; lo: number; hi: number }
export function phBands(items: Merged[]): { bands: PhBand[]; window: [number, number] | null } {
  const bands = items
    .map((x) => ACTIVES[x.ing.id])
    .filter((a): a is Active => !!a && (a.phMin != null || a.phMax != null))
    .map((a) => ({ active: a, lo: a.phMin ?? 3, hi: a.phMax ?? 7 }))
  if (!bands.length) return { bands, window: null }
  const lo = Math.max(...bands.map((b) => b.lo))
  const hi = Math.min(...bands.map((b) => b.hi))
  return { bands, window: lo <= hi ? [lo, hi] : null }
}

// ---------------------------------------------------------------------------
// Thành phần theo nhóm chức năng
// ---------------------------------------------------------------------------
export type GroupCode = 'base' | 'humectant' | 'oil' | 'structure' | 'active' | 'preserve' | 'other'

export function groupOf(i: LabIngredient): GroupCode {
  const f = i.functions
  if (isWaterBase(i)) return 'base'
  if (f.some((x) => x === 'preservative' || x === 'preservative_booster' || x === 'ph_adjuster') && !ACTIVES[i.id]) return 'preserve'
  if (ACTIVES[i.id] && !f.includes('humectant') && !f.includes('emollient') && !f.includes('butter')) return 'active'
  if (f.some((x) => x === 'emulsifier' || x === 'co_emulsifier' || x === 'thickener' || x === 'wax')) return 'structure'
  if (f.includes('humectant')) return 'humectant'
  if (f.some((x) => x === 'emollient' || x === 'butter')) return 'oil'
  if (f.some((x) => x === 'active' || x === 'exfoliant' || x === 'botanical_extract' || x === 'antioxidant')) return 'active'
  return 'other'
}

// ---------------------------------------------------------------------------
// Cảnh báo
// ---------------------------------------------------------------------------
export type Severity = 'critical' | 'serious' | 'warning' | 'info'
export type Warning = {
  /** Tên cố định của lỗi, không đổi theo con số trong lời: để biết sửa xong lỗi đó còn hay hết (lib/lab-fix.ts) */
  key: string
  severity: Severity; title: string; why: string; fix?: string; add?: { id: string; pct: number }
  /** Lời dặn khi pha hoặc khi ghi nhãn: đổi bảng thành phần không làm hết được */
  advice?: true
}
export const SEVERITY_LABEL: Record<Severity, string> = { critical: 'Nguy hiểm', serious: 'Nên sửa', warning: 'Cảnh báo', info: 'Gợi ý' }
export const SEV_ORDER: Severity[] = ['critical', 'serious', 'warning', 'info']

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (x: number) => number.format(x)

export function buildWarnings(opts: {
  items: Merged[]
  data: LabData
  pt: ProductType
  ph: number | null
  profile: ProfileInput
  fit: ProfileFit | null
  scores: SkinResult[]
  /** giới hạn pháp lý đã được kiểm riêng cho Việt Nam, ASEAN và EU: không báo lại mức EU */
  legalChecked?: boolean
}): Warning[] {
  const { items, data, pt, ph, profile: p, fit, scores } = opts
  const w: Warning[] = []
  if (!items.length) return w
  const total = items.reduce((s, x) => s + x.pct, 0)
  const ids = new Set(items.map((x) => x.ing.id))

  if (Math.abs(total - 100) > 0.05)
    w.push({
      key: 'tong',
      severity: 'serious',
      title: `Tổng tỷ lệ là ${vn(total)}%, ${total < 100 ? 'chưa đủ' : 'vượt quá'} 100%`,
      why: 'Điểm và liều được tính theo % trong thành phẩm; tổng khác 100% làm sai mọi con số.',
      fix: total < 100 ? `Thêm ${vn(100 - total)}% nước cất hoặc tăng pha nền.` : `Bớt ${vn(total - 100)}%, thường là giảm nước cất.`,
    })

  // Bảo quản
  const hasWater = items.some((x) => isWaterBase(x.ing))
  const preservatives = items.filter((x) => x.ing.functions.includes('preservative'))
  if (hasWater && !preservatives.length)
    w.push({
      key: 'bao-quan',
      severity: 'critical',
      title: 'Có nước nhưng chưa có chất bảo quản',
      why: 'Sản phẩm chứa nước là môi trường cho vi khuẩn, nấm mốc phát triển chỉ sau vài ngày, kể cả khi bảo quản lạnh.',
      fix: suggestLine(ph),
      // nút thêm nhanh chỉ hiện khi phenoxyethanol còn tác dụng ở pH này
      add: outOfRange('ing_phenoxyethanol', ph) ? undefined : { id: 'ing_phenoxyethanol', pct: 0.9 },
    })

  // Chất bảo quản có mặt nhưng pH công thức đã vượt khoảng làm việc của nó
  for (const x of preservatives) {
    const max = outOfRange(x.ing.id, ph)
    if (max == null) continue
    w.push({
      key: `bao-quan-ph:${x.ing.id}`,
      severity: 'serious',
      title: `${x.ing.name_vi} không còn tác dụng ở pH ${vn(ph!)}`,
      why: `Chất này chỉ bảo vệ được tới khoảng pH ${vn(max)}. Trên mức đó nó vẫn nằm trên nhãn nhưng gần như không hãm được vi sinh nữa.`,
      fix: `Hạ pH xuống dưới ${vn(max)}, hoặc đổi sang hệ hợp pH này. ${suggestLine(ph)}`,
    })
  }

  // Chất làm đặc: pH ngoài khoảng gel đứng được, hoặc gel nhạy điện giải gặp muối
  const salts = items.filter((x) => isElectrolyte(x.ing.id)).map((x) => x.ing.id)
  for (const issue of thickenerIssues(items.map((x) => x.ing.id), { ph, salts }))
    w.push({ key: `dac:${issue.id}:${issue.title.includes('loãng') ? 'muoi' : 'ph'}`, severity: 'warning', title: issue.title, why: issue.why, fix: issue.fix })

  // Chất tẩy rửa: kỵ chất xả cation, pH ngoài khoảng chất còn nguyên vẹn, tổng hoạt chất quá mạnh
  const washRows = items.filter((x) => SURFACTANT_BY_ID[x.ing.id]).map((x) => ({ id: x.ing.id, pct: x.pct }))
  if (washRows.length) {
    const sev: Record<string, Severity> = { cation: 'serious', manh: 'warning', 'thieu-luong-tinh': 'warning' }
    for (const issue of cleanserIssues(washRows, { ph, salts, others: items.map((x) => x.ing.id) }))
      w.push({ key: `rua:${issue.id}`, severity: sev[issue.id] ?? (issue.id.startsWith('ph-') ? 'warning' : 'info'), title: issue.title, why: issue.why, fix: issue.fix })
  }

  // Hệ nhũ hoá: thiếu cồn béo, pH ngoài khoảng hệ làm việc, kỵ điện giải, pha dầu vượt sức hệ
  const oilPct = items.filter((x) => x.ing.phase_hint === 'oil').reduce((s, x) => s + x.pct, 0)
  for (const issue of emulsifierIssues(items.map((x) => x.ing.id), { ph, salts, oilPct: oilPct || null }))
    w.push({ key: `nhu:${issue.id}`, severity: issue.id.startsWith('fatty-') || issue.id.startsWith('cation-') ? 'serious' : 'warning', title: issue.title, why: issue.why, fix: issue.fix })

  // Tinh dầu: vượt mức trên da, quang độc trong sản phẩm bôi lưu, tổng tinh dầu quá cao
  const eoRows = items.filter((x) => EO_BY_ID[x.ing.id]).map((x) => ({ id: x.ing.id, pct: x.pct }))
  if (eoRows.length) {
    const use = pt === 'rinse_off' ? ('rửa trôi' as const) : ('bôi lưu' as const)
    for (const issue of eoIssues(eoRows, { use }))
      w.push({ key: `tinh-dau:${issue.id}`, severity: issue.id.startsWith('photo-') ? 'serious' : 'warning', title: issue.title, why: issue.why, fix: issue.fix })
    const label = allergensToLabel(eoRows, use)
    if (label.length)
      w.push({
        key: 'nhan-di-ung',
        advice: true,
        severity: 'info',
        title: `Nhãn phải ghi riêng ${label.length} chất gây dị ứng`,
        why: `Tinh dầu trong công thức mang theo ${label.map((l) => `${l.name} ${l.pct.toLocaleString('vi-VN', { maximumFractionDigits: 4 })}%`).join(', ')}. Quy định EU buộc ghi riêng từng chất khi vượt ${use === 'bôi lưu' ? '0,001%' : '0,01%'}, và nhiều nước khác cũng theo cách này.`,
        fix: 'Thêm các tên đó vào cuối danh sách thành phần, sau chữ Parfum hoặc sau tên tinh dầu.',
      })
  }

  // Chống oxy hoá: dầu mau ôi thiếu chất giữ dầu, hoạt chất dễ đổi màu thiếu chất chelat
  // Khoảng liều của từng chất đã được khối giới hạn bên dưới lo, nên ở đây bỏ các nhận xét về liều
  for (const issue of oxidationIssues(items.map((x) => ({ id: x.ing.id, pct: x.pct })), { oilPct }))
    if (!issue.id.startsWith('lieu-'))
      w.push({ key: `oxy:${issue.id}`, severity: issue.id === 'nham-acetat' ? 'info' : 'warning', title: issue.title, why: issue.why, fix: issue.fix })

  // Chất giữ ẩm: dồn quá nhiều thành bết, vượt giới hạn tan, lệch pH, giữ ẩm mà không có gì khoá ẩm
  const humRows = humectantIssues(items.map((x) => ({ id: x.ing.id, pct: x.pct })), {
    ph,
    use: pt === 'rinse_off' ? 'rửa trôi' : 'bôi lưu',
    oilPct,
  })
  for (const issue of humRows)
    w.push({
      key: `am:${issue.id}`,
      // Gel nước không có chất nhũ hoá thì không thêm dầu được: chỉ còn cách bôi kem khoá ẩm lên trên
      ...((issue.id === 'cho-vao-nguoi' || (issue.id === 'thieu-khoa-am' && !items.some((x) => x.ing.functions.includes('emulsifier')))) && { advice: true }),
      severity: issue.id === 'cho-vao-nguoi' || issue.id === 'thieu-khoa-am' ? 'info' : 'warning',
      title: issue.title,
      why: issue.why,
      fix: issue.fix,
    })

  // Chỉnh pH: thiếu hệ đệm, cặp đệm ngoài khoảng làm việc, vượt giới hạn pháp lý, muối đệm phá gel
  for (const issue of phIssues(items.map((x) => ({ id: x.ing.id, pct: x.pct })), {
    ph,
    use: pt === 'rinse_off' ? 'rửa trôi' : 'bôi lưu',
  }))
    w.push({
      key: `ph:${issue.id}`,
      severity: issue.id === 'tea-qua-lieu' || issue.id === 'kiem-qua-cao' ? 'serious' : issue.id === 'acid-manh' ? 'info' : 'warning',
      title: issue.title,
      why: issue.why,
      fix: issue.fix,
    })

  // Sáp và bơ: son quá cứng hay quá mềm, sáp chảy trong túi, bơ kết hạt, nước lọt vào sản phẩm khan
  const waterPct = items.filter((x) => isWaterBase(x.ing)).reduce((s, x) => s + x.pct, 0)
  for (const issue of waxIssues(items.map((x) => ({ id: x.ing.id, pct: x.pct })), {
    waterPct,
    hasEmulsifier: items.some((x) => (x.ing.functions ?? []).includes('emulsifier')),
  }))
    w.push({
      key: `sap:${issue.id}`,
      ...((issue.id === 'dun-du-nong' || issue.id === 'bo-ket-hat') && { advice: true }),
      severity: issue.id === 'nuoc-trong-khan' ? 'serious' : issue.id === 'dun-du-nong' ? 'info' : 'warning',
      title: issue.title,
      why: issue.why,
      fix: issue.fix,
    })

  // Giới hạn pháp lý EU và khoảng dùng thông thường
  for (const x of items) {
    const lim = euLimit(data, x.ing.id, pt)
    if (lim && x.pct > lim.max) {
      if (!opts.legalChecked) w.push({
        key: `eu:${x.ing.id}`,
        severity: 'critical',
        title: `${x.ing.name_vi} vượt giới hạn EU (${vn(x.pct)}% > ${vn(lim.max)}%)`,
        why: `Quy định EU 1223/2009${lim.ref ? `, ${lim.ref}` : ''} cho ${pt === 'leave_on' ? 'sản phẩm lưu trên da' : 'sản phẩm rửa trôi'}. Vượt giới hạn không làm tăng hiệu quả mà tăng nguy cơ kích ứng, mẫn cảm.`,
        fix: `Giảm xuống tối đa ${vn(lim.max)}%.`,
      })
    } else if (!ACTIVES[x.ing.id] && x.ing.typical_max != null && x.pct > x.ing.typical_max * 1.001 && !isWaterBase(x.ing))
      w.push({
        key: `lieu:${x.ing.id}`,
        severity: 'warning',
        title: `${x.ing.name_vi} cao hơn mức dùng thông thường (${vn(x.pct)}%, thường ${vn(x.ing.typical_min ?? 0)}–${vn(x.ing.typical_max)}%)`,
        why: 'Ngoài khoảng dùng phổ biến, kết cấu và độ ổn định có thể thay đổi, hoặc gây nhờn, dính, châm chích.',
        fix: `Thử giảm về ${vn(x.ing.typical_max)}%.`,
      })
  }

  // Hoạt chất theo hồ sơ
  for (const d of activeDoses(items, data, pt)) {
    const j = judgeActive(d.active, p)
    if (j.status === 'excluded')
      w.push({ key: `loai:${d.active.id}`, severity: 'critical', title: `${d.active.name} không hợp hồ sơ này`, why: j.reason!, fix: 'Bỏ hoạt chất này, hoặc dùng hồ sơ khác nếu sản phẩm dành cho người khác.' })
    else if (j.status === 'caution')
      w.push({ key: `than-trong:${d.active.id}`, ...(d.pct <= d.active.min && { advice: true }), severity: 'warning', title: `Thận trọng với ${d.active.name}`, why: j.reason! + (d.active.caution ? `. ${d.active.caution}` : ''), fix: d.pct > d.active.min ? `Bắt đầu ở ${vn(d.active.min)}%.` : undefined })
    // Vitamin E từ 0,1% đã đủ giữ dầu khỏi ôi, là lý do nó có mặt trong phần lớn công thức
    if (d.status === 'below' && !(d.active.id === 'ing_tocopherol' && d.pct >= 0.1))
      w.push({ key: `duoi:${d.active.id}`, severity: 'info', title: `${d.active.name} dưới mức hiệu quả (${vn(d.pct)}% < ${vn(d.active.min)}%)`, why: d.active.how, fix: `Nâng lên ${vn(d.active.min)}–${vn(d.active.max)}% nếu muốn thấy tác dụng.` })
    // Chất dịu, không có lời dặn riêng (rau má, nha đam, đất sét) mà còn trong mức dùng thường của thư viện thì chỉ là nhiều hơn mức đã có bằng chứng, không phải lỗi
    const usual = items.find((x) => x.ing.id === d.active.id)?.ing.typical_max ?? 0
    const gentle = !d.active.irritancy && !d.active.caution && d.pct <= usual * 1.001
    // Sản phẩm khan thì dầu, bơ chính là nền: khoảng khuyến nghị chỉ dành cho lúc chúng là hoạt chất trong kem
    if (d.status === 'above' && !gentle && (hasWater || !items.some((x) => x.ing.id === d.active.id && x.ing.functions.some((f) => f === 'emollient' || f === 'butter'))))
      w.push({ key: `vuot:${d.active.id}`, severity: 'warning', title: `${d.active.name} vượt khoảng khuyến nghị (${vn(d.pct)}% > ${vn(d.active.max)}%)`, why: d.active.caution ?? 'Trên khoảng khuyến nghị tác dụng không tăng thêm nhưng dễ kích ứng hơn.', fix: `Giảm về ${vn(d.active.max)}%.` })
  }
  for (const [a, b] of CONFLICTS)
    if (ids.has(a) && ids.has(b))
      w.push({
        key: `ky:${a}:${b}`,
        severity: 'serious',
        title: `${ACTIVES[a].name} và ${ACTIVES[b].name} không nên chung một sản phẩm`,
        why: conflictWhy(a),
        fix: CONFLICT_FIX,
      })

  // pH
  const { bands, window } = phBands(items)
  if (bands.length >= 2 && !window)
    w.push({ key: 'ph-chung', severity: 'serious', title: 'Các hoạt chất không có pH chung', why: `Mỗi hoạt chất cần pH riêng: ${bands.map((b) => `${b.active.name} ${vn(b.lo)}–${vn(b.hi)}`).join('; ')}. Ở bất kỳ pH nào cũng có hoạt chất kém hiệu quả hoặc kém bền.`, fix: 'Tách hoạt chất lệch pH sang sản phẩm riêng.' })
  if (ph != null)
    for (const b of bands)
      if (ph < b.lo - 0.001 || ph > b.hi + 0.001)
        w.push({ key: `ph-hoat-chat:${b.active.id}`, severity: 'warning', title: `pH ${vn(ph)} nằm ngoài khoảng của ${b.active.name} (${vn(b.lo)}–${vn(b.hi)})`, why: 'Ngoài khoảng pH hoạt chất kém hiệu quả, kém bền hoặc dễ kích ứng hơn.', fix: window ? `Chỉnh pH về ${window[0] === window[1] ? vn(window[0]) : `${vn(window[0])}–${vn(window[1])}`}.` : undefined })
  if (ph == null && hasWater && bands.length)
    w.push({ key: 'ph-trong', severity: 'info', title: 'Chưa nhập pH dự kiến', why: 'Hoạt chất trong công thức phụ thuộc pH; nhập pH để kiểm tra khoảng hiệu quả.', fix: window ? `Đặt pH trong khoảng ${vn(window[0])}–${vn(window[1])}.` : undefined })
  if (pt === 'leave_on' && ph != null && ph < 4 && (p.skin_type === 'sensitive' || p.skin_type === 'dry' || p.sensitivity === 'high'))
    w.push({ key: 'ph-thap', severity: 'warning', title: 'pH dưới 4 với da khô hoặc nhạy cảm', why: 'pH thấp làm châm chích, đỏ da ở da mỏng, hàng rào yếu; điểm da nhạy cảm bị trừ 10, da khô trừ 4.', fix: 'Nâng pH lên 4,5–5,5 nếu hoạt chất cho phép.' })

  // Bít tắc
  const co = comedoLoad(items)
  if (pt === 'leave_on' && co.load > 0 && (p.skin_type === 'oily' || p.skin_type === 'combination' || p.concerns.includes('acne')))
    w.push({ key: 'bit-tac', severity: 'warning', title: 'Có dầu, bơ dễ gây bít tắc lỗ chân lông', why: `${co.names} có chỉ số bít tắc từ 3/5; da dầu, da hỗn hợp, da mụn dễ nổi mụn ẩn.`, fix: 'Thay bằng squalane, dầu hướng dương hoặc coco-caprylate.' })

  // Hồ sơ
  if (fit) for (const c of fit.conflicts) w.push({ key: `ho-so:${c.replace(/:.*/, '')}`, severity: 'critical', title: c, why: 'Vi phạm điều bạn đã ghi trong hồ sơ da; điểm hợp hồ sơ bị giới hạn tối đa 40.' })
  const main = scores.find((s) => s.skin_type === p.skin_type)
  if (main && main.score < 50) {
    const worst = main.contributions.filter((c) => c.pts < 0).slice(0, 2)
    w.push({ key: 'diem-da', severity: 'serious', title: `Điểm với ${p.skin_type === 'sensitive' ? 'da nhạy cảm' : 'loại da của bạn'} thấp (${main.score}/98)`, why: worst.length ? `Bị trừ nhiều nhất do ${worst.map((c) => `${c.label.toLowerCase()} (${vn(c.pts)})`).join(' và ')}.` : 'Thiếu đặc tính có lợi cho loại da này.' })
  }

  // Vấn đề da chưa được đáp ứng: gợi ý hoạt chất đầu tiên phù hợp
  if (fit)
    for (const c of p.concerns) {
      if (!data.concernTraits[c] || fit.matched.includes(c)) continue
      const cand = (CONCERN_ACTIVES[c]?.ids ?? []).map((id) => ACTIVES[id])
        .find((a) => a && a.phase !== 'none' && judgeActive(a, p).status !== 'excluded' && data.ingredients.some((i) => i.id === a.id)
          && ![...ids].some((x) => CONFLICTS.some(([m, n]) => (m === x && n === a.id) || (n === x && m === a.id))))
      w.push({
        key: `van-de:${c}`,
        severity: 'info',
        title: `Chưa có thành phần hỗ trợ vấn đề “${label(CONCERN, c)}”`,
        why: CONCERN_ACTIVES[c]?.intro ?? 'Công thức chưa có đặc tính nào nhắm tới vấn đề này.',
        fix: cand ? `Thêm ${cand.name} ${vn(cand.min)}–${vn(cand.max)}% (+4 điểm hợp hồ sơ).` : undefined,
        add: cand ? { id: cand.id, pct: judgeActive(cand, p).status === 'caution' ? cand.min : Math.round(((cand.min + cand.max) / 2) * 100) / 100 } : undefined,
      })
    }

  return w.sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity))
}


// ---------------------------------------------------------------------------
// Mã hoá công thức vào URL (chia sẻ được, mở trong trình soạn)
// ---------------------------------------------------------------------------
export const encodeRows = (rows: LabRow[]) =>
  rows.filter((r) => r.id).map((r) => `${r.id.replace(/^ing_/, '')}:${Math.round(r.pct * 1000) / 1000}`).join(',')

export function decodeRows(s: string | undefined | null): { id: string; pct: number }[] {
  if (!s) return []
  return s.split(',').slice(0, 60).flatMap((part) => {
    const [id, pct] = part.split(':')
    const n = Number(pct)
    if (!/^[a-z0-9_]+$/.test(id ?? '') || !Number.isFinite(n) || n < 0 || n > 100) return []
    return [{ id: `ing_${id}`, pct: n }]
  })
}
