import type { SupabaseClient } from '@supabase/supabase-js'
import type { EditorState } from './editor'
import type { FullRecipe } from './recipes'
import { CLAIM_RULE_SELECT, type ClaimRule } from './claims'
import { ingLabel } from './ingredient-names'

export async function loadEditorOptions(supabase: SupabaseClient, userId?: string) {
  // Nguyên liệu tự nhập (nháp) chỉ hiện với người đã gõ ra nó
  const visible = userId && /^[0-9a-f-]{36}$/i.test(userId)
    ? `status.in.(approved,pending_review),and(status.eq.draft,created_by.eq.${userId})`
    : 'status.in.(approved,pending_review)'
  const [{ data: ings }, { data: eq }, { data: tags }, { data: rules }] = await Promise.all([
    supabase.from('ingredients').select('id, name_vi, name_en, inci_name, phase_hint, functions, typical_use_min, typical_use_max, status, created_by').or(visible).order('name_vi'),
    supabase.from('equipment').select('id, name_vi').order('category'),
    supabase.from('tags').select('id, label_vi').order('group'),
    supabase.from('claim_rules').select(CLAIM_RULE_SELECT).eq('active', true).order('position'),
  ])
  return {
    ingredients: (ings ?? []).map((i) => ({
      id: i.id as string,
      label: ingLabel(i.name_vi as string, i.inci_name as string),
      custom: i.status === 'draft',
      inci: i.inci_name as string,
      names: [i.name_vi as string, (i.name_en as string | null) ?? ''].filter(Boolean),
      typicalMin: i.typical_use_min == null ? null : Number(i.typical_use_min),
      phase_hint: i.phase_hint as string | null,
      functions: (i.functions as string[] | null) ?? [],
      typical: i.typical_use_min != null && i.typical_use_max != null ? `${i.typical_use_min}–${i.typical_use_max}%` : undefined,
    })),
    equipment: (eq ?? []).map((e) => ({ id: e.id as string, label: e.name_vi as string })),
    tags: (tags ?? []).map((t) => ({ id: t.id as string, label: t.label_vi as string })),
    claimRules: ((rules ?? []) as ClaimRule[]).map((r) => ({ ...r, min_pct: r.min_pct === null ? null : Number(r.min_pct) })),
  }
}

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export function recipeToEditor(r: FullRecipe): EditorState {
  return {
    id: r.id,
    title_vi: r.title_vi,
    title_en: str(r.title_en),
    description_vi: str(r.description_vi),
    category: r.category,
    product_type: r.product_type,
    difficulty: r.difficulty,
    contains_water: r.contains_water,
    default_batch_g: str(r.default_batch_g),
    ph_min: str(r.ph_min),
    ph_max: str(r.ph_max),
    estimated_shelf_life_months: str(r.estimated_shelf_life_months),
    active_time_min: str(r.active_time_min),
    cost_tier: str(r.cost_tier),
    storage_vi: str(r.storage_vi),
    label_claim_vi: str(r.label_claim_vi),
    benefits_vi: str(r.benefits_vi),
    usage_vi: str(r.usage_vi),
    target_users_vi: str(r.target_users_vi),
    change_note: str(r.change_note),
    contraindications_vi: str(r.contraindications_vi),
    target_regions: r.target_regions ?? [],
    skin_types: r.skin_types ?? [],
    tag_ids: r.tags.map((t) => t.id),
    equipment_ids: r.equipment.map((e) => e.id),
    steps: r.steps.length ? r.steps.map((s) => s.text_vi) : [''],
    phases: r.phases.map((p) => ({
      key: p.code,
      name_vi: p.name_vi,
      temp_min: str(p.temp_min),
      temp_max: str(p.temp_max),
      items: p.items.map((i) => ({
        key: String(i.id),
        ingredient_id: i.ingredient.id,
        name: ingLabel(i.ingredient.name_vi, i.ingredient.inci_name),
        percentage: str(i.percentage),
        is_qs: i.is_qs,
        is_optional: i.is_optional,
        note: str(i.note),
      })),
    })),
  }
}
