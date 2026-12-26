import type { SupabaseClient } from '@supabase/supabase-js'
import { cache } from 'react'
import { nextDossierItem, savedJourney, type Journey, type SavedMake } from './journey'
import { viPercents } from './labels'
import { pendingReminders, vnToday, type Reminders } from './reminders'
import { missingLabel, progress } from './pif'
import { DOSSIER_SELECT, loadReadiness, normSnapshot, type DossierRow } from './pif-load'
import { loadRecipeRow } from './recipes'
import { daysSince, dueDays, nextDay, type SampleCode } from './stability'
import { getAuth, getViewer } from './supabase/server'

type PlanRow = { started_on: string; stability_samples: { code: SampleCode; stability_checks: { day: number }[] }[] }
/** Mẻ kèm nhật ký tuần và bộ mẫu thử ổn định; mỗi mẻ có nhiều nhất một bộ mẫu nên API trả về một dòng thay vì danh sách */
type MakeRow = { id: number; recipe_id: string; made_on: string; make_checks: { week: number }[]; stability_plans: PlanRow | PlanRow[] | null }
const MAKE_SELECT = 'id, recipe_id, made_on, make_checks(week), stability_plans(started_on, stability_samples(code, stability_checks(day)))'
type Recipe = {
  id: string; slug: string; status: string
  /** công thức của người khác mà người dùng này đang làm theo */
  foreign?: boolean
  /** mã nguyên liệu, khi nơi gọi đã đọc sẵn công thức */
  items?: string[]
}

async function scoreDossier(supabase: SupabaseClient, d: DossierRow) {
  const snap = normSnapshot(d.snapshot)
  const { rules } = await loadReadiness(supabase, snap, d)
  const onlyNumber = missingLabel(snap, d).join() === 'notification_no'
  const p = progress(rules)
  return { ok: p.ok, total: p.total, next: nextDossierItem(rules, onlyNumber, pendingReminders(d.reminders, vnToday()).map((x) => x.no)), onlyNumber }
}

/** Số nguyên liệu chưa có giá nào mà tủ cũng chưa có, cùng các nguồn giá với trình soạn (loadOffers) */
async function countUnpriced(supabase: SupabaseClient, r: Recipe): Promise<number> {
  const readItems = async () => ((await supabase.from('recipe_items').select('ingredient_id').eq('recipe_id', r.id)).data ?? []).map((x) => x.ingredient_id as string)
  const [missing, { data: sold }] = await Promise.all([
    (async () => missingPrices(supabase, r.items ?? await readItems()))(),
    supabase.rpc('kit_sellable', { p_recipe_id: r.id }),
  ])
  // Công thức đã đăng mà OpenCosmetic bán đủ món thì giá đã có ở nút Đặt mua
  return sold === true ? 0 : missing.length
}
/** Mã các nguyên liệu chưa có giá nào mà tủ cũng chưa có */
export async function missingPrices(supabase: SupabaseClient, items: string[]): Promise<string[]> {
  const ids = [...new Set(items)].filter((x) => x !== 'ing_aqua')
  if (!ids.length) return []
  const rows = await Promise.all([
    supabase.from('my_ingredient_prices').select('ingredient_id').in('ingredient_id', ids),
    supabase.from('my_supplier_quotes').select('ingredient_id').in('ingredient_id', ids),
    supabase.from('supplier_price_stats').select('ingredient_id').in('ingredient_id', ids),
    supabase.from('supplier_listings').select('ingredient_id').eq('status', 'visible').eq('in_stock', true).in('ingredient_id', ids),
    supabase.from('my_pantry').select('ingredient_id').in('ingredient_id', ids),
  ])
  const priced = new Set(rows.flatMap((x) => (x.data ?? []) as { ingredient_id: string }[]).map((x) => x.ingredient_id))
  return ids.filter((x) => !priced.has(x))
}

