import type { SupabaseClient } from '@supabase/supabase-js'
import { recipeChoices } from './batches'

export type MakeChoice = { id: string; label: string }

/**
 * Công thức chọn được khi thêm mẻ:
 *  * library: Thư viện công thức (công thức mở và premium đã xuất bản);
 *  * shared: công thức riêng, gồm công thức chính mình soạn chưa xuất bản và công thức thiết kế riêng đã giao.
 */
export async function loadMakeChoices(supabase: SupabaseClient, userId: string) {
  const [{ data: lib }, { data: shared }, { data: mine }] = await Promise.all([
    supabase.from('recipes').select('id, slug, title_vi').eq('status', 'published').in('visibility', ['public', 'premium']).order('title_vi').limit(2000),
    supabase.from('recipes').select('id, slug, title_vi').eq('status', 'published').eq('visibility', 'exclusive').eq('exclusive_for', userId).order('title_vi').limit(200),
    supabase.from('recipes').select('id, slug, title_vi').in('status', ['draft', 'pending_review', 'rejected']).eq('author_id', userId).order('title_vi').limit(200),
  ])
  type R = { id: string; slug: string; title_vi: string }
  return { library: recipeChoices((lib ?? []) as R[]) as MakeChoice[], shared: recipeChoices([...((mine ?? []) as R[]), ...((shared ?? []) as R[])]) as MakeChoice[] }
}
