import { unstable_cache } from 'next/cache'
import type { LibraryIngredient, ReviewStats } from './ingredients'
import { readAll } from './read-all'
import { plainPatterns } from './search'
import { PRICE_STAT_SELECT, type PriceStat } from './suppliers'
import { createPublicClient } from './supabase/server'

export type LibraryFilter = { q: string; fn: string | null; ban: boolean }

/** Một khúc tối đa 1000 dòng của thư viện nguyên liệu đã duyệt (dữ liệu công khai) */
async function readChunk({ q, fn, ban }: LibraryFilter, from: number, to: number): Promise<LibraryIngredient[]> {
  let query = createPublicClient()
    .from('ingredients')
    .select('id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, allergens, is_vegan')
    .eq('status', 'approved')
    .order('name_vi')
    .order('id')
  if (q) query = query.ilikeAnyOf('search_plain', plainPatterns(q))
  if (fn) query = query.contains('functions', [fn])
  if (ban) query = query.eq('typical_use_max', 0)
  else if (!q) query = query.or('typical_use_max.is.null,typical_use_max.gt.0')
  const { data, error } = await query.range(from, to)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return (data ?? []) as LibraryIngredient[]
}

// Lưu đệm theo từng khúc vì mỗi mục đệm tối đa 2 MB
const cachedChunk = unstable_cache(readChunk, ['library-chunk'], { revalidate: 300, tags: ['ingredients'] })

/**
 * Danh sách nguyên liệu cho trang thư viện. Khi duyệt (không gõ tìm kiếm) thì dùng bản đệm chung 5 phút;
 * từ khoá tìm kiếm là vô hạn nên luôn đọc thẳng.
 */
export async function readLibrary(f: LibraryFilter) {
  const read = f.q ? readChunk : cachedChunk
  const { data, error } = await readAll<LibraryIngredient>(async (from, to) => {
    try {
      return { data: await read(f, from, to), error: null }
    } catch (error) {
      return { data: null, error }
    }
  })
  return { data, error: error as Error | null }
}

export type LibraryStats = { banned: number; stats: Pick<ReviewStats, 'ingredient_id' | 'review_count' | 'avg_stars'>[]; prices: PriceStat[]; sellers: { ingredient_id: string }[] }

const cachedStats = unstable_cache(async (): Promise<LibraryStats> => {
  const db = createPublicClient()
  const [banned, stats, prices, sellers] = await Promise.all([
    db.from('ingredients').select('id', { count: 'exact', head: true }).eq('status', 'approved').eq('typical_use_max', 0),
    db.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
    db.from('supplier_price_stats').select(PRICE_STAT_SELECT),
    db.from('supplier_ingredients').select('ingredient_id'),
  ])
  const error = banned.error ?? stats.error ?? prices.error ?? sellers.error
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return {
    banned: banned.count ?? 0,
    stats: stats.data as LibraryStats['stats'],
    prices: prices.data as unknown as PriceStat[],
    sellers: sellers.data as LibraryStats['sellers'],
  }
}, ['library-stats'], { revalidate: 300, tags: ['ingredients'] })

/** Số chất bị cấm, điểm đánh giá, giá và nơi bán cho cả thư viện; giống nhau với mọi người xem nên lưu đệm chung 5 phút */
export async function loadLibraryStats(): Promise<LibraryStats> {
  try {
    return await cachedStats()
  } catch (error) {
    console.error(error)
    return { banned: 0, stats: [], prices: [], sellers: [] }
  }
}
