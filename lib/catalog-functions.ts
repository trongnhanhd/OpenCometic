import { extraFns } from './function-search'
import { inciKey } from './propose-suggest'
import { readAll } from './read-all'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'

export type CatalogFunctions = { inci_key: string; functions: string[]; popularity_rank: number }
const cachedCatalog = sharedCache(async (from: number, to: number): Promise<CatalogFunctions[]> => {
  const { data, error } = await createPublicClient().from('inci_catalog').select('inci_key, functions, popularity_rank').order('inci_key').range(from, to)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return data as CatalogFunctions[]
}, ['catalog-functions'], { revalidate: 86400, tags: ['ingredients'] })

/** Chức năng CosIng của cả danh mục INCI, lưu đệm một ngày. Lỗi thì ném ra */
export const loadCatalogFunctions = async () => (await readAll<CatalogFunctions>(async (a, b) => ({ data: await cachedCatalog(a, b), error: null }))).data

/**
 * Gắn thêm các chức năng `fns` (loại chưa ghi trong thư viện, EXTRA_FUNCTION) cho nguyên liệu, dựa vào danh mục CosIng.
 * Danh mục đọc lỗi thì giữ nguyên danh sách: tìm theo tên vẫn dùng được.
 */
export async function withExtraFns<T extends { inci_name: string; functions: string[] }>(rows: T[], fns: string[]): Promise<T[]> {
  if (!fns.length) return rows
  try {
    const catalog = new Map((await loadCatalogFunctions()).map((c) => [c.inci_key, c.functions]))
    return rows.map((i) => {
      const more = extraFns(fns, catalog.get(inciKey(i.inci_name)) ?? []).filter((f) => !i.functions.includes(f))
      return more.length ? { ...i, functions: [...i.functions, ...more] } : i
    })
  } catch (e) {
    console.error(e)
    return rows
  }
}
