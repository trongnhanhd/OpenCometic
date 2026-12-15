import type { SupabaseClient } from '@supabase/supabase-js'
import { LICENSE_URL, PREMIUM_LICENSE_NAME } from './labels'
import { SITE_URL } from './supabase/env'

export type Ingredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci_name: string
  functions: string[]
  allergens: string[]
  phase_hint?: string | null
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
  text_en?: string | null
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
  description_en?: string | null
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
  label_claim_vi?: string | null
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
  forked_from: string | null
  superseded_by: string | null
  is_new_version: boolean
  published_at: string | null
  archived_at: string | null
  change_note: string | null
  visibility: 'public' | 'premium' | 'exclusive'
  benefits_vi: string | null
  usage_vi: string | null
  target_users_vi: string | null
  contraindications_vi: string | null
  target_regions: string[]
  exclusive_for: string | null
  request_id: string | null
  created_at: string
  updated_at: string
}
/** Công thức liên quan: bản gốc (forked_from) hoặc phiên bản thay thế (superseded_by) */
export type RelatedRecipe = { id: string; slug: string; title_vi: string; version: number; status: string; author_display: string }
export type FullRecipe = Recipe & {
  phases: (Phase & { items: RecipeItem[] })[]
  steps: { step_no: number; text_vi: string; text_en?: string | null }[]
  equipment: { id: string; name_vi: string; note: string | null }[]
  tags: { id: string; label_vi: string }[]
  warnings: Warning[]
  author_display: string
  origin: RelatedRecipe | null
  successor: RelatedRecipe | null
}

const RECIPE_SELECT = `*,
  recipe_phases(code, name_vi, temp_min, temp_max, position),
  recipe_items(id, phase_code, position, percentage, is_qs, is_optional, note,
    ingredient:ingredients(id, name_vi, name_en, inci_name, functions, allergens, phase_hint)),
  recipe_steps(step_no, text_vi, text_en),
  recipe_equipment(equipment(id, name_vi, note)),
  recipe_tags(tags(id, label_vi)),
  author:profiles!recipes_author_id_fkey(display_name)`

const WARNING_SELECT = 'id, scope, target_id, severity, category, text_vi, text_en, status, created_by, created_by_name, created_at, review_note'
const RELATED_SELECT = 'id, slug, title_vi, version, status, author_name, author:profiles!recipes_author_id_fkey(display_name)'
const sevRank = { danger: 0, warning: 1, info: 2 } as Record<string, number>

/* eslint-disable @typescript-eslint/no-explicit-any */
const ingredientIdsOf = (r: any): string[] => [...new Set<string>((r.recipe_items ?? []).map((i: any) => i.ingredient.id))]

/** Cảnh báo chung + theo nguyên liệu + theo công thức cho nhiều công thức trong MỘT truy vấn (RLS quyết định cái nào được thấy). */
async function loadWarnings(supabase: SupabaseClient, rows: any[]): Promise<Warning[]> {
  if (!rows.length) return []
  const recipeIds = rows.map((r) => r.id)
  const ingredientIds = [...new Set(rows.flatMap(ingredientIdsOf))]
  // id có ràng buộc regex (^rcp_…, ^ing_…) nên ghép vào bộ lọc PostgREST là an toàn
  const orParts = ['scope.eq.global', `and(scope.eq.recipe,target_id.in.(${recipeIds.join(',')}))`]
  if (ingredientIds.length) orParts.push(`and(scope.eq.ingredient,target_id.in.(${ingredientIds.join(',')}))`)
  const { data, error } = await supabase.from('safety_warnings').select(WARNING_SELECT).or(orParts.join(','))
  if (error) throw new Error(error.message)
  return (data ?? []) as Warning[]
}

/** Bản gốc và phiên bản thay thế (nếu người xem có quyền thấy), một truy vấn cho mọi công thức. */
async function loadRelated(supabase: SupabaseClient, rows: any[]): Promise<Map<string, RelatedRecipe>> {
  const ids = [...new Set(rows.flatMap((r) => [r.forked_from, r.superseded_by]).filter(Boolean))] as string[]
  const related = new Map<string, RelatedRecipe>()
  if (!ids.length) return related
  const { data } = await supabase.from('recipes').select(RELATED_SELECT).in('id', ids)
  for (const x of (data ?? []) as any[]) {
    related.set(x.id, {
      id: x.id, slug: x.slug, title_vi: x.title_vi, version: x.version, status: x.status,
      author_display: x.author?.display_name ?? x.author_name ?? 'Ẩn danh',
    })
  }
  return related
}

