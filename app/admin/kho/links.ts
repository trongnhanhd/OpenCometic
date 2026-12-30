'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { PLATFORM, dropLink, keepPrice, putLink, readShopUrl, setActive, type BuyLink, type StoredLink } from '@/lib/buy-links'
import { editLinks } from '@/lib/buy-links-save'
import { setFlash } from '@/lib/flash'
import { readNumber } from '@/lib/ingredient-import'
import { vnToday } from '@/lib/wanted'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(table: string, kind: 'ok' | 'err', message: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/kho')
  redirect(`/admin/kho?xem=link${table === 'equipment' ? '&loai=dung-cu' : ''}`)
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
  if (!shop) return done(table, 'err', 'Link phải là trang sản phẩm https trên Shopee, Lazada hoặc website của shop.')
  if (seller.length < 2 || seller.length > 80) return done(table, 'err', 'Tên nhà bán dài từ 2 đến 80 ký tự.')
  const [price, pack] = [str(form, 'price'), str(form, 'pack')]
  const [price_vnd, pack_g] = [price ? readNumber(price, true) : undefined, pack ? readNumber(pack, true) : undefined]
  if (price_vnd === null || (price_vnd !== undefined && (!Number.isInteger(price_vnd) || price_vnd < 1000 || price_vnd > 100_000_000))) return done(table, 'err', 'Giá một gói là số đồng nguyên, từ 1.000 đến 100.000.000.')
  if (pack_g === null || (pack_g !== undefined && (pack_g < 0.01 || pack_g > 100_000))) return done(table, 'err', 'Cỡ gói từ 0,01 đến 100.000 g.')
  if (pack_g && !price_vnd) return done(table, 'err', 'Có cỡ gói thì ghi cả giá của gói đó.')
  const link: StoredLink = { ...shop, seller, active: true }
  await edit(form, (links) => putLink(links, price_vnd
    ? { ...link, price_vnd, ...(pack_g ? { pack_g } : {}), priced_on: vnToday() }
    : keepPrice(links.find((x) => x.platform === link.platform && x.seller.toLowerCase() === seller.toLowerCase()), link)), `Đã lưu link ${PLATFORM[shop.platform]} của ${seller}.`)
}

export async function changeLink(form: FormData) {
  const link = { platform: str(form, 'platform'), seller: str(form, 'seller') } as BuyLink
  const op = str(form, 'op')
  if (op === 'delete') await edit(form, (links) => dropLink(links, link), `Đã xoá link của ${link.seller}.`)
  await edit(form, (links) => setActive(links, link, op === 'on'), op === 'on' ? `Đã bật link của ${link.seller}.` : `Đã tắt link của ${link.seller}.`)
}
