import { refreshTag } from './shared-cache'
import { MAX_LINKS, type StoredLink } from './buy-links'
import { BUY_LINKS_TAG } from './buy-links-load'
import { isBanned } from './ingredients'
import { getViewer } from './supabase/server'

/** Đọc link hiện có của một món, sửa rồi ghi lại. Trả câu báo lỗi, hoặc danh sách mới. Quyền ghi do CSDL kiểm tra: chỉ quản trị viên. */
export async function editLinks(table: 'ingredients' | 'equipment', id: string, change: (links: StoredLink[]) => StoredLink[]): Promise<{ error: string } | { links: StoredLink[] }> {
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return { error: 'Chỉ quản trị viên sửa được link mua.' }
  const { data } = table === 'equipment'
    ? await supabase.from('equipment').select('affiliate_links').eq('id', id).maybeSingle()
    : await supabase.from('ingredients').select('affiliate_links, typical_use_max').eq('id', id).eq('status', 'approved').maybeSingle()
  const row = data as { affiliate_links: StoredLink[]; typical_use_max?: number | null } | null
  if (!row) return { error: 'Không tìm thấy món này trong thư viện.' }
  const links = change(row.affiliate_links)
  if (links.length > row.affiliate_links.length && isBanned({ typical_use_max: row.typical_use_max ?? null })) return { error: 'Chất này bị cấm hoặc không được tự pha nên không gắn link mua.' }
  if (links.length > MAX_LINKS) return { error: `Mỗi món có tối đa ${MAX_LINKS} link. Hãy xoá bớt một link cũ.` }
  const { data: saved, error } = await supabase.from(table).update({ affiliate_links: links }).eq('id', id).select('id')
  if (error || !saved?.length) return { error: error?.message ?? 'Chưa lưu được link.' }
  refreshTag(BUY_LINKS_TAG)
  return { links }
}