function shapeRecipe(r: any, allWarnings: Warning[], related: Map<string, RelatedRecipe>): FullRecipe {
  const items: RecipeItem[] = (r.recipe_items ?? []).map((i: any) => ({ ...i, percentage: Number(i.percentage) }))
  const phases = [...(r.recipe_phases ?? [])]
    .sort((a: Phase, b: Phase) => a.position - b.position)
    .map((p: Phase) => ({
      ...p,
      items: items.filter((i) => i.phase_code === p.code).sort((a, b) => a.position - b.position),
    }))
  const ingredientIds = new Set(ingredientIdsOf(r))
  const warnings = allWarnings
    .filter((w) => w.scope === 'global' || (w.scope === 'recipe' && w.target_id === r.id) || (w.scope === 'ingredient' && ingredientIds.has(w.target_id ?? '')))
    .sort((a, b) => sevRank[a.severity] - sevRank[b.severity])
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
    warnings,
    author_display: author?.display_name ?? r.author_name ?? 'Ẩn danh',
    origin: r.forked_from ? related.get(r.forked_from) ?? null : null,
    successor: r.superseded_by ? related.get(r.superseded_by) ?? null : null,
  }
}

export async function loadRecipe(supabase: SupabaseClient, slug: string): Promise<FullRecipe | null> {
  const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const [warnings, related] = await Promise.all([loadWarnings(supabase, [data]), loadRelated(supabase, [data])])
  return shapeRecipe(data, warnings, related)
}

/** Mọi công thức mở đang xuất bản (không gồm premium và độc quyền), với số truy vấn cố định (3) dù có bao nhiêu công thức. */
export async function loadPublishedRecipes(supabase: SupabaseClient): Promise<FullRecipe[]> {
  const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT).eq('status', 'published').eq('visibility', 'public').order('slug')
  if (error) throw new Error(error.message)
  const rows = (data ?? []) as any[]
  const [warnings, related] = await Promise.all([loadWarnings(supabase, rows), loadRelated(supabase, rows)])
  return rows.map((r) => shapeRecipe(r, warnings, related))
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
    description_en: r.description_en ?? null,
    category: r.category,
    product_type: r.product_type,
    contains_water: r.contains_water,
    difficulty: r.difficulty,
    target_ph: r.ph_min != null && r.ph_max != null ? { min: Number(r.ph_min), max: Number(r.ph_max) } : null,
    estimated_shelf_life_months: r.estimated_shelf_life_months,
    storage_vi: r.storage_vi,
    benefits_vi: r.benefits_vi,
    usage_vi: r.usage_vi,
    target_users_vi: r.target_users_vi,
    contraindications_vi: r.contraindications_vi,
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
    steps_en: r.steps.some((s) => s.text_en) ? r.steps.map((s) => s.text_en ?? null) : null,
    equipment: r.equipment.map((e) => e.name_vi),
    inci_label: r.inci_label,
    allergen_flags: r.allergen_flags,
    derived_from: r.origin
      ? {
          relation: r.is_new_version ? 'previous_version' : 'fork',
          slug: r.origin.slug,
          version: r.origin.version,
          title_vi: r.origin.title_vi,
          author: r.origin.author_display,
          url: `${SITE_URL}/recipes/${r.origin.slug}`,
        }
      : null,
    superseded_by: r.successor ? { slug: r.successor.slug, version: r.successor.version, url: `${SITE_URL}/recipes/${r.successor.slug}` } : null,
    safety_warnings: r.warnings
      // Đã duyệt, hoặc nguy hiểm do hệ thống/biên tập tạo và đang chờ duyệt (đề xuất của thành viên chưa duyệt không đưa vào file)
      .filter((w) => w.status === 'approved' || (w.severity === 'danger' && w.created_by === null && w.status !== 'rejected'))
      .map((w) => ({ severity: w.severity, category: w.category, text_vi: w.text_vi, text_en: w.text_en ?? null, reviewed: w.status === 'approved' })),
    license: r.visibility === 'premium'
      ? {
          spdx: null,
          name: PREMIUM_LICENSE_NAME,
          terms_vi: 'Công thức Pro của OpenCosmetic. Thành viên Pro được tải về và tự làm để dùng cho bản thân; không chia sẻ lại công thức.',
          attribution: `"${r.title_vi}" – ${r.author_display}, OpenCosmetic Pro, phiên bản ${r.version}`,
        }
      : r.visibility === 'exclusive'
      ? {
          spdx: null,
          name: 'Chỉ dùng cá nhân (công thức độc quyền)',
          terms_vi: 'Công thức thiết kế riêng cho người đặt. Chỉ dùng cho bản thân; không chia sẻ lại, không bán công thức hay sản phẩm làm từ công thức này.',
          attribution: `"${r.title_vi}" – ${r.author_display}, OpenCosmetic, phiên bản ${r.version}`,
        }
      : {
      spdx: 'CC-BY-SA-4.0',
      url: LICENSE_URL,
      attribution:
        `"${r.title_vi}" – ${r.author_display}, OpenCosmetic (${SITE_URL}/recipes/${r.slug}), phiên bản ${r.version}` +
        (r.origin && !r.is_new_version ? `; phái sinh từ "${r.origin.title_vi}" – ${r.origin.author_display} (${SITE_URL}/recipes/${r.origin.slug})` : ''),
    },
    disclaimer_vi:
      'Công thức do cộng đồng chia sẻ, chưa qua kiểm nghiệm vi sinh hay độ ổn định. Tự chịu trách nhiệm khi làm và dùng; không bán sản phẩm khi chưa đáp ứng quy định mỹ phẩm hiện hành.',
    exported_at: new Date().toISOString(),
  }
}

