import { updateTag } from 'next/cache'
import { sharedCache } from '../shared-cache'
import { createPublicClient } from '../supabase/server'

export type TopIngredient = { rank: number; id: string; name: string; inci: string; recipeCount: number }
export type TopIngredients = { items: TopIngredient[]; cachedAt: string }

const TWO_HOURS = 2 * 60 * 60
const TAG = 'top-ingredients'

/** Đọc bảng dựng sẵn mv_top_ingredients; CSDL tự cập nhật bảng này khi mười nguyên liệu đầu thay đổi. */
async function readTop(): Promise<TopIngredients> {
  const { data, error } = await createPublicClient().from('mv_top_ingredients').select('rank, ingredient_id, name_vi, inci_name, recipe_count').order('rank')
  if (error) throw error
  return {
    items: data.map((i) => ({ rank: i.rank, id: i.ingredient_id, name: i.name_vi, inci: i.inci_name, recipeCount: i.recipe_count })),
    cachedAt: new Date().toISOString(),
  }
}

/**
 * Lưu trong bộ đệm dùng chung của Next.js, không phải bộ nhớ của tiến trình như node-cache: nơi chạy trang mở nhiều máy cùng lúc,
 * xoá đệm trong bộ nhớ chỉ xoá được ở một máy. Đọc lỗi thì ném ra nên không bao giờ lưu kết quả lỗi.
 * Nhãn 'ingredients': sửa tên nguyên liệu cũng làm mới bảng này.
 */
export const getTopIngredients = sharedCache(readTop, ['top-ingredients'], { revalidate: TWO_HOURS, tags: [TAG, 'ingredients'] })

/** Gọi trong server action sau khi công thức được thêm, sửa, đăng, gỡ hoặc xoá. */
export function invalidateTopIngredients() {
  updateTag(TAG)
  refreshRecipes()
}

/** Làm mới danh sách, bảng xếp hạng và hình lọ trên trang chủ (lib/home-load.ts, lib/vial-load.ts); gọi riêng khi chỉ đánh giá thay đổi. */
export function refreshRecipes() {
  updateTag('recipes')
}
