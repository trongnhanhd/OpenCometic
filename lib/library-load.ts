import { unstable_cache } from 'next/cache'
import type { LibraryIngredient } from './ingredients'
import { readAll } from './read-all'
import { plainPatterns } from './search'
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
