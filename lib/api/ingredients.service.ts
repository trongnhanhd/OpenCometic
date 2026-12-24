import { unstable_cache, updateTag } from 'next/cache'
import { createPublicClient } from '../supabase/server'

export type TopIngredient = { rank: number; id: string; name: string; inci: string; recipeCount: number }
export type TopIngredients = { items: TopIngredient[]; cachedAt: string }

const TOP = 10
const TWO_HOURS = 2 * 60 * 60
const TAG = 'top-ingredients'

/** Số công thức mở đang đăng dùng mỗi nguyên liệu; CSDL đã đếm sẵn trong ingredient_usage nên ở đây chỉ xếp hạng. */
async function readTop(): Promise<TopIngredients> {
  const db = createPublicClient()
  const usage = await db.from('ingredient_usage').select('ingredient_id, recipe_count').gt('recipe_count', 0)
    .order('recipe_count', { ascending: false }).order('ingredient_id').limit(TOP)
  if (usage.error) throw usage.error
  const names = await db.from('ingredients').select('id, name_vi, inci_name').in('id', usage.data.map((u) => u.ingredient_id))
  if (names.error) throw names.error
  const byId = new Map(names.data.map((i) => [i.id as string, i]))
  return {
    items: usage.data.map((u, n) => ({
      rank: n + 1, id: u.ingredient_id, name: byId.get(u.ingredient_id)?.name_vi ?? u.ingredient_id, inci: byId.get(u.ingredient_id)?.inci_name ?? '', recipeCount: Number(u.recipe_count),
    })),
    cachedAt: new Date().toISOString(),
  }
}

/**
 * Lưu trong bộ đệm dùng chung của Next.js, không phải bộ nhớ của tiến trình như node-cache: Vercel chạy nhiều máy cùng lúc,
 * xoá đệm trong bộ nhớ chỉ xoá được ở một máy. Đọc lỗi thì ném ra nên không bao giờ lưu kết quả lỗi.
 * Nhãn 'ingredients': sửa tên nguyên liệu cũng làm mới bảng này.
 */
export const getTopIngredients = unstable_cache(readTop, ['top-ingredients'], { revalidate: TWO_HOURS, tags: [TAG, 'ingredients'] })

/** Gọi trong server action sau khi công thức được thêm, sửa, đăng, gỡ hoặc xoá. */
export function invalidateTopIngredients() {
  updateTag(TAG)
}
