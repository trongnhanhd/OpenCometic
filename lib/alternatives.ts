/**
 * Gợi ý chất thay thế ở trang So sánh nguyên liệu: đọc chức năng của chất ở ô 1, tìm chất ngang hoặc hơn theo thứ tự ưu tiên người dùng xếp.
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-alternatives.mts).
 *
 * "Hơn" dựa trên số có thật: điểm bằng chứng (lib/evidence.ts) cho công dụng trên da và tóc, số liệu kỹ thuật cho chất bảo quản,
 * màng lọc UV, chất tạo đặc và chất hoạt động bề mặt. Cả hai chất đều không có số thì chỉ nói "cùng chức năng", không nói hơn kém.
 */
import { BENEFITS, benefitOfFn, claimsOf, isBenefit } from './evidence.ts'
import { CORE_FUNCTION, ING_FUNCTION, fnLabel, isBanned } from './ingredients.ts'
import { POWER_VI, SYSTEMS } from './preservatives.ts'
import { inciKey } from './propose-suggest.ts'
import { LEVEL_VI, SURFACTANT_BY_ID } from './surfactants.ts'
import { SALT_VI, THICKENER_BY_ID } from './thickeners.ts'
import { FILTERS } from './uv-filters.ts'

export const CRIT_MAX = 5
/** Số chức năng tự chọn sẵn khi người dùng chưa xếp */
const CRIT_AUTO = 3
/** Chênh dưới mức này coi như ngang nhau: điểm chấm không chính xác tới từng đơn vị */
const NEAR = 10
/** Có chức năng nhưng chưa có số: vẫn hơn chất không có chức năng ấy, và thấp hơn mọi mức bằng chứng dùng được */
const UNKNOWN = 30
/** Nguy cơ kích ứng từ mức này là cao (thang 0–5) */
const HARSH = 4
/** Nói lên nguồn gốc hay cách gọi chung, không cho biết chất làm việc gì */
const GENERIC = new Set(['active', 'botanical_extract'])

export type AltIngredient = { id: string; name_vi: string; inci_name: string; functions: string[]; phase_hint: string | null; typical_use_max: number | null; comedogenic_rating: number | null; irritation_risk: number | null; /** có cảnh báo an toàn mức nguy hiểm đã duyệt */ danger?: boolean; /** hạng phổ biến trong danh mục INCI, 1 là hay gặp hơn cả */ rank?: number }

/** Tiêu chí: mã công dụng (BENEFITS) hoặc mã chức năng (ING_FUNCTION). Chức năng có công dụng cùng nghĩa thì gộp vào công dụng để có điểm */
const critOfFn = (fn: string): string => benefitOfFn(fn) ?? fn
export const critLabel = (c: string) => (isBenefit(c) ? BENEFITS[c].name : fnLabel(c))
export const ALL_CRITS = [...new Set([...Object.keys(BENEFITS), ...Object.keys(ING_FUNCTION).filter((f) => !GENERIC.has(f)).map(critOfFn)])]
const VALID = new Set(ALL_CRITS)

export type Grade = { /** 0–100, null: chưa có số liệu */ value: number | null; /** diễn giải số liệu kỹ thuật; không có thì value là điểm bằng chứng */ detail?: string }

function technical(i: AltIngredient, fn: string): Grade | null {
  if (fn === 'preservative') {
    // Chỉ lấy hệ một chất: hệ phối trộn không nói được phần của riêng chất nào
    const s = SYSTEMS.find((x) => x.parts.length === 1 && x.parts[0].id === i.id)
    return s ? { value: Math.round(((s.power.bacteria + s.power.yeast + s.power.mould) / 6) * 100), detail: `vi khuẩn ${POWER_VI[s.power.bacteria]}, nấm men ${POWER_VI[s.power.yeast]}, nấm mốc ${POWER_VI[s.power.mould]}` } : null
  }
  if (fn === 'uv_filter') {
    const f = FILTERS.find((x) => inciKey(x.inci) === inciKey(i.inci_name))
    const say = ['không', 'một phần', 'tốt']
    return f ? { value: Math.round(((f.cover.uvb + f.cover.uva2 + f.cover.uva1) / 6) * 100), detail: `UVB ${say[f.cover.uvb]}, UVA2 ${say[f.cover.uva2]}, UVA1 ${say[f.cover.uva1]}` } : null
  }
  if (fn === 'surfactant') {
    const s = SURFACTANT_BY_ID[i.id]
    return s ? { value: s.mild * 50, detail: `độ dịu ${LEVEL_VI[s.mild]}, bọt ${LEVEL_VI[s.foam]}` } : null
  }
  if (fn === 'thickener') {
    const t = THICKENER_BY_ID[i.id]
    if (!t) return null
    const span = Math.min(1, (t.phMax - t.phMin) / 10)
    const vn = (x: number) => x.toLocaleString('vi-VN')
    return { value: Math.round(t.salt * 25 + span * 50), detail: `${SALT_VI[t.salt]}, pH ${vn(t.phMin)}–${vn(t.phMax)}` }
  }
  return null
}

