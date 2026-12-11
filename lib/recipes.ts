import type { SupabaseClient } from '@supabase/supabase-js'
import { LICENSE_URL } from './labels'
import { SITE_URL } from './supabase/env'

export type Ingredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci_name: string
  functions: string[]
  allergens: string[]
}
export type RecipeItem = {
  id: number
  phase_code: string
  position: number
  percentage: number
  is_qs: boolean
  is_optional: boolean
  note: string | null
  ingredient: Ingredient
}
export type Phase = { code: string; name_vi: string; temp_min: number | null; temp_max: number | null; position: number }
export type Warning = {
  id: string
  scope: 'global' | 'ingredient' | 'recipe'
  target_id: string | null
  severity: 'info' | 'warning' | 'danger'
  category: string
  text_vi: string
  status: string
  created_by: string | null
  created_by_name: string | null
  created_at: string
  review_note: string | null
}
export type Recipe = {
  id: string
  slug: string
  title_vi: string
  title_en: string | null
  description_vi: string | null
  category: string
  product_type: string
  contains_water: boolean
  difficulty: string
  default_batch_g: number
  ph_min: number | null
  ph_max: number | null
  estimated_shelf_life_months: number | null
  skin_types: string[]
  active_time_min: number | null
  cost_tier: string | null
  storage_vi: string | null
  license: string
  author_id: string | null
  author_name: string | null
  version: number
  status: string
  inci_label: string[]
  allergen_flags: string[]
  is_vegan: boolean | null
  requires_heating: boolean | null
  preservative_system: string[]
  updated_at: string
}
export type FullRecipe = Recipe & {
  phases: (Phase & { items: RecipeItem[] })[]
  steps: { step_no: number; text_vi: string }[]
  equipment: { id: string; name_vi: string; note: string | null }[]
  tags: { id: string; label_vi: string }[]
  warnings: Warning[]
  author_display: string
}

const RECIPE_SELECT = `*,
  recipe_phases(code, name_vi, temp_min, temp_max, position),
  recipe_items(id, phase_code, position, percentage, is_qs, is_optional, note,
    ingredient:ingredients(id, name_vi, name_en, inci_name, functions, allergens)),
  recipe_steps(step_no, text_vi),
  recipe_equipment(equipment(id, name_vi, note)),
  recipe_tags(tags(id, label_vi)),
  author:profiles!recipes_author_id_fkey(display_name)`

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function loadRecipe(supabase: SupabaseClient, slug: string): Promise<FullRecipe | null> {
  const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const r: any = data
  const items: RecipeItem[] = (r.recipe_items ?? []).map((i: any) => ({ ...i, percentage: Number(i.percentage) }))
  const phases = [...(r.recipe_phases ?? [])]
    .sort((a: Phase, b: Phase) => a.position - b.position)
    .map((p: Phase) => ({
      ...p,
      items: items.filter((i) => i.phase_code === p.code).sort((a, b) => a.position - b.position),
    }))
  const ingredientIds = [...new Set(items.map((i) => i.ingredient.id))]

  // Cảnh báo chung + theo nguyên liệu + theo công thức (RLS quyết định cái nào được thấy)
  const orParts = ['scope.eq.global', `and(scope.eq.recipe,target_id.eq.${r.id})`]
  if (ingredientIds.length) orParts.push(`and(scope.eq.ingredient,target_id.in.(${ingredientIds.join(',')}))`)
  const { data: warnings, error: wErr } = await supabase
    .from('safety_warnings')
    .select('id, scope, target_id, severity, category, text_vi, status, created_by, created_by_name, created_at, review_note')
    .or(orParts.join(','))
  if (wErr) throw new Error(wErr.message)

  const sevRank = { danger: 0, warning: 1, info: 2 } as Record<string, number>
  const {
    recipe_phases: _p,
    recipe_items: _i,
    recipe_steps,
    recipe_equipment,
    recipe_tags,
    author,
    ...rest
  } = r
  return {
    ...rest,
    default_batch_g: Number(r.default_batch_g),
    phases,
    steps: [...(recipe_steps ?? [])].sort((a: any, b: any) => a.step_no - b.step_no),
    equipment: (recipe_equipment ?? []).map((e: any) => e.equipment).filter(Boolean),
    tags: (recipe_tags ?? []).map((t: any) => t.tags).filter(Boolean),
    warnings: ((warnings ?? []) as Warning[]).sort((a, b) => sevRank[a.severity] - sevRank[b.severity]),
    author_display: author?.display_name ?? r.author_name ?? 'Ẩn danh',
  }
}

export const grams = (pct: number, batch: number) => Math.round(pct * batch) / 100

/** Định dạng tải về: tự chứa, kèm giấy phép và ghi nguồn theo CC BY-SA. */
export function toExport(r: FullRecipe, batchG?: number) {
  const batch = batchG && batchG > 0 ? batchG : r.default_batch_g
  return {
    format: 'opencosmetic.recipe',
    format_version: 1,
    id: r.id,
    slug: r.slug,
    version: r.version,
    title_vi: r.title_vi,
    title_en: r.title_en,
    description_vi: r.description_vi,
    category: r.category,
    product_type: r.product_type,
    contains_water: r.contains_water,
    difficulty: r.difficulty,
    target_ph: r.ph_min != null && r.ph_max != null ? { min: Number(r.ph_min), max: Number(r.ph_max) } : null,
    estimated_shelf_life_months: r.estimated_shelf_life_months,
    storage_vi: r.storage_vi,
    batch_g: batch,
    phases: r.phases.map((p) => ({
      code: p.code,
      name_vi: p.name_vi,
      temperature_c: { min: p.temp_min, max: p.temp_max },
      items: p.items.map((i) => ({
        ingredient_id: i.ingredient.id,
        name_vi: i.ingredient.name_vi,
        inci_name: i.ingredient.inci_name,
        percentage: i.percentage,
        grams: grams(i.percentage, batch),
        is_qs: i.is_qs,
        is_optional: i.is_optional,
        note: i.note,
      })),
    })),
    steps: r.steps.map((s) => s.text_vi),
    equipment: r.equipment.map((e) => e.name_vi),
    inci_label: r.inci_label,
    allergen_flags: r.allergen_flags,
    safety_warnings: r.warnings
      .filter((w) => w.status === 'approved' || w.severity === 'danger')
      .map((w) => ({ severity: w.severity, category: w.category, text_vi: w.text_vi, reviewed: w.status === 'approved' })),
    license: {
      spdx: 'CC-BY-SA-4.0',
      url: LICENSE_URL,
      attribution: `"${r.title_vi}" – ${r.author_display}, OpenCosmetic (${SITE_URL}/recipes/${r.slug}), phiên bản ${r.version}`,
    },
    disclaimer_vi:
      'Công thức do cộng đồng chia sẻ, chưa qua kiểm nghiệm vi sinh hay độ ổn định. Tự chịu trách nhiệm khi làm và dùng; không bán sản phẩm khi chưa đáp ứng quy định mỹ phẩm hiện hành.',
    exported_at: new Date().toISOString(),
  }
}
