import type { SupabaseClient } from '@supabase/supabase-js'
import { CLAIM_RULE_SELECT, checkClaims, type ClaimHit, type ClaimRule } from './claims'
import { conclude, daysSince, type SampleCode, type StabSample, type Texture } from './stability'
import type { Reminders } from './reminders'
import { readiness, type Dossier, type Limit, type PifTest, type Snapshot, type TestKind } from './pif'
import { isOpenQs } from './qs'

export const DOSSIER_SELECT =
  'id, recipe_id, recipe_version, snapshot, brand, product_name, net_content, batch_code_rule, shelf_life_months, notification_no, benefits_vi, usage_vi, sensitive_use, claim_text, claim_evidence, responsible, manufacturer, gmp_path, stability_make_id, safety_report_path, assessor_name, assessor_cv_path, safety_signed_on, efficacy_path, template_ref, reminders, status, created_at, updated_at'

export type DossierRow = Dossier & {
  id: string
  recipe_id: string | null
  recipe_version: number
  snapshot: Snapshot
  brand: string | null
  claim_text: string | null
  efficacy_path: string | null
  template_ref: string
  /** ngày hẹn làm tiếp của từng mục */
  reminders: Reminders | null
  status: 'draft' | 'ready' | 'archived'
  created_at: string
  updated_at: string
}
export type MaterialRow = { ingredient_id: string; supplier_name: string | null; lot_no: string | null; spec_path: string | null; coa_path: string | null; sds_path: string | null; ifra_path: string | null }
export type TestRow = PifTest & { id: number; lab_name: string | null }

const n = (x: unknown) => (x == null ? null : Number(x))

/** Chuẩn hoá số trong bản chụp (PostgREST trả numeric dạng chuỗi hoặc số) */
export function normSnapshot(s: Snapshot): Snapshot {
  return {
    ...s,
    recipe: { ...s.recipe, ph_min: n(s.recipe.ph_min), ph_max: n(s.recipe.ph_max), shelf_life_months: n(s.recipe.shelf_life_months) },
    items: (s.items ?? []).map((i) => ({ ...i, percentage: Number(i.percentage), functions: i.functions ?? [], allergens: i.allergens ?? [] })),
    phases: s.phases ?? [],
    steps: s.steps ?? [],
  }
}

/** Giới hạn của Việt Nam (theo các khu vực pháp lý mà VN áp dụng, tức ASEAN) */
async function loadLimits(supabase: SupabaseClient, snap: Snapshot): Promise<Limit[]> {
  const ids = [...new Set(snap.items.map((i) => i.ingredient_id))]
  if (!ids.length) return []
  const [{ data: vn }, { data }] = await Promise.all([
    supabase.from('legal_regions').select('limit_jurisdictions').eq('code', 'VN').maybeSingle(),
    supabase.from('regulatory_limits').select('ingredient_id, jurisdiction, product_type, max_pct, acid_factor').in('ingredient_id', ids),
  ])
  const jur = (vn?.limit_jurisdictions as string[] | undefined) ?? ['ASEAN']
  return (data ?? []).filter((l) => jur.includes(l.jurisdiction)).map((l) => ({ ingredient_id: l.ingredient_id, product_type: l.product_type, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) }))
}

async function loadClaims(supabase: SupabaseClient, snap: Snapshot, text: string): Promise<ClaimHit[]> {
  if (!text.trim()) return []
  const { data: rules } = await supabase.from('claim_rules').select(CLAIM_RULE_SELECT).eq('active', true).order('position')
  return checkClaims(
    text,
    ((rules ?? []) as ClaimRule[]).map((x) => ({ ...x, min_pct: x.min_pct === null ? null : Number(x.min_pct) })),
    snap.items.map((i) => ({ name: i.inci_name ?? i.name_vi, aliases: [i.name_vi], pct: isOpenQs(i, i.ingredient_id) ? null : i.percentage, functions: i.functions, ingredientId: i.ingredient_id })),
  )
}