/** Chất làm được tiêu chí này tới đâu; null: không có chức năng ấy */
export function gradeOf(i: AltIngredient, crit: string): Grade | null {
  const claim = isBenefit(crit) ? claimsOf(i.id).find((c) => c.benefit === crit) : undefined
  if (claim) return { value: claim.score }
  if (!i.functions.some((f) => critOfFn(f) === crit)) return null
  return technical(i, crit) ?? { value: null }
}

/** Công dụng có bằng chứng từ mức này được coi là việc chính của chất (mức "Bằng chứng khá" trở lên) */
const PROVEN = 60
/**
 * Mọi tiêu chí của một chất, việc chính đứng trước: công dụng có bằng chứng khá trở lên (điểm cao trước), chức năng ghi trong thư viện,
 * chức năng có số liệu kỹ thuật, rồi mới tới công dụng bằng chứng yếu. Thiếu bậc này thì phenoxyethanol lại được so theo "Giảm mụn" 23 điểm thay vì "Bảo quản".
 */
export const critsOf = (i: AltIngredient): string[] => rated(i).map((x) => x.c)
/** Chọn sẵn khi người dùng chưa xếp: chỉ lấy việc chính; chất không có việc chính nào thì lấy chức năng đầu tiên */
const autoCrits = (i: AltIngredient): string[] => {
  const all = rated(i)
  return (all.some((x) => x.r >= 200) ? all.filter((x) => x.r >= 200) : all.slice(0, 1)).slice(0, CRIT_AUTO).map((x) => x.c)
}
function rated(i: AltIngredient): { c: string; r: number }[] {
  const main = new Set(i.functions.filter((f) => f in CORE_FUNCTION).map(critOfFn))
  const all = [...new Set([...claimsOf(i.id).map((c) => c.benefit as string), ...i.functions.filter((f) => ING_FUNCTION[f] && !GENERIC.has(f)).map(critOfFn)])]
  const rate = (c: string) => {
    const g = gradeOf(i, c)
    const v = g?.value ?? 0
    const proven = isBenefit(c) && g?.value != null
    return proven ? (v >= PROVEN ? 400 + v : main.has(c) ? 300 + v : v ? 100 + v : -1) : main.has(c) ? 300 : g?.value != null ? 200 : 100
  }
  return all.map((c) => ({ c, r: rate(c) })).filter((x) => x.r >= 0).sort((a, b) => b.r - a.r)
}

/** Thứ tự ưu tiên trên địa chỉ trang: "ing_panthenol.hydration.soothing". Mã chất đứng đầu để đổi ô 1 thì thứ tự cũ tự hết hiệu lực */
export const prioParam = (id: string, crits: string[]) => [id, ...crits].join('.')
export function readPrio(raw: string | undefined, base: AltIngredient, add?: string): { crits: string[]; custom: boolean } {
  const [id, ...rest] = (raw ?? '').split('.')
  const picked = id === base.id ? [...new Set(rest.filter((c) => VALID.has(c)))].slice(0, CRIT_MAX) : []
  const start = picked.length ? picked : autoCrits(base)
  const more = add && VALID.has(add) && !start.includes(add) && start.length < CRIT_MAX
  return { crits: more ? [...start, add] : start, custom: picked.length > 0 || !!more }
}
/** Đổi chỗ một tiêu chí với cái đứng trên (-1) hoặc dưới (1) */
export function moveCrit(crits: string[], at: number, by: -1 | 1): string[] {
  const to = at + by
  if (to < 0 || to >= crits.length) return crits
  return crits.with(at, crits[to]).with(to, crits[at])
}

/** better: hơn · equal: ngang · same: cùng chức năng nhưng thiếu số để nói hơn kém · worse: kém hoặc chưa có số trong khi ô 1 có · none: không có chức năng này */
export type Versus = 'better' | 'equal' | 'same' | 'worse' | 'none'
export function versus(base: Grade | null, other: Grade | null): Versus {
  if (!other) return 'none'
  if (!base) return other.value === 0 ? 'worse' : 'better'
  if (other.value === null) return base.value === null ? 'same' : 'worse'
  // Ô 1 thiếu số liệu kỹ thuật thì không suy ra chất kia tốt hơn; còn điểm bằng chứng thì có nghiên cứu là hơn chưa có
  if (base.value === null) return other.detail ? 'same' : other.value === 0 ? 'worse' : 'better'
  const d = other.value - base.value
  return d >= NEAR ? 'better' : d <= -NEAR ? 'worse' : 'equal'
}
const OK = new Set<Versus>(['better', 'equal', 'same'])

