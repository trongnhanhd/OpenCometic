import type { SupabaseClient } from '@supabase/supabase-js'
import { recipeChoices } from './batches'

export type MakeChoice = { id: string; label: string }

/**
 * Công thức chọn được khi thêm mẻ:
 *  * library: Thư viện công thức (công thức mở và premium đã xuất bản);
 *  * shared: công thức được chia sẻ riêng cho tài khoản này (công thức thiết kế riêng, đã giao).
 * Chỉ công thức đã xuất bản (quy tắc ghi mẻ của cơ sở dữ liệu).
 */
export async function loadMakeChoices(supabase: SupabaseClient, userId: string) {
  const [{ data: lib }, { data: shared }] = await Promise.all([
    supabase.from('recipes').select('id, slug, title_vi').eq('status', 'published').in('visibility', ['public', 'premium']).order('title_vi').limit(2000),
    supabase.from('recipes').select('id, slug, title_vi').eq('status', 'published').eq('visibility', 'exclusive').eq('exclusive_for', userId).order('title_vi').limit(200),
  ])
  type R = { id: string; slug: string; title_vi: string }
  return { library: recipeChoices((lib ?? []) as R[]) as MakeChoice[], shared: recipeChoices((shared ?? []) as R[]) as MakeChoice[] }
}
