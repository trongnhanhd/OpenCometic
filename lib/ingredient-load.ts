import type { SupabaseClient } from '@supabase/supabase-js'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { Comedo, LibraryIngredient } from './ingredients'
import { readAll } from './read-all'
import type { Warning } from './recipes'
import type { Province } from './sharing'
import { createPublicClient } from './supabase/server'

/*
 * Trang nguyên liệu là trang được mở nhiều nhất, phần lớn bởi khách và công cụ tìm kiếm.
 * Khách đọc bản đệm chung; người đã đăng nhập luôn đọc thẳng, vì RLS cho họ thấy thêm phần của riêng mình.
 */

export type IngredientLimit = {
  id: string
  jurisdiction: string
  ref: string | null
  product_type: string
  max_pct: number
  basis: string
  conditions: string | null
  note: string | null
  source: { title: string; url: string | null } | null
}
export type IngredientCore = {
  ing: LibraryIngredient & Comedo
  limits: IngredientLimit[]
  traits: { traits: string[] } | null
  usedIn: { slug: string; title_vi: string; visibility: string }[]
  warnings: Warning[]
  sources: { id: string; title: string; url: string | null }[]
}

const CORE_SELECT = `id, name_vi, name_en, inci_name, is_blend, inci_components, functions, phase_hint, typical_use_min, typical_use_max, allergens, notes, origin, is_vegan, status, source_ids, comedogenic_rating, comedogenic_basis, comedogenic_note,
  regulatory_limits(id, jurisdiction, ref, product_type, max_pct, basis, conditions, note, source:sources(title, url)),
  recipe_items(recipe:recipes(slug, title_vi, status, visibility))`

type CoreRow = LibraryIngredient & Comedo & {
  regulatory_limits: IngredientLimit[]
  recipe_items: { recipe: { slug: string; title_vi: string; status: string; visibility: string } | null }[]
}

async function readCore(db: SupabaseClient, id: string): Promise<IngredientCore | null> {
  const [row, traits, warn] = await Promise.all([
    db.from('ingredients').select(CORE_SELECT).eq('id', id).limit(200, { referencedTable: 'recipe_items' }).maybeSingle(),
    db.from('ingredient_skin_traits').select('traits').eq('ingredient_id', id).maybeSingle(),
    db.from('safety_warnings').select('id, scope, target_id, severity, category, text_vi, status, created_by, created_by_name, created_at, review_note').eq('scope', 'ingredient').eq('target_id', id),
  ])
  // Lỗi thì báo, không lưu đệm trang thiếu cảnh báo hay giới hạn
  const error = row.error ?? traits.error ?? warn.error
  if (error) throw new Error(`Không đọc được nguyên liệu: ${error.message}`)
  if (!row.data) return null
  const { regulatory_limits, recipe_items, ...ing } = row.data as unknown as CoreRow
  const src = ing.source_ids.length ? await db.from('sources').select('id, title, url').in('id', ing.source_ids) : { data: [], error: null }
  if (src.error) throw new Error(`Không đọc được nguồn: ${src.error.message}`)
  const used = new Map<string, IngredientCore['usedIn'][number]>()
  for (const { recipe: r } of recipe_items) {
    if (r && r.status === 'published' && r.visibility !== 'exclusive') used.set(r.slug, { slug: r.slug, title_vi: r.title_vi, visibility: r.visibility })
  }
  return {
    ing,
    limits: [...regulatory_limits].sort((a, b) => (a.jurisdiction < b.jurisdiction ? -1 : a.jurisdiction > b.jurisdiction ? 1 : 0)),
    traits: traits.data as IngredientCore['traits'],
    usedIn: [...used.values()].sort((a, b) => a.title_vi.localeCompare(b.title_vi, 'vi')),
    warnings: (warn.data ?? []) as Warning[],
    sources: (src.data ?? []) as IngredientCore['sources'],
  }
}

// Duyệt cảnh báo, công thức hay nguyên liệu đều gọi updateTag('ingredients'), nên bản đệm được đọc lại ngay
const cachedCore = unstable_cache((id: string) => readCore(createPublicClient(), id), ['ingredient-core'], { revalidate: 3600, tags: ['ingredients'] })

/** Mã đúng dạng ing_…: đường dẫn bịa thì khỏi hỏi CSDL, cũng không làm đầy bản đệm */
export const isIngredientId = (id: string) => /^[a-z0-9_]{1,120}$/.test(id)

/** Phần chính của trang nguyên liệu; metadata và trang dùng chung một lần đọc */
export const loadIngredientCore = cache(async (db: SupabaseClient, id: string, signedIn: boolean): Promise<IngredientCore | null> => {
  if (!isIngredientId(id)) return null
  return signedIn ? readCore(db, id) : cachedCore(id)
})

/** Danh mục nhỏ, gần như không đổi */
const cachedLists = unstable_cache(async () => {
  const db = createPublicClient()
  const [regions, traits, provinces] = await Promise.all([
    db.from('legal_regions').select('code, name_vi'),
    db.from('skin_traits').select('code, name_vi'),
    db.from('vn_provinces').select('code, name_vi, region').order('position'),
  ])
  const error = regions.error ?? traits.error ?? provinces.error
  if (error) throw new Error(error.message)
  return {
    regions: regions.data as { code: string; name_vi: string }[],
    traits: traits.data as { code: string; name_vi: string }[],
    provinces: provinces.data as Province[],
  }
}, ['ingredient-lists'], { revalidate: 3600, tags: ['ingredients'] })
export const loadIngredientLists = () => cachedLists()

/** Những nguyên liệu đã có nơi bán, giá, tin chia sẻ, mua chung, nhận xét, bài viết hoặc gợi ý thay thế (phần ai cũng xem được) */
const cachedActive = unstable_cache(async () => {
  const db = createPublicClient()
  const ids = (table: string, col = 'ingredient_id', where?: [string, string]) =>
    readAll<Record<string, string | null>>((a, b) => {
      const q = db.from(table).select(col).not(col, 'is', null)
      return (where ? q.eq(where[0], where[1]) : q).order(col).range(a, b)
    }).then((r) => {
      if (r.error) throw new Error(`Không đọc được ${table}: ${(r.error as { message?: string }).message}`)
      return r.data.map((x) => x[col]!)
    })
  const all = await Promise.all([
    ids('supplier_ingredients'),
    ids('supplier_price_stats'),
    ids('supplier_listings', 'ingredient_id', ['status', 'visible']),
    ids('ingredient_offers', 'ingredient_id', ['status', 'open']),
    ids('group_buys', 'ingredient_id', ['status', 'open']),
    ids('ingredient_reviews'),
    ids('forum_posts', 'ingredient_id', ['status', 'visible']),
    ids('ingredient_substitutes'),
    ids('ingredient_substitutes', 'substitute_id'),
  ])
  return [...new Set(all.flat())]
}, ['ingredient-active'], { revalidate: 300 })

/** Nguyên liệu này có phần cộng đồng hoặc mua bán nào để đọc không. Đọc lỗi thì coi như có, để trang tự hỏi CSDL. */
export async function hasActivity(id: string) {
  try {
    return (await cachedActive()).includes(id)
  } catch (error) {
    console.error(error)
    return true
  }
}
