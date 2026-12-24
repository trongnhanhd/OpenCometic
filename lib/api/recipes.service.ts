import type { SupabaseClient } from '@supabase/supabase-js'
import { rankArgs } from '../skin-rank.ts'
import type { ProfileInput } from '../skin-research'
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
  /** Điểm hợp da 0–100, chỉ có khi lọc theo loại da */
  skinFit: { score: number; verdict: string } | null
  /** Điểm và cảnh báo theo làn da của người xem, chỉ có khi truyền `skin` */
  skinMatch?: { score: number | null; warning: string | null }
}
export type RecipePage = { items: RecipeCard[]; page: number; limit: number; total: number; totalPages: number }

/** Một dòng do search_recipes() trả về */
type Row = {
  id: string; slug: string; title_vi: string; title_en: string | null; description_vi: string | null
  category: string; product_type: string; difficulty: string
  skin_types: string[]; target_regions: string[]; tags: string[]; allergen_flags: string[]
  is_pro: boolean; rating_avg: number | null; rating_count: number; make_count: number
  skin_score: number | null; skin_verdict: string | null
  skin_match_score: number | null; skin_warning: string | null
}

export type RecipeSearch = {
  category?: string
  /** Chỉ giữ công thức đạt từ mức "Cân nhắc" với loại da này */
  skinType?: string
  /** Công thức phải đạt ở mọi khu vực, có đủ mọi tag */
  regions?: string[]
  tags?: string[]
  difficulty?: string
  search?: string
  isPro?: boolean
  /** Bỏ trống: xếp theo độ hợp da khi có skinType, còn lại theo tên */
  sort?: RecipeQuery['sort'] | 'skin_match'
  /** Làn da của người xem: chấm từng thẻ, không lọc bớt */
  skin?: ProfileInput
  limit: number
  offset?: number
}

/**
 * Danh sách thẻ công thức và tổng số, trong một lần gọi CSDL. Trang chủ và GET /api/recipes dùng chung nên luôn cho cùng kết quả.
 * Điều kiện để trống thì không gửi, CSDL dùng giá trị mặc định.
 */
export async function searchRecipes(db: SupabaseClient, f: RecipeSearch): Promise<{ items: RecipeCard[]; total: number }> {
  const mine = f.skin && rankArgs(f.skin)
  const { data, error } = await db.rpc('search_recipes', {
    p_category: f.category || undefined,
    p_skin_type: f.skinType || undefined,
    p_region: f.regions?.length ? f.regions : undefined,
    p_difficulty: f.difficulty || undefined,
    p_tags: f.tags?.length ? f.tags : undefined,
    p_search: f.search || undefined,
    p_sort: f.sort,
    p_is_pro: f.isPro,
    p_limit: f.limit,
    p_offset: f.offset ?? 0,
    ...(mine && { p_user_skin_type: mine.p_skin_type, p_user_concerns: mine.p_concerns, p_user_avoid_tags: mine.p_avoid_tags, p_user_sensitivity: mine.p_sensitivity }),
  })
  if (error) throw error
  const { items, total_count } = data as { items: Row[]; total_count: number }
  return { items: items.map(toCard), total: total_count }
}

export async function listRecipes(db: SupabaseClient, { region, page, limit, ...q }: RecipeQuery): Promise<RecipePage> {
  const { items, total } = await searchRecipes(db, { ...q, regions: region ? [region] : [], limit, offset: (page - 1) * limit })
  return { items, page, limit, total, totalPages: Math.ceil(total / limit) }
}

const toCard = (r: Row): RecipeCard => ({
  id: r.id, slug: r.slug, title: r.title_vi, titleEn: r.title_en, description: r.description_vi,
  category: r.category, productType: r.product_type, difficulty: r.difficulty,
  skinTypes: r.skin_types, regions: r.target_regions, tags: r.tags, allergens: r.allergen_flags, isPro: r.is_pro,
  rating: { average: r.rating_avg, count: r.rating_count },
  makeCount: r.make_count,
  skinFit: r.skin_score === null ? null : { score: r.skin_score, verdict: r.skin_verdict ?? '' },
  ...((r.skin_match_score ?? r.skin_warning ?? null) !== null && { skinMatch: { score: r.skin_match_score, warning: r.skin_warning } }),
})
