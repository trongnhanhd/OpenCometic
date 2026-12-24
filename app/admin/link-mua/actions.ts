'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { MAX_LINKS, PLATFORM, dropLink, putLink, readShopUrl, setActive, type BuyLink, type StoredLink } from '@/lib/buy-links'
import { BUY_LINKS_TAG } from '@/lib/buy-links-load'
import { setFlash } from '@/lib/flash'
import { isBanned } from '@/lib/ingredients'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(table: string, kind: 'ok' | 'err', message: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/link-mua')
  redirect(`/admin/link-mua${table === 'equipment' ? '?loai=dung-cu' : ''}`)
}

/** Đọc link hiện có, sửa rồi ghi lại. Quyền ghi do CSDL kiểm tra: chỉ quản trị viên. */
async function edit(form: FormData, change: (links: StoredLink[]) => StoredLink[], ok: string): Promise<never> {
  const table = str(form, 'loai') === 'equipment' ? 'equipment' : 'ingredients'
  const id = str(form, 'id')
  if (!id) return done(table, 'err', 'Hãy chọn một món trong danh sách gợi ý.')
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return done(table, 'err', 'Chỉ quản trị viên sửa được link mua.')
  const { data } = table === 'equipment'
    ? await supabase.from('equipment').select('affiliate_links').eq('id', id).maybeSingle()
    : await supabase.from('ingredients').select('affiliate_links, typical_use_max').eq('id', id).eq('status', 'approved').maybeSingle()
  const row = data as { affiliate_links: StoredLink[]; typical_use_max?: number | null } | null
  if (!row) return done(table, 'err', 'Không tìm thấy món này trong thư viện.')
  const links = change(row.affiliate_links)
  if (links.length > row.affiliate_links.length && isBanned({ typical_use_max: row.typical_use_max ?? null })) return done(table, 'err', 'Chất này bị cấm hoặc không được tự pha nên không gắn link mua.')
  if (links.length > MAX_LINKS) return done(table, 'err', `Mỗi món có tối đa ${MAX_LINKS} link. Hãy xoá bớt một link cũ.`)
  const { data: saved, error } = await supabase.from(table).update({ affiliate_links: links }).eq('id', id).select('id')
  if (error || !saved?.length) return done(table, 'err', error?.message ?? 'Chưa lưu được link.')
  updateTag(BUY_LINKS_TAG)
  return done(table, 'ok', ok)
}

export async function saveLink(form: FormData) {
  const shop = readShopUrl(str(form, 'url'))
  const seller = str(form, 'seller').replace(/\s+/g, ' ')
  const table = str(form, 'loai') === 'equipment' ? 'equipment' : 'ingredients'
  if (!shop) return done(table, 'err', 'Link phải là trang sản phẩm https của Shopee hoặc Lazada Việt Nam.')
  if (seller.length < 2 || seller.length > 80) return done(table, 'err', 'Tên nhà bán dài từ 2 đến 80 ký tự.')
  await edit(form, (links) => putLink(links, { ...shop, seller, active: true }), `Đã lưu link ${PLATFORM[shop.platform]} của ${seller}.`)
}

export async function changeLink(form: FormData) {
  const link = { platform: str(form, 'platform'), seller: str(form, 'seller') } as BuyLink
  const op = str(form, 'op')
  if (op === 'delete') await edit(form, (links) => dropLink(links, link), `Đã xoá link của ${link.seller}.`)
  await edit(form, (links) => setActive(links, link, op === 'on'), op === 'on' ? `Đã bật link của ${link.seller}.` : `Đã tắt link của ${link.seller}.`)
}
