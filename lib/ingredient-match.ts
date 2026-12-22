/**
 * Phân tích hồ sơ da và xếp hạng nguyên liệu theo hồ sơ.
 *
 * Điểm của một nguyên liệu = điểm hợp da khi dùng riêng nguyên liệu đó ở mức thường dùng,
 * tính bằng đúng mô hình của phòng pha chế (skinScores + profileFit: trọng số đặc tính theo loại da,
 * pha điểm da nhạy cảm theo độ nhạy, cộng điểm khi đáp ứng vấn đề da, chặn khi trái ưu tiên hoặc dị ứng),
 * cộng điều chỉnh cảm giác cho dầu theo loại da và khí hậu, và xét an toàn hoạt chất (judgeActive).
 */
import { groupOf, profileFit, skinScores, traitsOf, type GroupCode, type LabData, type LabIngredient } from './lab'
import { ACTIVES, chooseBase, judgeActive, type ProfileInput } from './skin-research'
import { EMOLLIENTS } from './optimize'
import { CONCERN, label } from './labels'
import { signalText, type IngSignal } from './feedback-insight'

export type Tier = 'top' | 'good' | 'maybe' | 'avoid'
export const TIER: Record<Tier, { label: string; icon: string }> = {
  top: { label: 'Nên dùng', icon: '★' },
  good: { label: 'Dùng được', icon: '✓' },
  maybe: { label: 'Cân nhắc', icon: '!' },
  avoid: { label: 'Nên tránh', icon: '✕' },
}

export type Match = {
  ing: LabIngredient
  group: GroupCode
  score: number
  tier: Tier
  usePct: number
  pros: string[]
  cons: string[]
  concerns: string[]
  note?: string
}

export type TraitNeed = { code: string; label: string; weight: number; concerns: string[] }

const blendW = (data: LabData, trait: string, p: ProfileInput) => {
  const main = data.weights[trait]?.[p.skin_type] ?? 0
  const sens = data.weights[trait]?.sensitive ?? 0
  return p.sensitivity === 'high' ? 0.6 * main + 0.4 * sens : p.sensitivity === 'medium' ? 0.8 * main + 0.2 * sens : main
}

/** Đặc tính da cần (trọng số dương) và nên tránh (âm) cho hồ sơ, kèm vấn đề da liên quan */
export function traitNeeds(data: LabData, p: ProfileInput): TraitNeed[] {
  return data.traits
    .map((t) => {
      const concerns = p.concerns.filter((c) => (data.concernTraits[c] ?? []).includes(t.code))
      return { code: t.code, label: t.name_vi, weight: Math.round((blendW(data, t.code, p) + (concerns.length ? 4 : 0)) * 10) / 10, concerns }
    })
    .filter((t) => t.weight !== 0)
    .sort((a, b) => b.weight - a.weight)
}

/** Nhận định ngắn về hồ sơ: nền nên chọn, kết cấu, điều cần tránh */
export function profileInsights(p: ProfileInput): { base: string; points: string[] } {
  const b = chooseBase(p)
  const base = { gel: 'Gel hoặc serum nước, ít hoặc không dầu', lotion: 'Lotion mỏng, dầu nhẹ khoảng 5–12%', cream: 'Kem giàu dưỡng, dầu và bơ 15–25%' }[b.base]
  const points = [...b.why]
  if (p.sensitivity !== 'low') points.push('da nhạy cảm: tránh hương liệu, tinh dầu, axit mạnh; mỗi lần chỉ thêm một hoạt chất mới')
  if (p.sun_exposure === 'high') points.push('tiếp xúc nắng nhiều: ưu tiên chống oxy hoá, dùng axit và retinoid buổi tối, luôn kèm kem chống nắng')
  if (p.pregnant_or_nursing) points.push('mang thai hoặc cho con bú: loại retinoid, hạn chế axit nồng độ cao')
  if (p.preferences.includes('vegan')) points.push('thuần chay: loại sáp ong và nguyên liệu gốc động vật')
  if (p.allergies) points.push(`loại nguyên liệu trùng dị ứng đã ghi: ${p.allergies}`)
  return { base, points }
}

