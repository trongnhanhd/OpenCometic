/**
 * Xếp hạng theo làn da do cơ sở dữ liệu tính (rank_ingredients_for_skin, recommend_recipes_for_skin):
 * chuẩn bị tham số từ hồ sơ da và đọc kết quả.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { PREFERENCE_AVOID } from './labels.ts'
import type { ProfileInput } from './skin-research'

export type RankRow = {
  ingredient_id: string; name_vi: string; inci_name: string; functions: string[]
  comedogenic_rating: number | null; comedogenic_basis: string | null; irritation_risk: number | null; skin_benefits: string[]
  match_score: number; is_flagged: boolean; flagged_by: string[]; matched_benefits: string[]; reason_vi: string
}
export type SkinRecipe = {
  recipe_id: string; slug: string; title_vi: string; category: string; product_type: string; visibility: string
  match_score: number; verdict: string; matched_benefits: string[]; reason_vi: string
}

/** Nhóm nguyên liệu trên trang xếp hạng; `filter` là tham số p_category_filter */
export const RANK_GROUPS = [
  { code: 'tat-ca', name: 'Tổng hợp', filter: null },
  { code: 'duong-am', name: 'Chất giữ ẩm', filter: 'humectant' },
  { code: 'dau-nen', name: 'Dầu nền, bơ dưỡng', filter: 'oil' },
  { code: 'hoat-chat', name: 'Hoạt chất', filter: 'active' },
  { code: 'chiet-xuat', name: 'Chiết xuất', filter: 'botanical_extract' },
  { code: 'lam-sach', name: 'Làm sạch', filter: 'surfactant' },
  { code: 'nhu-hoa', name: 'Nhũ hoá', filter: 'emulsifier' },
  { code: 'bao-quan', name: 'Bảo quản', filter: 'preservative' },
] as const
/** Ba nhóm hiện cùng lúc ở tab Tổng hợp */
export const MAIN_GROUPS = ['hoat-chat', 'duong-am', 'dau-nen']

/** Mã chất cần tránh của hồ sơ, gồm cả ba ưu tiên cũ (không hương liệu, không tinh dầu, không dầu hạt) */
export const avoidCodes = (p?: { avoid_ingredients?: string[] | null; preferences?: string[] | null } | null): string[] =>
  [...new Set([...(p?.avoid_ingredients ?? []), ...(p?.preferences ?? []).flatMap((x) => PREFERENCE_AVOID[x] ?? [])])]

/** Tham số chung cho hai hàm. Chất tự ghi ở ô dị ứng cũng là chất cần tránh; mang thai thì tránh retinoid */
export function rankArgs(p: ProfileInput) {
  const typed = (p.allergies ?? '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)
  return {
    p_skin_type: p.skin_type,
    p_concerns: p.concerns,
    p_avoid_tags: [...new Set([...avoidCodes(p), ...(p.pregnant_or_nursing ? ['retinoid'] : []), ...(p.preferences.includes('vegan') ? ['animal'] : []), ...typed])].slice(0, 30),
    p_sensitivity: p.sensitivity,
  }
}

export async function rankIngredients(
  supabase: SupabaseClient, p: ProfileInput,
  opts: { filter?: string | null; limit?: number; worst?: boolean; ids?: string[] } = {},
): Promise<RankRow[] | null> {
  const { data, error } = await supabase.rpc('rank_ingredients_for_skin', {
    ...rankArgs(p), p_category_filter: opts.filter ?? null, p_limit: opts.limit ?? 60, p_worst_first: opts.worst ?? false, p_ids: opts.ids ?? null,
  })
  if (error) console.error('rank_ingredients_for_skin', error.message)
  return error ? null : (data as RankRow[])
}

export async function recommendRecipes(supabase: SupabaseClient, p: ProfileInput, limit = 6): Promise<SkinRecipe[] | null> {
  const { data, error } = await supabase.rpc('recommend_recipes_for_skin', { ...rankArgs(p), p_limit: limit })
  if (error) console.error('recommend_recipes_for_skin', error.message)
  return error ? null : (data as SkinRecipe[])
}
