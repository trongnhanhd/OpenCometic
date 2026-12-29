import type { SupabaseClient } from '@supabase/supabase-js'
import { scopeError } from './pif-load'

export type Filed = { /** nơi xem lại */ to: string; message: string; error?: undefined } | { error: string }
type Row = { id: string; title_vi: string; author_id: string | null; visibility: string; status: string; license: string; updated_at: string }
export const FILE_COLUMNS = 'id, title_vi, author_id, visibility, status, license, updated_at'

/**
 * Nút “Lưu hồ sơ” trên bản đồ: cất công thức đang làm để bản đồ bắt đầu lại từ đầu.
 * Gói Pro thì lập hồ sơ sản phẩm (đã có hồ sơ thì giữ nguyên, không chụp đè lên phần đã điền).
 * Chưa lập được hồ sơ thì công thức của mình vẫn nằm trong Của tôi, công thức của người khác vào mục Đã lưu.
 */
export async function fileRecipe(supabase: SupabaseClient, r: Row, uid: string, isPremium: boolean): Promise<Filed> {
  const own = r.author_id === uid
  const { data: old } = await supabase.from('pif_dossiers').select('created_at').eq('recipe_id', r.id).neq('status', 'archived').order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (old) {
    // Hồ sơ đã điền dở thì không tự lập bản khác thay chỗ, chỉ nói rõ khi công thức đã sửa sau đó
    const behind = Date.parse(old.created_at as string) < Date.parse(r.updated_at)
    return {
      to: own ? '/my' : '/my/pif',
      message: `${behind
        ? `Đã lưu “${r.title_vi}”. Hồ sơ lập trước đó được giữ nguyên, chưa gồm phần công thức sửa sau ngày lập.`
        : `Hồ sơ “${r.title_vi}” đã có sẵn và được giữ nguyên.`} Bản đồ đã làm mới.`,
    }
  }
  if (isPremium && !scopeError(r, uid)) {
    const { error } = await supabase.rpc('create_pif_dossier', { p_recipe_id: r.id })
    return error ? { error: error.message } : { to: own ? '/my' : '/my/pif', message: `Đã lưu hồ sơ “${r.title_vi}”. Bản đồ đã làm mới.` }
  }
  if (own) return { to: '/my', message: `Đã lưu “${r.title_vi}” trong Của tôi. Bản đồ đã làm mới. Lập hồ sơ sản phẩm (PIF) cần gói Pro.` }
  const { error } = await supabase.from('recipe_favorites').insert({ recipe_id: r.id })
  // 23505: đã lưu từ trước
  if (error && error.code !== '23505') return { error: error.message }
  return { to: '/my/collections', message: `Đã lưu “${r.title_vi}” vào công thức yêu thích. Bản đồ đã làm mới.` }
}