/** Một nút trong cây phái sinh: bản phái sinh (fork) hoặc phiên bản mới của cùng công thức. */
export type ForkNode = RelatedRecipe & { is_new_version: boolean; children: ForkNode[] }
export type ForkTree = { root: ForkNode; size: number; truncated: boolean }

const TREE_SELECT = RELATED_SELECT + ', forked_from, is_new_version'
const TREE_MAX_DEPTH = 8
const TREE_MAX_NODES = 200

/**
 * Cây phái sinh chứa công thức: đi ngược forked_from tới bản gốc xa nhất người xem thấy được,
 * rồi lấy các nhánh con theo từng tầng (một truy vấn mỗi tầng). RLS quyết định nút nào hiện ra
 * (bản nháp của người khác, công thức độc quyền của người khác bị ẩn cùng cả nhánh dưới nó).
 * Trả về null khi công thức không có bản gốc lẫn bản phái sinh.
 */
export async function loadForkTree(supabase: SupabaseClient, r: { id: string; forked_from: string | null }): Promise<ForkTree | null> {
  const toNode = (x: any): ForkNode => ({
    id: x.id, slug: x.slug, title_vi: x.title_vi, version: x.version, status: x.status,
    author_display: x.author?.display_name ?? x.author_name ?? 'Ẩn danh',
    is_new_version: !!x.is_new_version, children: [],
  })
  // 1. Đi lên tới bản gốc
  let rootId = r.id
  let parent = r.forked_from
  const seen = new Set([r.id])
  for (let i = 0; parent && i < TREE_MAX_DEPTH && !seen.has(parent); i++) {
    const { data } = await supabase.from('recipes').select('id, forked_from').eq('id', parent).maybeSingle()
    if (!data) break
    seen.add(data.id)
    rootId = data.id
    parent = data.forked_from
  }
  // 2. Lấy nút gốc và các tầng con
  const { data: rootRow } = await supabase.from('recipes').select(TREE_SELECT).eq('id', rootId).maybeSingle()
  if (!rootRow) return null
  const root = toNode(rootRow)
  const byId = new Map<string, ForkNode>([[root.id, root]])
  let level = [root.id]
  let truncated = false
  for (let depth = 0; level.length && depth < TREE_MAX_DEPTH; depth++) {
    const { data } = await supabase.from('recipes').select(TREE_SELECT).in('forked_from', level).order('created_at').limit(TREE_MAX_NODES)
    const next: string[] = []
    for (const x of (data ?? []) as any[]) {
      if (byId.has(x.id)) continue
      if (byId.size >= TREE_MAX_NODES) { truncated = true; break }
      const node = toNode(x)
      byId.get(x.forked_from)?.children.push(node)
      byId.set(node.id, node)
      next.push(node.id)
    }
    level = next
    if (depth === TREE_MAX_DEPTH - 1 && level.length) truncated = true
  }
  return byId.size > 1 ? { root, size: byId.size, truncated } : null
}
