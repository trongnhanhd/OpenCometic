/**
 * Đọc gộp cho trang công thức khi đã đăng nhập. Trước đây mỗi phần của trang là một lượt gọi riêng, gần 50 lượt cho một lần mở;
 * ở đây các bảng cùng gắn với một công thức (hay một người) được đọc trong một lượt.
 * Mọi hàm nhận client của người đang xem nên RLS từng bảng vẫn quyết định họ thấy dòng nào. Chỉ hai phần cuối tệp dùng bộ đệm chung.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { cache } from 'react'
import type { RecipeReview, ReviewSummary, MyReview } from '@/components/RecipeReviews'
import { CHECK_SELECT, type MakeCheck } from './batches'
import { ENDORSEMENT_SELECT, type Endorsement } from './endorsements'
import { KIT_SELECT, type Kit } from './kits'
import type { LegalRegion } from './legal'
import { PHOTO_SELECT, type Photo } from './photos'
import { sharedCache } from './shared-cache'
import type { SkinScore } from './skin'
import { createPublicClient } from './supabase/server'

export type RecipeComment = { id: number; body: string; status: string; created_at: string; user_id: string; author: { display_name: string } | null }
export type RecipeMake = { id: number; user_id: string; batch_g: number | null; ph_measured: number | null; note: string | null; made_on: string; author: { display_name: string } | null; make_checks: MakeCheck[] }
type Stats = ReviewSummary & { avg_stars: number | null; rating_count: number; make_count: number }
export type RecipeTalk = {
  stats: Stats | null
  comments: RecipeComment[]
  reviews: RecipeReview[]
  /** Đánh giá của người đang xem */
  myRating: MyReview | null
  /** 10 mẻ mới nhất, kèm nhật ký tuần, tuần mới nhất trước */
  makes: RecipeMake[]
  makers: Set<string>
  photos: Photo[]
  endorsements: Endorsement[]
  kits: Kit[]
  isFavorite: boolean
  /** Ghi nhận hợp da của người đang xem, theo từng hồ sơ da */
  feedback: { profile_id: string; verdict: number; note: string | null; updated_at: string }[]
}
const NO_TALK: RecipeTalk = { stats: null, comments: [], reviews: [], myRating: null, makes: [], makers: new Set(), photos: [], endorsements: [], kits: [], isFavorite: false, feedback: [] }

const REVIEW = 'stars, ease, feel, stability, used_weeks, skin_type, body, status'
// Bảng được nhúng hai lần thì cả hai phải có tên riêng: dùng tên bảng thì thứ tự và giới hạn dễ gắn nhầm sang phần kia
const TALK_SELECT = `avg_stars, rating_count, make_count, avg_ease, avg_feel, avg_stability, review_count,
  comments(id, body, status, created_at, user_id, author:profiles(display_name)),
  reviews:ratings(user_id, ${REVIEW}, created_at, updated_at, author:profiles(display_name)),
  mine:ratings(${REVIEW}),
  makes:recipe_makes(id, user_id, batch_g, ph_measured, note, made_on, author:profiles(display_name), make_checks(${CHECK_SELECT})),
  makers:recipe_makes(user_id),
  recipe_photos(${PHOTO_SELECT}),
  recipe_endorsements(${ENDORSEMENT_SELECT}),
  recipe_kits(${KIT_SELECT}),
  recipe_favorites(recipe_id),
  recipe_skin_feedback(profile_id, verdict, note, updated_at)`