/** Bộ mẫu tự thử tại nhà gắn với hồ sơ: số ngày đã thử và số cảnh báo không đạt */
async function loadHome(supabase: SupabaseClient, makeId: number | null, containsWater: boolean) {
  if (!makeId) return null
  const [{ data: make }, { data: plan }] = await Promise.all([
    supabase.from('recipe_makes').select('id, ph_measured').eq('id', makeId).maybeSingle(),
    supabase.from('stability_plans').select('id, started_on, stability_samples(id, code, initial_weight_g)').eq('make_id', makeId).maybeSingle(),
  ])
  if (!make || !plan) return null
  const samples = (plan.stability_samples ?? []) as { id: number; code: SampleCode; initial_weight_g: number | null }[]
  const { data: rows } = samples.length
    ? await supabase.from('stability_checks').select('sample_id, day, separated, color_changed, smell_changed, mold, texture, ph, weight_g').in('sample_id', samples.map((s) => s.id))
    : { data: [] }
  const stab: StabSample[] = samples.map((s) => ({
    code: s.code,
    initial_weight_g: n(s.initial_weight_g),
    checks: (rows ?? []).filter((c) => c.sample_id === s.id).map((c) => ({ ...c, texture: c.texture as Texture, ph: n(c.ph), weight_g: n(c.weight_g) })),
  }))
  const findings = conclude(stab, n(make.ph_measured), containsWater)
  return { makeId, fails: findings.filter((f) => f.level === 'fail').length, days: Math.max(0, daysSince(plan.started_on)), findings }
}

/**
 * Mọi dữ liệu để chấm mức sẵn sàng. dossier null: xem trước từ công thức (gói miễn phí hoặc trước khi lập).
 */
export async function loadReadiness(supabase: SupabaseClient, snap: Snapshot, dossier: DossierRow | null) {
  const [limits, claimHits, materialsRes, testsRes, home] = await Promise.all([
    loadLimits(supabase, snap),
    loadClaims(supabase, snap, dossier ? dossier.claim_text ?? '' : snap.recipe.label_claim_vi ?? ''),
    dossier ? supabase.from('pif_materials').select('ingredient_id, supplier_name, lot_no, spec_path, coa_path, sds_path, ifra_path').eq('dossier_id', dossier.id) : Promise.resolve({ data: [] }),
    dossier ? supabase.from('pif_tests').select('id, kind, lab_name, tested_on, report_path, results').eq('dossier_id', dossier.id).order('tested_on', { ascending: false }) : Promise.resolve({ data: [] }),
    loadHome(supabase, dossier?.stability_make_id ?? null, snap.recipe.contains_water),
  ])
  const materials = (materialsRes.data ?? []) as MaterialRow[]
  const tests = ((testsRes.data ?? []) as TestRow[]).map((t) => ({ ...t, kind: t.kind as TestKind, results: t.results ?? {} }))
  const claims = claimHits.map((h) => ({ phrase: h.phrase, level: h.level }))
  const rules = readiness({ snap, dossier, materials, tests, limits, claims, home: home ? { makeId: home.makeId, fails: home.fails, days: home.days } : null })
  return { rules, limits, claimHits, materials, tests, home }
}

/** Hồ sơ đang dùng (chưa lưu trữ) mới nhất của người xem cho một công thức. RLS chỉ trả hồ sơ của chính họ. */
export async function activeDossierId(supabase: SupabaseClient, recipeId: string): Promise<string | null> {
  const { data } = await supabase.from('pif_dossiers').select('id').eq('recipe_id', recipeId).neq('status', 'archived').order('updated_at', { ascending: false }).limit(1).maybeSingle()
  return (data?.id as string | undefined) ?? null
}

/** Trang hồ sơ của một công thức: hồ sơ đang có, chưa có thì trang xem trước để lập */
export const pifHref = (dossierId: string | null, slug: string) =>
  dossierId ? `/my/pif/${dossierId}#san-sang` : `/my/pif?recipe=${encodeURIComponent(slug)}#xem-truoc`

/** Lý do không lập được hồ sơ cho công thức này (giống pif_scope_error trong CSDL) */
export function scopeError(r: { author_id: string | null; visibility: string; status: string; license: string }, uid: string | null) {
  if (uid && r.author_id === uid) return null
  if (r.visibility === 'premium' || r.visibility === 'exclusive') return 'Công thức Pro và Đặt thiết kế cần giấy phép thương mại. Tính năng này sắp có.'
  if (r.visibility === 'public' && r.status === 'published' && r.license === 'CC-BY-SA-4.0') return null
  return 'Chỉ lập hồ sơ cho công thức của bạn hoặc công thức mở CC BY-SA 4.0 đã xuất bản.'
}
