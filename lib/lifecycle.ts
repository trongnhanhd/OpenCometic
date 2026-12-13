import type { SupabaseClient } from '@supabase/supabase-js'
import { loadRecipe, type FullRecipe } from './recipes'
import { diffFields, diffItems, diffLines, type ItemDiff } from './compare'

/**
 * Vòng đời công thức: chuỗi phiên bản của cùng một tác giả
 * (bản cũ --superseded_by--> bản mới; bản mới --forked_from + is_new_version--> bản cũ),
 * cộng phản hồi cộng đồng và nhật ký mẻ theo từng phiên bản.
 */

type ChainRow = { id: string; slug: string; version: number; status: string; forked_from: string | null; superseded_by: string | null; is_new_version: boolean; created_at: string }
const CHAIN_SELECT = 'id, slug, version, status, forked_from, superseded_by, is_new_version, created_at'

export type VersionStats = { ratings: number; stars: number | null; feel: number | null; stability: number | null; ease: number | null; makes: number; makers: number }
export type VersionEntry = {
  recipe: FullRecipe
  stats: VersionStats
  /** So với phiên bản liền trước trong chuỗi; null với phiên bản đầu */
  changes: { items: ItemDiff[]; fields: { label: string; before: string; after: string }[]; stepsAdded: number; stepsRemoved: number } | null
}

const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null)
  return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 : null
}

/** Chuỗi phiên bản chứa công thức này, từ cũ đến mới. Bản người xem không được đọc thì RLS tự bỏ. */
export async function loadVersionChain(supabase: SupabaseClient, start: { id: string; forked_from: string | null; superseded_by: string | null; is_new_version: boolean }): Promise<ChainRow[]> {
  const rows = new Map<string, ChainRow>()
  const one = async (id: string) => {
    if (rows.has(id)) return rows.get(id)!
    const { data } = await supabase.from('recipes').select(CHAIN_SELECT).eq('id', id).maybeSingle()
    if (data) rows.set(id, data as ChainRow)
    return (data as ChainRow | null) ?? null
  }
  let cur = await one(start.id)
  if (!cur) return []
  // Lùi về bản đầu
  for (let i = 0; i < 50 && cur?.is_new_version && cur.forked_from; i++) {
    const prev: ChainRow | null = await one(cur.forked_from)
    if (!prev) break
    cur = prev
  }
  const chain: ChainRow[] = []
  // Tiến tới bản mới nhất: superseded_by, hoặc bản mới đang soạn (chỉ tác giả/điều hành viên thấy)
  for (let i = 0; i < 50 && cur; i++) {
    chain.push(cur)
    let next: ChainRow | null = cur.superseded_by ? await one(cur.superseded_by) : null
    if (!next) {
      const { data } = await supabase.from('recipes').select(CHAIN_SELECT).eq('forked_from', cur.id).eq('is_new_version', true).order('created_at', { ascending: false }).limit(1)
      next = (data?.[0] as ChainRow | undefined) ?? null
    }
    if (!next || chain.some((c) => c.id === next!.id)) break
    cur = next
  }
  return chain
}

export async function loadLifecycle(supabase: SupabaseClient, r: FullRecipe): Promise<VersionEntry[]> {
  const chain = await loadVersionChain(supabase, r)
  const recipes = (await Promise.all(chain.map((c) => (c.id === r.id ? r : loadRecipe(supabase, c.slug))))).filter((x): x is FullRecipe => !!x)
  const ids = recipes.map((x) => x.id)
  const [{ data: ratings }, { data: makes }] = await Promise.all([
    supabase.from('ratings').select('recipe_id, stars, feel, stability, ease').in('recipe_id', ids).eq('status', 'visible'),
    supabase.from('recipe_makes').select('recipe_id, user_id').in('recipe_id', ids),
  ])
  return recipes.map((rec, i) => {
    const rs = (ratings ?? []).filter((x) => x.recipe_id === rec.id)
    const ms = (makes ?? []).filter((x) => x.recipe_id === rec.id)
    const prev = i > 0 ? recipes[i - 1] : null
    let changes: VersionEntry['changes'] = null
    if (prev) {
      const steps = diffLines(prev.steps.map((s) => s.text_vi), rec.steps.map((s) => s.text_vi))
      changes = {
        items: diffItems(prev, rec).filter((d) => d.kind !== 'same'),
        fields: diffFields(prev, rec).filter((f) => f.label !== 'Tên'),
        stepsAdded: steps.filter((s) => s.kind === 'added').length,
        stepsRemoved: steps.filter((s) => s.kind === 'removed').length,
      }
    }
    return {
      recipe: rec,
      changes,
      stats: {
        ratings: rs.length,
        stars: avg(rs.map((x) => x.stars)),
        feel: avg(rs.map((x) => x.feel)),
        stability: avg(rs.map((x) => x.stability)),
        ease: avg(rs.map((x) => x.ease)),
        makes: ms.length,
        makers: new Set(ms.map((x) => x.user_id)).size,
      },
    }
  })
}

/** Bảng tiến hoá thành phần: mỗi nguyên liệu một dòng, mỗi phiên bản một cột (% gộp mọi pha). */
export type EvolutionRow = { id: string; name: string; cells: (number | null)[]; qs: boolean }
export function evolution(versions: FullRecipe[]): EvolutionRow[] {
  const rows = new Map<string, EvolutionRow & { order: number }>()
  let order = 0
  // Thứ tự: theo bản mới nhất, chất đã bỏ xếp cuối
  for (const [vi, v] of [...versions.entries()].reverse()) {
    for (const p of v.phases) for (const it of p.items) {
      const row = rows.get(it.ingredient.id) ?? { id: it.ingredient.id, name: it.ingredient.name_vi, cells: versions.map(() => null), qs: false, order: order++ }
      row.cells[vi] = Math.round(((row.cells[vi] ?? 0) + Number(it.percentage)) * 1000) / 1000
      row.qs = row.qs || it.is_qs
      rows.set(it.ingredient.id, row)
    }
  }
  return [...rows.values()].sort((a, b) => a.order - b.order).map(({ order: _o, ...r }) => r)
}

/** Giai đoạn vòng đời để vẽ thanh tiến trình */
export const STAGES = [
  { id: 'draft', label: 'Soạn nháp', hint: 'Tác giả soạn và thử mẻ' },
  { id: 'pending_review', label: 'Chờ duyệt', hint: 'Điều hành viên kiểm tra an toàn và cảnh báo' },
  { id: 'published', label: 'Xuất bản', hint: 'Cộng đồng làm theo, đánh giá, ghi mẻ' },
  { id: 'improve', label: 'Cải tiến', hint: 'Tạo phiên bản mới từ phản hồi' },
  { id: 'archived', label: 'Lưu trữ', hint: 'Đã có phiên bản mới thay thế' },
] as const

export function stageIndex(r: { status: string; superseded_by: string | null }, hasDraftNext: boolean): number {
  if (r.status === 'archived') return 4
  if (r.status === 'published') return hasDraftNext ? 3 : 2
  if (r.status === 'pending_review') return 1
  return 0
}