/** Mọi thứ cộng đồng gắn với một công thức. Lỗi thì các phần này để trống, phần còn lại của trang vẫn hiện. */
export async function loadRecipeTalk(supabase: SupabaseClient, recipeId: string, userId: string): Promise<RecipeTalk> {
  const on = (referencedTable: string, ascending = true) => ({ referencedTable, ascending })
  const { data, error } = await supabase.from('recipe_stats').select(TALK_SELECT).eq('recipe_id', recipeId)
    .order('created_at', on('comments'))
    .order('updated_at', on('reviews', false)).limit(200, { referencedTable: 'reviews' })
    .eq('mine.user_id', userId)
    .order('created_at', on('makes', false)).limit(10, { referencedTable: 'makes' })
    .order('week', on('makes.make_checks', false))
    .limit(2000, { referencedTable: 'makers' })
    .order('created_at', on('recipe_photos', false)).limit(60, { referencedTable: 'recipe_photos' })
    .order('created_at', on('recipe_endorsements'))
    .in('recipe_kits.status', ['open', 'sold_out']).order('price_vnd', on('recipe_kits')).limit(30, { referencedTable: 'recipe_kits' })
    .eq('recipe_favorites.user_id', userId)
    .eq('recipe_skin_feedback.user_id', userId)
    .maybeSingle()
  if (error) console.error('recipe_stats', error.message)
  if (!data) return NO_TALK
  const { comments, reviews, mine, makes, makers, recipe_photos, recipe_endorsements, recipe_kits, recipe_favorites, recipe_skin_feedback, ...stats } = data as unknown as Stats & {
    comments: RecipeComment[]; reviews: RecipeReview[]; mine: MyReview[]; makes: RecipeMake[]; makers: { user_id: string }[]; recipe_photos: Photo[]
    recipe_endorsements: Endorsement[]; recipe_kits: Kit[]; recipe_favorites: unknown[]; recipe_skin_feedback: RecipeTalk['feedback']
  }
  return {
    stats, comments, reviews, myRating: mine[0] ?? null, makes, makers: new Set(makers.map((m) => m.user_id)),
    photos: recipe_photos, endorsements: recipe_endorsements, kits: recipe_kits, isFavorite: recipe_favorites.length > 0, feedback: recipe_skin_feedback,
  }
}

export type MyThings = {
  collections: { id: number; title: string }[]
  equipment: string[]
  /** Nguồn riêng cho các nguyên liệu trong công thức, trừ nguồn đã bỏ */
  sources: { id: number; name: string; ingredient_id: string; stage: string }[]
}

/** Đồ riêng của người đang xem mà trang công thức cần: bộ sưu tập, dụng cụ, nguồn nguyên liệu */
export async function loadMyThings(supabase: SupabaseClient, userId: string, ingredientIds: string[]): Promise<MyThings> {
  const { data, error } = await supabase.from('profiles')
    .select('collections(id, title), user_equipment(equipment_id), my_ingredient_sources(id, name, ingredient_id, stage)')
    .eq('id', userId)
    .order('updated_at', { referencedTable: 'collections', ascending: false })
    .in('my_ingredient_sources.ingredient_id', ingredientIds).neq('my_ingredient_sources.stage', 'dropped')
    .maybeSingle()
  if (error) console.error('profiles', error.message)
  return { collections: data?.collections ?? [], equipment: (data?.user_equipment ?? []).map((x) => x.equipment_id as string), sources: data?.my_ingredient_sources ?? [] }
}

/** OpenCosmetic đóng được bộ kit cho công thức này; trang và bản đồ các bước dùng chung một lượt hỏi */
export const kitSellable = cache(async (supabase: SupabaseClient, recipeId: string): Promise<boolean> =>
  (await supabase.rpc('kit_sellable', { p_recipe_id: recipeId })).data === true)

// ---- Bộ đệm chung: chỉ dữ liệu giống hệt nhau với mọi người xem

const cachedRegions = sharedCache(async (): Promise<LegalRegion[]> => {
  const { data, error } = await createPublicClient().from('legal_regions').select('code, name_vi, framework_vi, authority_vi, limits_status')
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return data as LegalRegion[]
}, ['recipe-legal-regions'], { revalidate: 3600, tags: ['ingredients'] })

/** Khung pháp lý của các khu vực, theo mã */
export async function loadLegalRegions(): Promise<Map<string, LegalRegion>> {
  const rows = await cachedRegions().catch((e) => { console.error(e); return [] as LegalRegion[] })
  return new Map(rows.map((g) => [g.code, g]))
}

const cachedOpenScores = sharedCache(async (recipeId: string): Promise<SkinScore[]> => {
  const { data, error } = await createPublicClient().rpc('recipe_skin_scores', { p_recipe_id: recipeId })
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return (data ?? []) as SkinScore[]
}, ['recipe-open-skin-scores'], { revalidate: 300, tags: ['recipes', 'ingredients'] })

/**
 * Điểm hợp từng loại da. `open` chỉ được là true với công thức mở đang đăng: điểm của công thức Pro có tên nguyên liệu hay không
 * tuỳ gói của người xem, nên luôn đọc bằng quyền của họ và không lưu đệm.
 */
export async function loadSkinScores(supabase: SupabaseClient, recipeId: string, open: boolean): Promise<SkinScore[]> {
  if (open) return cachedOpenScores(recipeId).catch((e) => { console.error(e); return [] })
  return ((await supabase.rpc('recipe_skin_scores', { p_recipe_id: recipeId })).data ?? []) as SkinScore[]
}
