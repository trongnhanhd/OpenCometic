import { redirect } from 'next/navigation'
import { loadRecipeJourney } from './journey-load'
import { loadRecipe } from './recipes'
import { needsRules } from './rules'
import { getAuth, getViewer } from './supabase/server'

/**
 * Người xem và công thức của một trang /recipes/[slug]/…, đọc cùng lúc. `journey`: trang có thẻ RecipeJourney thì đọc luôn bản đồ.
 * Công thức mở mà người xem chưa đồng ý quy tắc cộng đồng thì về trang công thức, nơi có lời mời. `buying`: trang đặt mua, không chặn.
 */
export async function loadRecipePage(slug: string, journey = false, buying = false) {
  const { supabase } = await getAuth()
  if (journey) preloadJourney(slug)
  const [viewer, r] = await Promise.all([getViewer(), loadRecipe(supabase, slug)])
  if (r && !buying && needsRules(r, viewer)) redirect(`/recipes/${r.slug}#bang-thanh-phan`)
  return { ...viewer, r }
}

/** Công thức cho generateMetadata: chung một lượt đọc với trang */
export const recipeForMeta = async (slug: string) => loadRecipe((await getAuth()).supabase, slug)

/** Bắt đầu đọc bản đồ các bước mà không chờ; thẻ RecipeJourney ở cuối trang dùng lại đúng lượt đọc này */
export function preloadJourney(slug: string) {
  loadRecipeJourney(slug).catch(() => { /* thẻ RecipeJourney tự báo lỗi khi đọc lại kết quả này */ })
}
