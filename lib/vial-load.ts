import { unstable_cache } from 'next/cache'
import { createPublicClient } from './supabase/server'
import { vialLayers, type Layer, type VialItem } from './vial'

type Row = { recipe_id: string; percentage: number; ingredient: { id: string; functions: string[] | null } | null }

/** Lớp chất của các công thức mở đang đăng: dữ liệu công khai, giống nhau với mọi người xem nên lưu đệm chung 5 phút */
const cached = unstable_cache(async (ids: string[]): Promise<Record<string, Layer[]>> => {
  const { data, error } = await createPublicClient().from('recipe_items').select('recipe_id, percentage, ingredient:ingredients(id, functions)').in('recipe_id', ids).limit(1000)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  const items = new Map<string, VialItem[]>()
  for (const r of data as unknown as Row[]) {
    if (!r.ingredient) continue
    const list = items.get(r.recipe_id) ?? []
    list.push({ id: r.ingredient.id, pct: Number(r.percentage), functions: r.ingredient.functions ?? [] })
    items.set(r.recipe_id, list)
  }
  return Object.fromEntries([...items].map(([id, list]) => [id, vialLayers(list)]))
}, ['vial-layers'], { revalidate: 300, tags: ['recipes'] })

export async function loadVials(ids: string[]): Promise<Record<string, Layer[]>> {
  if (!ids.length) return {}
  try {
    return await cached([...ids].sort())
  } catch (e) {
    // Thiếu hình thì thẻ vẫn dùng được
    console.error(e)
    return {}
  }
}
