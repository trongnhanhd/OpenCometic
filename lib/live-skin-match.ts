/**
 * Chỉ số hợp da của công thức đang chỉnh trong Phòng pha chế, tính ngay trên trình duyệt sau mỗi lần gõ.
 * Cùng cách tính và cùng cách cảnh báo với huy hiệu trên thẻ công thức (recipe_skin_match), thêm gợi ý nên giảm chất nào xuống bao nhiêu.
 */
import { isWaterBase } from './ingredients.ts'
import { profileFit, skinScores, traitsOf, type LabData, type Merged, type ProductType, type ProfileFit, type SkinResult } from './lab.ts'
import { NO_SKIN_SCORE, scoreTier, type MatchTier, type SkinMatch } from './skin.ts'
import type { ProfileInput } from './skin-research.ts'

/** Giảm `name` từ `from`% xuống `to`% thì điểm lên `score` */
export type LiveTip = { id: string; name: string; from: number; to: number; score: number }
export type LiveSkinMatch = SkinMatch & { tier: MatchTier | null; tip: LiveTip | null; fit: ProfileFit | null; scores: SkinResult[] }
export type FormulaContext = { data: LabData; productType?: ProductType; ph?: number | null; category?: string }

/** Như name_in_sentence và first_two trong SQL */
export const nameInSentence = (name: string) => {
  const n = name.replace(/\s+\(.*\)$/, '')
  return /^.[\p{Lu}\d .-]/u.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1)
}
const firstTwo = (x: string[]) => (x.length < 3 ? x.join(' và ') : `${x[0]}, ${x[1]} và ${x.length - 2} chất khác`)

/** Không gợi ý giảm những chất này: thiếu thì sản phẩm hỏng, tách lớp hoặc lệch pH */
const KEEP = ['preservative', 'preservative_booster', 'emulsifier', 'ph_adjuster']
/** Tăng ít hơn mức này mà không sang được màu tốt hơn thì không đáng đổi công thức */
const MIN_GAIN = 8

export function calculateLiveFormulaSkinMatch(ingredientsList: Merged[], userSkinProfile: ProfileInput, ctx: FormulaContext): LiveSkinMatch {
  const { data, productType = 'leave_on', ph = null, category } = ctx
  const p = userSkinProfile
  const scores = skinScores(ingredientsList, data, productType, ph)
  const fit = profileFit(ingredientsList, scores, data, p)
  if (!fit) return { score: null, warning: null, tier: null, tip: null, fit, scores }
  const avoided = fit.conflicts.length > 0
  if (category && NO_SKIN_SCORE.includes(category))
    return { score: null, warning: avoided ? fit.conflicts.join('. ') : null, tier: avoided ? 'low' : null, tip: null, fit, scores }

  const notes = [...fit.conflicts]
  const clog = ingredientsList.filter((x) => x.ing.clog)
  if (clog.length && (p.skin_type === 'oily' || p.concerns.some((c) => c === 'acne' || c === 'blackheads')))
    notes.push(`Chứa ${firstTwo(clog.map((x) => `${nameInSentence(x.ing.name_vi)} (${x.ing.clog}/5)`))}, dễ gây bít tắc`)
  if (!avoided && (p.skin_type === 'sensitive' || p.sensitivity === 'high')) {
    const harsh = ingredientsList.filter((x) => x.ing.harsh || traitsOf(x.ing).some((t) => t === 'fragrance' || t === 'essential_oil'))
    if (harsh.length) notes.push(`Chứa ${firstTwo(harsh.map((x) => nameInSentence(x.ing.name_vi)))}, lưu ý cho da nhạy cảm`)
  }
  if (!notes.length && fit.score < 50) {
    const worst = scores.find((s) => s.skin_type === p.skin_type)?.contributions.at(-1)
    if (worst && worst.pts < 0) notes.push(`Bị trừ điểm vì ${worst.label.charAt(0).toLowerCase()}${worst.label.slice(1)}`)
  }
  const tier = avoided ? 'low' : scoreTier(fit.score)
  // Có chất cần tránh thì phải bỏ hẳn, giảm bớt không giúp được
  const tip = avoided || tier === 'high' ? null : bestCut(ingredientsList, fit.score, (items) => profileFit(items, skinScores(items, data, productType, ph), data, p)?.score ?? 0)
  return { score: fit.score, warning: notes.join('. ') || null, tier, tip, fit, scores }
}

/** Chất nào giảm xuống thì điểm tăng nhiều nhất, và chỉ cần giảm tới đâu để sang mức màu tốt hơn */
function bestCut(items: Merged[], now: number, scoreOf: (items: Merged[]) => number): LiveTip | null {
  const at = (id: string, pct: number) => scoreOf(items.map((x) => (x.ing.id === id ? { ...x, pct } : x)).filter((x) => x.pct > 0))
  let best: { x: Merged; lo: number; score: number } | null = null
  for (const x of items) {
    const lo = x.ing.typical_min ?? 0
    if (x.pct <= lo || isWaterBase(x.ing) || x.ing.functions.some((f) => KEEP.includes(f))) continue
    const score = at(x.ing.id, lo)
    if ((score - now >= MIN_GAIN || scoreTier(score) !== scoreTier(now)) && score > (best?.score ?? now)) best = { x, lo, score }
  }
  if (!best) return null
  const { x, lo } = best
  const goal = [80, 50].find((t) => now < t && best.score >= t) ?? best.score
  const step = x.pct > 5 ? 0.5 : 0.1
  // Tìm nhị phân mức cao nhất vẫn đạt điểm cần
  let ok = 0
  let bad = Math.ceil((x.pct - lo) / step)
  while (bad - ok > 1) {
    const mid = (ok + bad) >> 1
    if (at(x.ing.id, lo + mid * step) >= goal) ok = mid
    else bad = mid
  }
  const to = Math.round((lo + ok * step) * 1000) / 1000
  return { id: x.ing.id, name: nameInSentence(x.ing.name_vi), from: x.pct, to, score: at(x.ing.id, to) }
}
