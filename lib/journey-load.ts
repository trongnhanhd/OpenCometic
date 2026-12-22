import type { SupabaseClient } from '@supabase/supabase-js'
import { nextDossierItem, savedJourney, type Journey, type SavedMake } from './journey'
import { pendingReminders, vnToday, type Reminders } from './reminders'
import { missingLabel, progress } from './pif'
import { DOSSIER_SELECT, loadReadiness, normSnapshot, type DossierRow } from './pif-load'
import { daysSince, dueDays, nextDay, type SampleCode } from './stability'

type PlanRow = { make_id: number; started_on: string; stability_samples: { code: SampleCode; stability_checks: { day: number }[] }[] }
type Recipe = { id: string; slug: string; status: string }

async function scoreDossier(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from('pif_dossiers').select(DOSSIER_SELECT).eq('id', id).maybeSingle()
  if (!data) return null
  const d = data as unknown as DossierRow
  const snap = normSnapshot(d.snapshot)
  const { rules } = await loadReadiness(supabase, snap, d)
  const onlyNumber = missingLabel(snap, d).join() === 'notification_no'
  const p = progress(rules)
  return { ok: p.ok, total: p.total, next: nextDossierItem(rules, onlyNumber, pendingReminders(d.reminders, vnToday()).map((x) => x.no)), onlyNumber }
}

/** Bản đồ của các công thức do người dùng này soạn, theo mã công thức. Lỗi kiểm tra tự động và mục hồ sơ còn thiếu chỉ tính khi xem một công thức (withChecks). */
export async function loadJourneys(supabase: SupabaseClient, userId: string, recipes: Recipe[], withChecks = false): Promise<Map<string, Journey>> {
  const out = new Map<string, Journey>()
  if (!recipes.length) return out
  const ids = recipes.map((r) => r.id)
  const [{ data: makeRows }, { data: dossiers }, { data: ends }] = await Promise.all([
    supabase.from('recipe_makes').select('id, recipe_id, made_on').eq('user_id', userId).in('recipe_id', ids).order('made_on', { ascending: false }).limit(200),
    supabase.from('pif_dossiers').select('id, recipe_id, status, reminders').eq('owner_id', userId).in('recipe_id', ids).neq('status', 'archived').order('updated_at', { ascending: false }),
    supabase.from('recipe_finishes').select('recipe_id').eq('user_id', userId).in('recipe_id', ids),
  ])
  const closed = new Set(((ends ?? []) as { recipe_id: string }[]).map((x) => x.recipe_id))
  const makes = (makeRows ?? []) as { id: number; recipe_id: string; made_on: string }[]
  const makeIds = makes.map((m) => m.id)
  const [{ data: weekRows }, { data: planRows }] = makeIds.length
    ? await Promise.all([
        supabase.from('make_checks').select('make_id, week').in('make_id', makeIds),
        supabase.from('stability_plans').select('make_id, started_on, stability_samples(code, stability_checks(day))').in('make_id', makeIds),
      ])
    : [{ data: [] }, { data: [] }]
  const weeks = (weekRows ?? []) as { make_id: number; week: number }[]
  const plans = new Map(((planRows ?? []) as PlanRow[]).map((p) => [p.make_id, p]))
  const saved = (m: (typeof makes)[number]): SavedMake => {
    const samples = plans.get(m.id)?.stability_samples ?? []
    const nexts = samples.map((s) => nextDay(s.code, s.stability_checks.map((c) => c.day))).filter((d): d is number => d != null)
    const elapsed = plans.has(m.id) ? daysSince(plans.get(m.id)!.started_on) : 0
    return {
      id: m.id,
      made_on: m.made_on,
      weeks: weeks.filter((w) => w.make_id === m.id).map((w) => w.week),
      stabDue: samples.reduce((n, s) => n + dueDays(s.code, s.stability_checks.map((c) => c.day), elapsed).length, 0),
      stabNext: nexts.length ? new Date(Date.parse(`${plans.get(m.id)!.started_on.slice(0, 10)}T00:00:00Z`) + Math.min(...nexts) * 86400000).toISOString().slice(0, 10) : null,
      stabDay: Math.max(0, ...samples.flatMap((s) => s.stability_checks.map((c) => c.day))),
    }
  }
  await Promise.all(recipes.map(async (r) => {
    const { data: checks } = withChecks && r.status === 'draft' ? await supabase.rpc('validate_recipe', { p_recipe_id: r.id }) : { data: null }
    const dossier = ((dossiers ?? []) as { id: string; recipe_id: string; status: string; reminders: Reminders | null }[]).find((d) => d.recipe_id === r.id) ?? null
    const score = withChecks && dossier && dossier.status !== 'ready' ? await scoreDossier(supabase, dossier.id) : null
    const j = savedJourney({
      slug: r.slug,
      status: r.status,
      closed: closed.has(r.id),
      errors: checks ? (checks as { level: string }[]).filter((c) => c.level === 'error').length : null,
      makes: makes.filter((m) => m.recipe_id === r.id).map(saved),
      dossier: dossier && { ...dossier, ...score },
    })
    if (j) out.set(r.id, j)
  }))
  return out
}
