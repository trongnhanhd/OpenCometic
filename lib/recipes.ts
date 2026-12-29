import type { SupabaseClient } from '@supabase/supabase-js'
import { cache } from 'react'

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

/** Dòng công thức như CSDL trả về, chưa kèm cảnh báo: đủ để biết mã, trạng thái, tác giả và nguyên liệu mà bắt đầu đọc các phần khác */
export type RecipeRow = Recipe & { recipe_items: { percentage: number; ingredient: { id: string } }[] }

/** Đọc một lần cho cả metadata, trang và bản đồ các bước (cùng một client trong một lần dựng trang) */
export const loadRecipeRow = cache(async (supabase: SupabaseClient, slug: string): Promise<RecipeRow | null> => {
  const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT).eq('slug', slug).maybeSingle<RecipeRow>()
  if (error) throw new Error(error.message)
  return data
})

/**
 * Công thức đầy đủ. RLS quyết định người xem thấy gì: khách đọc trọn công thức mở đang đăng;
 * công thức Pro chỉ có phần giới thiệu và nhãn INCI, `phases` và `steps` rỗng.
 */
export const loadRecipe = cache(async (supabase: SupabaseClient, slug: string): Promise<FullRecipe | null> => {
  const data = await loadRecipeRow(supabase, slug)
  if (!data) return null
  const [warnings, related] = await Promise.all([loadWarnings(supabase, [data]), loadRelated(supabase, [data])])
  return shapeRecipe(data, warnings, related)
})

export const grams = (pct: number, batch: number) => Math.round(pct * batch) / 100

/** Một nút trong cây phái sinh: bản phái sinh (fork) hoặc phiên bản mới của cùng công thức. */
export type ForkNode = RelatedRecipe & { is_new_version: boolean; children: ForkNode[] }
export type ForkTree = { root: ForkNode; size: number; truncated: boolean }

const TREE_SELECT = RELATED_SELECT + ', forked_from, is_new_version'
/** Mỗi lượt đọc lấy luôn ba tầng con, và khi đi ngược thì bốn đời gốc: hầu hết cây chỉ cần một lượt */
const CHILD = 'recipes!forked_from'
const TREE_SELECT_DEEP = `${TREE_SELECT}, children:${CHILD}(${TREE_SELECT}, children:${CHILD}(${TREE_SELECT}, children:${CHILD}(${TREE_SELECT})))`
const PARENT_SELECT = 'id, forked_from, parent:forked_from(id, forked_from, parent:forked_from(id, forked_from, parent:forked_from(id, forked_from)))'
const TREE_MAX_DEPTH = 8
const TREE_MAX_NODES = 200

/**
 * Cây phái sinh chứa công thức: đi ngược forked_from tới bản gốc xa nhất người xem thấy được,
 * rồi lấy các nhánh con theo từng tầng (ba tầng đầu trong một truy vấn, sau đó mỗi tầng một truy vấn). RLS quyết định nút nào hiện ra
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
  while (parent && seen.size <= TREE_MAX_DEPTH && !seen.has(parent)) {
    const { data } = await supabase.from('recipes').select(PARENT_SELECT).eq('id', parent).maybeSingle()
    if (!data) break
    for (let x: any = data; x && seen.size <= TREE_MAX_DEPTH && !seen.has(x.id); x = x.parent) {
      seen.add(x.id)
      rootId = x.id
      parent = x.forked_from
      // Bản gốc của nó bị ẩn với người xem: dừng ở đây
      if (x.parent === null) parent = null
    }
  }
  // 2. Lấy nút gốc kèm ba tầng con
  const childrenOf = (ids: string[]) => supabase.from('recipes').select(TREE_SELECT).in('forked_from', ids).order('created_at').limit(TREE_MAX_NODES)
  const { data: rootRow } = await supabase.from('recipes').select(TREE_SELECT_DEEP).eq('id', rootId)
    .order('created_at', { referencedTable: 'children' }).order('created_at', { referencedTable: 'children.children' }).order('created_at', { referencedTable: 'children.children.children' })
    .maybeSingle<any>()
  if (!rootRow) return null
  const root = toNode(rootRow)
  const byId = new Map<string, ForkNode>([[root.id, root]])
  let level = [root.id]
  /** Các dòng con đã đọc sẵn cùng nút gốc; undefined: phải hỏi tiếp */
  let ready: any[] | undefined = rootRow.children
  let truncated = false
  for (let depth = 0; level.length && depth < TREE_MAX_DEPTH; depth++) {
    const rows: any[] = ready ?? (await childrenOf(level)).data ?? []
    const next: string[] = []
    for (const x of rows) {
      if (byId.has(x.id)) continue
      if (byId.size >= TREE_MAX_NODES) { truncated = true; break }
      const node = toNode(x)
      byId.get(x.forked_from)?.children.push(node)
      byId.set(node.id, node)
      next.push(node.id)
    }
    level = next
    ready = rows.length && rows[0].children ? rows.flatMap((x) => x.children) : undefined
    if (depth === TREE_MAX_DEPTH - 1 && level.length) truncated = true
  }
  return byId.size > 1 ? { root, size: byId.size, truncated } : null
}
