'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { PLATFORM, dropLink, putLink, readShopUrl, setActive, type BuyLink, type StoredLink } from '@/lib/buy-links'
import { editLinks } from '@/lib/buy-links-save'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(table: string, kind: 'ok' | 'err', message: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/link-mua')
  redirect(`/admin/link-mua${table === 'equipment' ? '?loai=dung-cu' : ''}`)
}

async function edit(form: FormData, change: (links: StoredLink[]) => StoredLink[], ok: string): Promise<never> {
  const table = str(form, 'loai') === 'equipment' ? 'equipment' : 'ingredients'
  const id = str(form, 'id')
  if (!id) return done(table, 'err', 'Hãy chọn một món trong danh sách gợi ý.')
  const r = await editLinks(table, id, change)
  return 'error' in r ? done(table, 'err', r.error) : done(table, 'ok', ok)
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
