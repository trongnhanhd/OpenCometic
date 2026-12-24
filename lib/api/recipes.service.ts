import type { SupabaseClient } from '@supabase/supabase-js'
import { plainPatterns } from '../search.ts'
import type { RecipeQuery } from './recipe-query.ts'

/** Đủ để vẽ một thẻ công thức; không có thành phần, tỷ lệ hay các bước */
export type RecipeCard = {
  id: string
  slug: string
  title: string
  titleEn: string | null
  description: string | null
  category: string
  productType: string
  difficulty: string
  skinTypes: string[]
  regions: string[]
  tags: string[]
  allergens: string[]
  isPro: boolean
  rating: { average: number | null; count: number }
  makeCount: number
}
export type RecipePage = { items: RecipeCard[]; page: number; limit: number; total: number; totalPages: number }

type Row = {
  skin_types: string[]; target_regions: string[]; tags: string[]; is_pro: boolean
  rating_avg: number | null; rating_count: number; make_count: number
  recipe: { id: string; slug: string; title_vi: string; title_en: string | null; description_vi: string | null; category: string; product_type: string; difficulty: string; allergen_flags: string[] }
}

const CARD = 'skin_types, target_regions, tags, is_pro, rating_avg, rating_count, make_count, '
  + 'recipe:recipes!inner(id, slug, title_vi, title_en, description_vi, category, product_type, difficulty, allergen_flags)'

/**
 * Lọc, xếp và phân trang ngay trong CSDL. recipe_facets có chỉ mục cho từng điều kiện và chỉ chứa công thức đang đăng;
 * phần chữ lấy kèm từ recipes trong cùng một lượt đọc.
 */
export async function listRecipes(db: SupabaseClient, q: RecipeQuery): Promise<RecipePage> {
  const select = (head: boolean) => {
    let s = db.from('recipe_facets').select(CARD, { count: 'exact', head })
    if (q.isPro !== undefined) s = s.eq('is_pro', q.isPro)
    if (q.category) s = s.eq('category', q.category)
    if (q.difficulty) s = s.eq('difficulty', q.difficulty)
    // Công thức ghi "mọi loại da" hợp với loại da nào cũng được
    if (q.skinType) s = s.overlaps('skin_types', [q.skinType, 'all'])
    if (q.region) s = s.contains('target_regions', [q.region])
    if (q.tags.length) s = s.contains('tags', q.tags)
    if (q.search) s = s.ilikeAnyOf('recipe.search_plain', plainPatterns(q.search))
    return s
  }
  const page = (items: RecipeCard[], total: number): RecipePage => ({ items, page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) })

  let list = select(false)
  // Chưa có đánh giá thì xếp cuối; bằng điểm thì nhiều đánh giá hơn đứng trước
  if (q.sort === 'rating') list = list.order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false })
  const from = (q.page - 1) * q.limit
  const { data, error, count, status } = await list.order('title_vi').order('recipe_id').range(from, from + q.limit - 1)
  if (status === 416) {
    // Trang vượt quá trang cuối: PostgREST báo lỗi 416, ở đây là danh sách rỗng kèm tổng số đúng
    const all = await select(true)
    if (all.error) throw all.error
    return page([], all.count ?? 0)
  }
  if (error) throw error
  return page(((data ?? []) as unknown as Row[]).map(toCard), count ?? 0)
}

const toCard = ({ recipe: r, ...f }: Row): RecipeCard => ({
  id: r.id, slug: r.slug, title: r.title_vi, titleEn: r.title_en, description: r.description_vi,
  category: r.category, productType: r.product_type, difficulty: r.difficulty,
  skinTypes: f.skin_types, regions: f.target_regions, tags: f.tags, allergens: r.allergen_flags, isPro: f.is_pro,
  rating: { average: f.rating_avg === null ? null : Number(f.rating_avg), count: f.rating_count },
  makeCount: f.make_count,
})
