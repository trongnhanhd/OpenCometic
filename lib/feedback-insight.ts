/**
 * Học từ phản hồi da của chính người dùng ("hợp", "bình thường", "không hợp" với từng công thức).
 *
 * So từng nguyên liệu (và từng đặc tính da) giữa nhóm công thức không hợp và nhóm hợp:
 *  - nghi ngờ: có trong công thức không hợp, không có trong công thức hợp nào;
 *    "rõ" khi xuất hiện ở ít nhất 2 công thức không hợp, "yếu" khi chỉ 1.
 *  - có vẻ hợp: có trong công thức hợp, chưa từng có trong công thức không hợp.
 *  - lẫn lộn: có ở cả hai nhóm; nếu mức dùng trong nhóm không hợp cao hơn rõ rệt thì gợi ý phụ thuộc liều.
 * Nước và nguyên liệu không có trong cả hai nhóm bị bỏ qua. Đây là tín hiệu thống kê từ ít dữ liệu, không phải chẩn đoán.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { traitsOf, type LabIngredient } from './lab'
import type { IconName } from '@/components/Icon'

export type FeedbackRecipe = { id: string; slug: string; title: string; verdict: -1 | 0 | 1; items: { id: string; pct: number }[] }
export type Signal = 'suspect' | 'suspect_weak' | 'ok' | 'mixed'
export const SIGNAL: Record<Signal, { label: string; icon: IconName }> = {
  suspect: { label: 'Nghi ngờ rõ', icon: 'close' },
  suspect_weak: { label: 'Nghi ngờ yếu', icon: 'priority_high' },
  mixed: { label: 'Lẫn lộn', icon: 'balance' },
  ok: { label: 'Có vẻ hợp', icon: 'check' },
}

export type IngSignal = {
  id: string
  name: string
  good: number
  bad: number
  goodTitles: string[]
  badTitles: string[]
  pctGood: number | null
  pctBad: number | null
  signal: Signal
  dose: boolean // lẫn lộn nhưng nhóm không hợp dùng mức cao hơn rõ rệt
  via?: string // nâng thành nghi ngờ rõ vì cùng đặc tính có trong mọi công thức không hợp
}
export type TraitSignal = { code: string; label: string; good: number; bad: number; badShare: number; goodShare: number }
export type FeedbackInsight = {
  totals: { good: number; neutral: number; bad: number }
  ingredients: IngSignal[]
  traits: TraitSignal[]
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 100) / 100 : null)

export function analyzeFeedback(recs: FeedbackRecipe[], ings: Map<string, LabIngredient>, traitName: Map<string, string>): FeedbackInsight {
  const good = recs.filter((r) => r.verdict === 1)
  const bad = recs.filter((r) => r.verdict === -1)
  const totals = { good: good.length, neutral: recs.length - good.length - bad.length, bad: bad.length }
  const by = new Map<string, { g: { t: string; pct: number }[]; b: { t: string; pct: number }[] }>()
  for (const r of [...good, ...bad])
    for (const it of r.items) {
      if (it.id === 'ing_aqua') continue
      const e = by.get(it.id) ?? { g: [], b: [] }
      ;(r.verdict === 1 ? e.g : e.b).push({ t: r.title, pct: it.pct })
      by.set(it.id, e)
    }
  const out: IngSignal[] = []
  for (const [id, e] of by) {
    const g = new Set(e.g.map((x) => x.t)).size
    const b = new Set(e.b.map((x) => x.t)).size
    const pctGood = avg(e.g.map((x) => x.pct))
    const pctBad = avg(e.b.map((x) => x.pct))
    const signal: Signal = b && !g ? (b >= 2 ? 'suspect' : 'suspect_weak') : g && !b ? 'ok' : 'mixed'
    const dose = signal === 'mixed' && pctGood != null && pctBad != null && pctBad >= pctGood * 1.5 && pctBad - pctGood >= 0.5
    out.push({
      id, name: ings.get(id)?.name_vi ?? id, good: g, bad: b,
      goodTitles: [...new Set(e.g.map((x) => x.t))], badTitles: [...new Set(e.b.map((x) => x.t))],
      pctGood, pctBad, signal, dose,
    })
  }
  // Đặc tính: tỷ lệ công thức có đặc tính trong mỗi nhóm
  const has = (r: FeedbackRecipe) => new Set(r.items.flatMap((it) => { const i = ings.get(it.id); return i ? traitsOf(i) : [] }))
  const gt = good.map(has)
  const bt = bad.map(has)
  const codes = new Set([...gt, ...bt].flatMap((s) => [...s]))
  const traits: TraitSignal[] = [...codes].map((code) => {
    const gc = gt.filter((s) => s.has(code)).length
    const bc = bt.filter((s) => s.has(code)).length
    return { code, label: traitName.get(code) ?? code, good: gc, bad: bc, goodShare: good.length ? gc / good.length : 0, badShare: bad.length ? bc / bad.length : 0 }
  })
    .filter((t) => t.bad > 0 && t.badShare - t.goodShare >= 0.5 && (bad.length < 2 || t.bad >= 2))
    .sort((a, b) => b.badShare - b.goodShare - (a.badShare - a.goodShare) || b.bad - a.bad)
  // Nghi ngờ yếu nhưng mang đặc tính có trong mọi công thức không hợp (ít nhất 2) và không có trong công thức hợp nào
  const strong = traits.filter((t) => t.bad >= 2 && t.badShare === 1 && t.good === 0)
  for (const x of out) {
    if (x.signal !== 'suspect_weak') continue
    const i = ings.get(x.id)
    const t = i && strong.find((t) => traitsOf(i).includes(t.code))
    if (t) { x.signal = 'suspect'; x.via = t.label.toLowerCase() }
  }
  const rank: Record<Signal, number> = { suspect: 0, suspect_weak: 1, mixed: 2, ok: 3 }
  out.sort((x, y) => rank[x.signal] - rank[y.signal] || Number(y.dose) - Number(x.dose) || y.bad - x.bad || y.good - x.good || x.name.localeCompare(y.name, 'vi'))

  return { totals, ingredients: out, traits }
}

/** Câu giải thích ngắn cho một nguyên liệu */
export function signalText(s: IngSignal): string {
  const vn = (x: number | null) => (x ?? 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
  if (s.signal === 'ok') return `có trong ${s.good} công thức bạn thấy hợp`
  if (s.signal === 'mixed')
    return `có trong ${s.bad} công thức không hợp và ${s.good} công thức hợp` + (s.dose ? `; ở công thức không hợp dùng ${vn(s.pctBad)}%, cao hơn ${vn(s.pctGood)}% ở công thức hợp` : '')
  const base = `có trong ${s.bad} công thức bạn thấy không hợp, chưa có trong công thức hợp nào`
  return s.via ? `${base}; cùng nhóm ${s.via}, nhóm này có trong mọi công thức không hợp` : base
}

type FbRow = { verdict: number; recipe: { id: string; slug: string; title_vi: string; recipe_items: { ingredient_id: string; percentage: number | null }[] } | null }

/** Đọc phản hồi của một hồ sơ da (RLS chỉ trả phản hồi của chính người dùng) và phân tích */
export async function loadFeedbackInsight(
  supabase: SupabaseClient,
  profileId: string,
  ings: LabIngredient[],
  traits: { code: string; name_vi: string }[],
): Promise<FeedbackInsight> {
  const { data } = await supabase
    .from('recipe_skin_feedback')
    .select('verdict, recipe:recipes(id, slug, title_vi, recipe_items(ingredient_id, percentage))')
    .eq('profile_id', profileId)
  const recs: FeedbackRecipe[] = ((data ?? []) as unknown as FbRow[])
    .filter((r) => r.recipe)
    .map((r) => ({
      id: r.recipe!.id, slug: r.recipe!.slug, title: r.recipe!.title_vi, verdict: Math.sign(r.verdict) as -1 | 0 | 1,
      items: (r.recipe!.recipe_items ?? []).map((x) => ({ id: x.ingredient_id, pct: Number(x.percentage ?? 0) })),
    }))
  return analyzeFeedback(recs, new Map(ings.map((i) => [i.id, i])), new Map(traits.map((t) => [t.code, t.name_vi])))
}