/** Mức dùng để chấm: giữa khoảng thường dùng, không quá mức "đủ liều" của đặc tính */
export function scorePct(i: LabIngredient): number {
  const lo = i.typical_min ?? 0
  const hi = i.typical_max ?? lo
  if (i.full_pct != null) return Math.max(lo, Math.min(hi || i.full_pct, i.full_pct))
  if (hi > 30) return Math.max(lo, 10)
  return Math.round(((lo + hi) / 2 || hi || 1) * 100) / 100
}

/** Chấm một nguyên liệu theo hồ sơ; null nếu không chấm được */
export function matchOne(data: LabData, p: ProfileInput, ing: LabIngredient, fb?: Map<string, IngSignal>): Match | null {
  const light = p.skin_type === 'oily' || p.skin_type === 'combination' || p.climate_zone === 'hot_humid' || p.preferences.includes('light_texture')
  const rich = p.skin_type === 'dry' || p.climate_zone === 'cold_dry' || p.preferences.includes('rich_texture')
  const group = groupOf(ing)
  const pct = scorePct(ing)
  const items = [{ ing, pct }]
  const scores = skinScores(items, data, 'leave_on', null)
  const fit = profileFit(items, scores, data, p)
  if (!fit) return null
  let score = fit.score
  const pros: string[] = []
  const cons: string[] = []
  const main = scores.find((s) => s.skin_type === p.skin_type)
  for (const c of main?.contributions ?? []) (c.pts > 0 ? pros : cons).push(c.label.toLowerCase())
  const concerns = fit.matched.map((c) => label(CONCERN, c).toLowerCase())
  let note: string | undefined
  // Cảm giác của dầu theo loại da và khí hậu
  const e = EMOLLIENTS[ing.id]
  if (e && group === 'oil') {
    if (light && e.greasy >= 3) { score -= 8; cons.push('nhờn với da dầu / khí hậu nóng ẩm') }
    if (light && e.spread >= 4 && e.greasy <= 2) { score += 4; pros.push('nhẹ, khô ráo nhanh') }
    if (rich && e.occl >= 4) { score += 5; pros.push('khoá ẩm tốt cho da khô') }
    note = e.note
  }
  let tier: Tier | undefined
  if (fit.conflicts.length) { tier = 'avoid'; cons.unshift(...fit.conflicts.map((c) => c.toLowerCase())) }
  const a = ACTIVES[ing.id]
  if (a) {
    const j = judgeActive(a, p)
    if (j.status === 'excluded') { tier = 'avoid'; cons.unshift(j.reason!.toLowerCase()) }
    else if (j.status === 'caution') note = j.reason
  }
  // Phản hồi da của chính bạn
  const f = fb?.get(ing.id)
  if (f?.signal === 'suspect') { score -= 15; cons.unshift(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.signal === 'suspect_weak') { score -= 5; cons.unshift(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.signal === 'ok') { score += 3; pros.unshift(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.dose) note = `theo phản hồi của bạn: ${signalText(f)}`
  score = Math.max(5, Math.min(98, Math.round(score)))
  if (f?.signal === 'suspect' && tier !== 'avoid') tier = score >= 50 ? 'maybe' : 'avoid'
  tier ??= score >= 75 ? 'top' : score >= 62 ? 'good' : score >= 50 ? 'maybe' : 'avoid'
  if (traitsOf(ing).length === 0 && !concerns.length && tier !== 'avoid' && score >= 55 && !f?.signal.startsWith('suspect')) {
    tier = 'good'
    note ??= 'trung tính với da, chọn theo chức năng trong công thức'
  }
  return { ing, group, score, tier, usePct: pct, pros: [...new Set(pros)], cons: [...new Set(cons)], concerns, note }
}

export function matchIngredients(data: LabData, p: ProfileInput, fb?: Map<string, IngSignal>): Match[] {
  const out: Match[] = []
  for (const ing of data.ingredients) {
    if (ing.id === 'ing_aqua' || ing.typical_max === 0) continue // typical_max = 0: chất không được dùng
    const m = matchOne(data, p, ing, fb)
    if (m) out.push(m)
  }
  const rank = { top: 0, good: 1, maybe: 2, avoid: 3 }
  return out.sort((x, y) => rank[x.tier] - rank[y.tier] || y.score - x.score || x.ing.name_vi.localeCompare(y.ing.name_vi, 'vi'))
}

