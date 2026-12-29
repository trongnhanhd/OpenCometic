import { loadRecipeJourney } from './journey-load'
import { loadRecipe } from './recipes'
import { getAuth, getViewer } from './supabase/server'

/** Người xem và công thức của một trang /recipes/[slug]/…, đọc cùng lúc. `journey`: trang có thẻ RecipeJourney thì đọc luôn bản đồ. */
export async function loadRecipePage(slug: string, journey = false) {
  const { supabase } = await getAuth()
  if (journey) preloadJourney(slug)
  const [viewer, r] = await Promise.all([getViewer(), loadRecipe(supabase, slug)])
  return { ...viewer, r }
}

/** Công thức cho generateMetadata: chung một lượt đọc với trang */
export const recipeForMeta = async (slug: string) => loadRecipe((await getAuth()).supabase, slug)

/** Bắt đầu đọc bản đồ các bước mà không chờ; thẻ RecipeJourney ở cuối trang dùng lại đúng lượt đọc này */
export function preloadJourney(slug: string) {
  loadRecipeJourney(slug).catch(() => { /* thẻ RecipeJourney tự báo lỗi khi đọc lại kết quả này */ })
}
