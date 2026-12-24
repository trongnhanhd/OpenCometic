import type { SupabaseClient } from '@supabase/supabase-js'
import type { ReviewEntry } from '@/components/admin/AuditReport'
import type { LegalRow } from './legal'
import type { RecipeAudit } from './recipe-audit'

/** Mọi thứ người duyệt cần để đối chiếu một công thức */
export type ReviewDetail = {
  id: string
  updated_at: string
  description_vi: string | null
  category: string
  product_type: string
  difficulty: string
  contains_water: boolean
  ph_min: number | null
  ph_max: number | null
  skin_types: string[]
  target_regions: string[]
  audit: RecipeAudit | null
  phases: { code: string; name_vi: string; temp_min: number | null; temp_max: number | null; items: ReviewItem[] }[]
  steps: string[]
  history: ReviewEntry[]
  /** tác giả xác nhận khi gửi; null với bài gửi trước khi có bước này hoặc do ban điều hành gửi hộ */
  consent: { license: string; created_at: string } | null
}
export type ReviewItem = {
  key: number
  id: string
  name: string
  inci: string
  functions: string[]
  allergens: string[]
  pct: number
  usual: [number, number] | null
  banned: boolean
  custom: boolean
  /** kết luận nặng nhất theo khu vực; không có khoá: khu vực không đặt giới hạn cho chất này */
  limits: Record<string, Pick<LegalRow, 'status' | 'max_pct' | 'basis' | 'message_vi'>>
}

/** Lịch sử duyệt gần nhất của từng công thức, kèm tên người xử lý */
export async function loadReviewHistory(supabase: SupabaseClient, ids: string[], perRecipe = 6): Promise<Map<string, ReviewEntry[]>> {
  const out = new Map<string, ReviewEntry[]>()
  if (!ids.length) return out
  const { data } = await supabase.from('recipe_reviews_history').select('id, recipe_id, to_status, actor_role, notes, created_at, actor:profiles(display_name)')
    .in('recipe_id', ids).order('id', { ascending: false }).limit(ids.length * 10)
  type H = Omit<ReviewEntry, 'actor'> & { recipe_id: string; actor: { display_name: string } | null }
  for (const { recipe_id, actor, ...h } of (data ?? []) as unknown as H[]) {
    const list = out.get(recipe_id) ?? []
    if (list.length < perRecipe) out.set(recipe_id, [...list, { ...h, actor: actor?.display_name ?? null }])
  }
  return out
}

type Row = Omit<ReviewDetail, 'audit' | 'phases' | 'steps' | 'history' | 'consent'> & {
  safety_audit_log: RecipeAudit | null
  recipe_phases: { code: string; name_vi: string; temp_min: number | null; temp_max: number | null; position: number }[]
  recipe_steps: { step_no: number; text_vi: string }[]
  recipe_items: {
    id: number; phase_code: string; position: number; percentage: number
    ingredient: { id: string; name_vi: string; inci_name: string; functions: string[]; allergens: string[]; typical_use_min: number | null; typical_use_max: number | null; status: string }
  }[]
}

export async function loadReviewDetail(supabase: SupabaseClient, id: string): Promise<ReviewDetail | null> {
  const [{ data, error }, { data: legal, error: legalError }, history, { data: consent }] = await Promise.all([
    supabase.from('recipes').select(`id, updated_at, description_vi, category, product_type, difficulty, contains_water, ph_min, ph_max, skin_types, target_regions, safety_audit_log,
      recipe_phases(code, name_vi, temp_min, temp_max, position), recipe_steps(step_no, text_vi),
      recipe_items(id, phase_code, position, percentage, ingredient:ingredients(id, name_vi, inci_name, functions, allergens, typical_use_min, typical_use_max, status))`).eq('id', id).maybeSingle(),
    supabase.rpc('legal_check', { p_recipe_id: id }),
    loadReviewHistory(supabase, [id]),
    supabase.from('recipe_consents').select('license, created_at').eq('recipe_id', id).order('id', { ascending: false }).limit(1).maybeSingle(),
  ])
  if (error ?? legalError) throw new Error((error ?? legalError)!.message)
  if (!data) return null
  const { safety_audit_log, recipe_phases, recipe_steps, recipe_items, ...r } = data as unknown as Row
  const limits = new Map<string, ReviewItem['limits']>()
  for (const l of (legal ?? []) as LegalRow[]) {
    if (l.status === 'label' || l.status === 'no_limit') continue
    limits.set(l.ingredient_id, { ...limits.get(l.ingredient_id), [l.region_code]: { status: l.status, max_pct: l.max_pct, basis: l.basis, message_vi: l.message_vi } })
  }
  const itemsOf = (code: string) => recipe_items.filter((i) => i.phase_code === code).sort((a, b) => a.position - b.position).map((i): ReviewItem => {
    const g = i.ingredient
    return {
      key: i.id, id: g.id, name: g.name_vi, inci: g.inci_name, functions: g.functions, allergens: g.allergens, pct: Number(i.percentage),
      usual: g.typical_use_min != null && g.typical_use_max ? [Number(g.typical_use_min), Number(g.typical_use_max)] : null,
      banned: g.typical_use_max != null && Number(g.typical_use_max) === 0, custom: g.status === 'draft' || g.status === 'rejected', limits: limits.get(g.id) ?? {},
    }
  })
  return {
    ...r,
    audit: safety_audit_log,
    phases: recipe_phases.sort((a, b) => a.position - b.position).map(({ position: _p, ...p }) => ({ ...p, items: itemsOf(p.code) })),
    steps: recipe_steps.sort((a, b) => a.step_no - b.step_no).map((x) => x.text_vi),
    history: history.get(id) ?? [],
    consent: consent as ReviewDetail['consent'],
  }
}
