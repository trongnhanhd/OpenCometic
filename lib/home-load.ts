import { searchRecipes } from './api/recipes.service'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'

/**
 * Bốn lượt đọc của trang chủ mà ai xem cũng ra cùng kết quả, lưu đệm chung 5 phút: khi máy quét hay nhiều khách cùng mở trang chủ
 * thì cơ sở dữ liệu không phải trả lời từng lượt. Hết hạn thì Next vẫn đưa bản cũ trong lúc đọc lại, nên cơ sở dữ liệu nghẽn
 * thì trang chủ vẫn hiện. Đăng, gỡ, sửa công thức và đánh giá thì làm mới ngay qua nhãn 'recipes' (refreshRecipes).
 */

export type HeroRecipe = { id: string; slug: string; title_vi: string; category: string; product_type: string }
export type Rated = { rating_avg: number; rating_count: number; recipe: { id: string; slug: string; title_vi: string } }

const cachedTags = sharedCache(async () => {
  const { data, error } = await createPublicClient().from('tags').select('id, label_vi').order('group').order('label_vi')
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return data as { id: string; label_vi: string }[]
}, ['home-tags'], { revalidate: 300, tags: ['recipes'] })

const cachedHero = sharedCache(async () => {
  const { data, error } = await createPublicClient().from('recipes').select('id, slug, title_vi, category, product_type').eq('status', 'published').eq('visibility', 'public').order('slug').limit(100)
  if (error) throw new Error(error.message)
  return data as HeroRecipe[]
}, ['home-hero'], { revalidate: 300, tags: ['recipes'] })

const cachedRated = sharedCache(async () => {
  const { data, error } = await createPublicClient().from('recipe_facets').select('rating_avg, rating_count, recipe:recipes!inner(id, slug, title_vi)').eq('is_pro', false).not('rating_avg', 'is', null)
    .order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false }).order('title_vi').order('recipe_id').limit(10)
  if (error) throw new Error(error.message)
  return data as unknown as Rated[]
}, ['home-rated'], { revalidate: 300, tags: ['recipes'] })

/** Lỗi thì phần đó để trống, không làm hỏng cả trang chủ */
const orEmpty = async <T>(read: () => Promise<T[]>): Promise<T[]> => {
  try {
    return await read()
  } catch (error) {
    console.error(error)
    return []
  }
}

export const loadHomeTags = () => orEmpty(cachedTags)
export const loadHeroRecipes = () => orEmpty(cachedHero)
export const loadTopRated = () => orEmpty(cachedRated)

/** Trang đầu của thư viện mở khi chưa lọc, dành cho khách chưa chọn làn da. Lỗi thì ném ra để trang báo. */
export const loadFirstPage = sharedCache(async (limit: number) => {
  try {
    return await searchRecipes(createPublicClient(), { isPro: false, limit })
  } catch (e) {
    throw new Error((e as { message: string }).message) // lỗi của Supabase không phải Error; ném ra thì không được lưu đệm
  }
}, ['home-first-page'], { revalidate: 300, tags: ['recipes'] })
