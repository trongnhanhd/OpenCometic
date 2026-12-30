import { loadApproved } from './approved-ingredients'
import type { LibraryIngredient, ReviewStats } from './ingredients'
import { readAll } from './read-all'
import { plainPatterns } from './search'
import { sharedCache } from './shared-cache'
import { PRICE_STAT_SELECT, type PriceStat } from './suppliers'
import { createPublicClient } from './supabase/server'

export type LibraryFilter = { q: string; /** chỉ lấy chất cấm; bỏ qua khi đang tìm */ ban: boolean }

/** Một khúc tối đa 1000 dòng nguyên liệu đã duyệt khớp từ khoá (dữ liệu công khai) */
async function searchChunk(q: string, from: number, to: number): Promise<LibraryIngredient[]> {
  const { data, error } = await createPublicClient()
    .from('ingredients')
    .select('id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, allergens, is_vegan')
    .eq('status', 'approved')
    .ilikeAnyOf('search_plain', plainPatterns(q))
    .order('name_vi')
    .order('id')
    .range(from, to)
  if (error) throw new Error(error.message)
  return (data ?? []) as LibraryIngredient[]
}

/**
 * Danh sách nguyên liệu cho trang thư viện; lọc theo nhóm và chức năng làm sau trong bộ nhớ (lib/ingredient-library.ts).
 * Khi duyệt (không gõ tìm kiếm) thì lọc từ bản đệm chung của loadApproved (cùng thứ tự, đủ các cột ở đây), để cả trang chỉ tải thư viện
 * về một lần; từ khoá tìm kiếm là vô hạn nên luôn đọc thẳng.
 */
export async function readLibrary({ q, ban }: LibraryFilter): Promise<{ data: LibraryIngredient[]; error: Error | null }> {
  if (!q) {
    const { data, error } = await loadApproved()
    return { data: data.filter((i) => (i.typical_use_max === 0) === ban) as unknown as LibraryIngredient[], error }
  }
  const { data, error } = await readAll<LibraryIngredient>(async (from, to) => {
    try {
      return { data: await searchChunk(q, from, to), error: null }
    } catch (error) {
      return { data: null, error }
    }
  })
  return { data, error: error as Error | null }
}

export type LibraryStats = { /** Số công thức đang mở có dùng từng nguyên liệu */ used: { ingredient_id: string; recipe_count: number }[]; stats: Pick<ReviewStats, 'ingredient_id' | 'review_count' | 'avg_stars'>[]; prices: PriceStat[]; sellers: { ingredient_id: string }[] }

const cachedStats = sharedCache(async (): Promise<LibraryStats> => {
  const db = createPublicClient()
  const [used, stats, prices, sellers] = await Promise.all([
    db.from('ingredient_usage_counts').select('ingredient_id, recipe_count').gt('recipe_count', 0).order('recipe_count', { ascending: false }).limit(1000),
    db.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
    db.from('supplier_price_stats').select(PRICE_STAT_SELECT),
    db.from('supplier_ingredients').select('ingredient_id'),
  ])
  const error = used.error ?? stats.error ?? prices.error ?? sellers.error
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return {
    used: used.data as LibraryStats['used'],
    stats: stats.data as LibraryStats['stats'],
    prices: prices.data as unknown as PriceStat[],
    sellers: sellers.data as LibraryStats['sellers'],
  }
}, ['library-stats-2'], { revalidate: 1800, tags: ['ingredients'] })

/** Số công thức dùng tới, điểm đánh giá, giá và nơi bán cho cả thư viện; giống nhau với mọi người xem nên lưu đệm chung 30 phút */
export async function loadLibraryStats(): Promise<LibraryStats> {
  try {
    return await cachedStats()
  } catch (error) {
    console.error(error)
    return { used: [], stats: [], prices: [], sellers: [] }
  }
}