/** Bản đồ của các công thức người dùng này soạn hoặc đang làm theo, theo mã công thức. Lỗi kiểm tra tự động và mục hồ sơ còn thiếu chỉ tính khi xem một công thức (withChecks). */
export async function loadJourneys(supabase: SupabaseClient, userId: string, recipes: Recipe[], withChecks = false): Promise<Map<string, Journey>> {
  const out = new Map<string, Journey>()
  if (!recipes.length) return out
  const ids = recipes.map((r) => r.id)
  // Hai phần này chỉ cần mã công thức nên chạy cùng lúc với phần đọc mẻ và hồ sơ
  const checking = new Map(withChecks ? recipes.map((r) => [r.id, Promise.all([
    r.status === 'draft' ? supabase.rpc('validate_recipe', { p_recipe_id: r.id }).then((x) => x.data) : null,
    countUnpriced(supabase, r),
  ])] as const) : [])
  const [{ data: makeRows }, { data: dossiers }, { data: ends }] = await Promise.all([
    supabase.from('recipe_makes').select(MAKE_SELECT).eq('user_id', userId).in('recipe_id', ids).order('made_on', { ascending: false }).limit(200),
    supabase.from('pif_dossiers').select(withChecks ? DOSSIER_SELECT : 'id, recipe_id, status, reminders').eq('owner_id', userId).in('recipe_id', ids).neq('status', 'archived').order('updated_at', { ascending: false }),
    supabase.from('recipe_finishes').select('recipe_id').eq('user_id', userId).in('recipe_id', ids),
  ])
  const closed = new Set(((ends ?? []) as { recipe_id: string }[]).map((x) => x.recipe_id))
  const makes = (makeRows ?? []) as unknown as MakeRow[]
  const saved = (m: MakeRow): SavedMake => {
    const plan = [m.stability_plans].flat()[0] ?? null
    const samples = plan?.stability_samples ?? []
    const nexts = samples.map((s) => nextDay(s.code, s.stability_checks.map((c) => c.day))).filter((d): d is number => d != null)
    const elapsed = plan ? daysSince(plan.started_on) : 0
    return {
      id: m.id,
      made_on: m.made_on,
      weeks: m.make_checks.map((w) => w.week),
      stabDue: samples.reduce((n, s) => n + dueDays(s.code, s.stability_checks.map((c) => c.day), elapsed).length, 0),
      stabNext: plan && nexts.length ? new Date(Date.parse(`${plan.started_on.slice(0, 10)}T00:00:00Z`) + Math.min(...nexts) * 86400000).toISOString().slice(0, 10) : null,
      stabDay: Math.max(0, ...samples.flatMap((s) => s.stability_checks.map((c) => c.day))),
    }
  }
  await Promise.all(recipes.map(async (r) => {
    const row = ((dossiers ?? []) as unknown as (DossierRow & { reminders: Reminders | null })[]).find((d) => d.recipe_id === r.id) ?? null
    const dossier = row && { id: row.id, recipe_id: row.recipe_id, status: row.status, reminders: row.reminders }
    const [[checks, unpriced], score] = await Promise.all([
      checking.get(r.id) ?? ([null, undefined] as const),
      withChecks && row && row.status !== 'ready' ? scoreDossier(supabase, row) : null,
    ])
    const j = savedJourney({
      slug: r.slug,
      status: r.status,
      foreign: r.foreign,
      closed: closed.has(r.id),
      errors: checks ? (checks as { level: string; code: string; message: string }[]).filter((c) => c.level === 'error').map((c) => ({ ...c, message: viPercents(c.message) })) : null,
      unpriced,
      makes: makes.filter((m) => m.recipe_id === r.id).map(saved),
      dossier: dossier && { ...dossier, ...score },
    })
    if (j) out.set(r.id, j)
  }))
  return out
}

/**
 * Bản đồ của một công thức theo đường dẫn, cho thành viên đang đăng nhập; null khi không có gì để hiện.
 * Trang nào có thẻ RecipeJourney thì gọi trước hàm này (không chờ) để bản đồ được đọc cùng lúc với phần còn lại của trang.
 */
export const loadRecipeJourney = cache(async (slug: string) => {
  const { supabase, userId } = await getAuth()
  if (!userId) return null
  const [{ user }, r] = await Promise.all([getViewer(), loadRecipeRow(supabase, slug).catch(() => null)])
  if (!user || !r) return null
  const foreign = r.author_id !== user.id
  if (foreign && r.status !== 'published') return null
  const journey = (await loadJourneys(supabase, user.id, [{ id: r.id, slug: r.slug, status: r.status, foreign, items: r.recipe_items.map((x) => x.ingredient.id) }], true)).get(r.id)
  return journey ? { slug: r.slug, title: r.title_vi, foreign, journey } : null
})
