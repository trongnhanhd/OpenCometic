/**
 * Phân tích hồ sơ da và nhận định từng nguyên liệu theo hồ sơ.
 * Điểm gốc do cơ sở dữ liệu tính (lib/skin-rank); judgeRow thêm những điều chỉ hồ sơ mới biết.
 */
import { groupOf, type LabData, type LabIngredient } from './lab'
import type { RankRow } from './skin-rank'
import { ACTIVES, judgeActive, type ProfileInput } from './skin-research'
import { bestBase } from './bases'
import { EMOLLIENTS } from './optimize'
import { signalText, type IngSignal } from './feedback-insight'
import type { IconName } from '@/components/Icon'

export type Tier = 'top' | 'good' | 'maybe' | 'avoid'
export const TIER: Record<Tier, { label: string; icon: IconName }> = {
  top: { label: 'Nên dùng', icon: 'star' },
  good: { label: 'Dùng được', icon: 'check' },
  maybe: { label: 'Cân nhắc', icon: 'priority_high' },
  avoid: { label: 'Nên tránh', icon: 'close' },
}

export type Match = {
  ing: LabIngredient
  score: number
  tier: Tier
  flagged: boolean
  comedogenic: number | null
  comedoBasis: string | null
  irritation: number | null
  usePct: number
  reason: string
  pros: string[]
  cons: string[]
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
export function profileInsights(p: ProfileInput): { base: string; baseId: string; points: string[] } {
  const top = bestBase(p)
  const oil = top.base.oil[1] === 0 ? 'không dầu' : `dầu ${String(top.base.oil[0]).replace('.', ',')}–${String(top.base.oil[1]).replace('.', ',')}%`
  const base = `${top.base.name} (${oil})`
  const points = [...top.pros]
  if (p.sensitivity !== 'low') points.push('da nhạy cảm: tránh hương liệu, tinh dầu, axit mạnh; mỗi lần chỉ thêm một hoạt chất mới')
  if (p.sun_exposure === 'high') points.push('tiếp xúc nắng nhiều: ưu tiên chống oxy hoá, dùng axit và retinoid buổi tối, luôn kèm kem chống nắng')
  if (p.pregnant_or_nursing) points.push('mang thai hoặc cho con bú: loại retinoid, hạn chế axit nồng độ cao')
  if (p.preferences.includes('vegan')) points.push('thuần chay: loại sáp ong và nguyên liệu gốc động vật')
  return { base, baseId: top.base.id, points }
}

/** Mức dùng để chấm: giữa khoảng thường dùng, không quá mức "đủ liều" của đặc tính */
export function scorePct(i: LabIngredient): number {
  const lo = i.typical_min ?? 0
  const hi = i.typical_max ?? lo
  if (i.full_pct != null) return Math.max(lo, Math.min(hi || i.full_pct, i.full_pct))
  if (hi > 30) return Math.max(lo, 10)
  return Math.round(((lo + hi) / 2 || hi || 1) * 100) / 100
}

/**
 * Đọc một dòng xếp hạng của cơ sở dữ liệu và thêm phần chỉ hồ sơ mới biết: khí hậu và kết cấu ưa thích (với dầu),
 * tuổi và thai kỳ (hoạt chất), phản hồi da của chính bạn.
 */
export function judgeRow(row: RankRow, ing: LabIngredient, p: ProfileInput, fb?: Map<string, IngSignal>): Match {
  const light = p.skin_type === 'oily' || p.skin_type === 'combination' || p.climate_zone === 'hot_humid' || p.preferences.includes('light_texture')
  const rich = p.skin_type === 'dry' || p.climate_zone === 'cold_dry' || p.preferences.includes('rich_texture')
  let score = row.match_score
  let avoid = row.is_flagged
  const pros: string[] = []
  const cons: string[] = []
  let note: string | undefined
  const e = EMOLLIENTS[ing.id]
  if (e && groupOf(ing) === 'oil') {
    if (light && e.greasy >= 3) { score -= 8; cons.push('nhờn với da dầu hoặc khí hậu nóng ẩm') }
    if (light && e.spread >= 4 && e.greasy <= 2) { score += 4; pros.push('nhẹ, khô ráo nhanh') }
    if (rich && e.occl >= 4) { score += 5; pros.push('khoá ẩm tốt cho da khô') }
    note = e.note
  }
  const a = ACTIVES[ing.id]
  if (a) {
    const j = judgeActive(a, p)
    if (j.status === 'excluded' && !row.is_flagged) { avoid = true; cons.push(j.reason!.toLowerCase()) }
    else if (j.status === 'caution') note = j.reason
  }
  const f = fb?.get(ing.id)
  if (f?.signal === 'suspect') { score -= 15; cons.push(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.signal === 'suspect_weak') { score -= 5; cons.push(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.signal === 'ok') { score += 3; pros.push(`theo phản hồi của bạn: ${signalText(f)}`) }
  else if (f?.dose) note = `theo phản hồi của bạn: ${signalText(f)}`
  // Trùng chất cần tránh hoặc bị loại: không quá 10 điểm, giống cách tính trong cơ sở dữ liệu
  score = Math.max(0, Math.min(avoid ? 10 : 100, score))
  // 50 là trung tính: dùng được, chọn theo chức năng trong công thức
  let tier: Tier = avoid || score < 30 ? 'avoid' : score >= 75 ? 'top' : score >= 45 ? 'good' : 'maybe'
  if (f?.signal === 'suspect' && tier !== 'avoid') tier = 'maybe'
  return { ing, score, tier, flagged: row.is_flagged, comedogenic: row.comedogenic_rating, comedoBasis: row.comedogenic_basis, irritation: row.irritation_risk, usePct: scorePct(ing), reason: row.reason_vi, pros, cons, note }
}