export type AltPart = { crit: string; base: Grade | null; mine: Grade | null; vs: Versus }
export type Verdict = 'better' | 'equal' | 'same' | 'partly'
export type Alternative<T extends AltIngredient = AltIngredient> = { ing: T; verdict: Verdict; /** số tiêu chí ngang hoặc hơn */ met: number; parts: AltPart[]; score: number; /** dễ kích ứng hơn ô 1 */ harsher: boolean; /** có cảnh báo nguy hiểm mà ô 1 không có */ danger: boolean; otherPhase: boolean }

/** Pha nguội cũng là pha nước, chỉ khác lúc cho vào */
const phase = (p: string | null) => (p === 'cool_down' ? 'water' : p)

/**
 * Chất ngang hoặc hơn `base` ở chức năng ưu tiên số 1. Xếp: chất có cảnh báo nguy hiểm luôn ở cuối, đạt đủ mọi chức năng đứng trước, rồi tới điểm cộng có trọng số
 * (mỗi bậc ưu tiên nặng gấp đôi bậc sau), chất dễ kích ứng hơn thì lùi lại, bằng điểm thì ưu tiên cùng pha, ít kích ứng, ít bít tắc, hay gặp.
 */
export function findAlternatives<T extends AltIngredient>(base: AltIngredient, library: T[], crits: string[]): Alternative<T>[] {
  if (!crits.length) return []
  const mine = crits.map((c) => gradeOf(base, c))
  const out: Alternative<T>[] = []
  for (const ing of library) {
    if (ing.id === base.id || isBanned(ing) || inciKey(ing.inci_name) === inciKey(base.inci_name)) continue
    const parts = crits.map((crit, k): AltPart => {
      const g = gradeOf(ing, crit)
      return { crit, base: mine[k], mine: g, vs: versus(mine[k], g) }
    })
    if (!OK.has(parts[0].vs)) continue
    const met = parts.filter((p) => OK.has(p.vs)).length
    const verdict: Verdict = met < parts.length ? 'partly' : parts.some((p) => p.vs === 'better') ? 'better' : parts.some((p) => p.vs === 'equal') ? 'equal' : 'same'
    out.push({
      ing, verdict, met, parts,
      score: parts.reduce((s, p, k) => s + (!p.mine ? 0 : p.vs === 'same' ? UNKNOWN : p.mine.value ?? UNKNOWN) / 2 ** k, 0),
      harsher: (ing.irritation_risk ?? 0) >= HARSH && (base.irritation_risk ?? 0) < HARSH,
      danger: !!ing.danger && !base.danger,
      otherPhase: !!base.phase_hint && !!ing.phase_hint && phase(base.phase_hint) !== phase(ing.phase_hint),
    })
  }
  return out.sort((a, b) =>
    Number(a.danger) - Number(b.danger)
    || Number(a.verdict === 'partly') - Number(b.verdict === 'partly')
    || Number(a.harsher) - Number(b.harsher)
    || b.score - a.score
    || Number(a.otherPhase) - Number(b.otherPhase)
    || (a.ing.irritation_risk ?? 2) - (b.ing.irritation_risk ?? 2)
    || (a.ing.comedogenic_rating ?? 2) - (b.ing.comedogenic_rating ?? 2)
    || (a.ing.rank ?? 1e9) - (b.ing.rank ?? 1e9)
    || a.ing.name_vi.localeCompare(b.ing.name_vi, 'vi'))
}

/** Một dòng đọc được: chất này so với ô 1 ở một chức năng */
export function partText(p: AltPart): string {
  if (p.vs === 'none') return 'không có'
  if (p.vs === 'same') return p.mine?.detail ? `${p.mine.detail}, ô 1 chưa có số liệu` : 'cùng chức năng'
  const m = p.mine!
  if (m.value === null) return 'chưa có số liệu'
  const say = m.detail ?? `${m.value}/100`
  if (!p.base) return `${say}, ô 1 không có`
  if (p.base.value === null) return `${say}, ô 1 chưa có số liệu`
  const d = m.value - p.base.value
  return `${say}, ${p.vs === 'equal' ? 'ngang' : p.vs === 'better' ? 'hơn' : 'kém'}${m.detail || p.vs === 'equal' ? '' : ` ${Math.abs(d)} điểm`}`
}
