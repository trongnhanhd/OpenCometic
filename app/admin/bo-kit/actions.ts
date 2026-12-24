'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
/** Trang quay lại: chỉ nhận chuỗi truy vấn, không nhận địa chỉ */
async function done(query: string, kind: 'ok' | 'err', message: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/bo-kit')
  redirect(`/admin/bo-kit?${new URLSearchParams(query)}`)
}
async function admin(back: string) {
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return done(back, 'err', 'Chỉ quản trị viên dùng được trang này.')
  return supabase
}

const DONE: Record<string, string> = { PAID: 'Đã ghi nhận tiền về.', SHIPPING: 'Đã báo người mua là hàng đang giao.', COMPLETED: 'Đã hoàn tất đơn.', CANCELLED: 'Đã huỷ đơn và trả hàng về kho.' }

export async function moveOrder(form: FormData) {
  const back = str(form, 'back')
  const status = str(form, 'status')
  const supabase = await admin(back)
  const { error } = await supabase.rpc('update_kit_order', { p_id: str(form, 'id'), p_status: status, p_tracking_code: str(form, 'tracking_code') || null })
  return done(back, error ? 'err' : 'ok', error ? `${error.message}.` : DONE[status])
}

/** Dưới mức này gần như chắc chắn là gõ nhầm "1.500" (máy hiểu là 1,5) */
const MIN_PRICE_PER_G = 10

export type SaveResult = { ok: boolean; message: string }
/** Lưu các dòng đã sửa. Ô để trống giá nghĩa là chưa bán. */
export async function saveCatalog(form: FormData): Promise<SaveResult> {
  const fail = (message: string) => ({ ok: false, message })
  const kind = str(form, 'kind') === 'equipment' ? 'equipment' : 'ingredient'
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return fail('Chỉ quản trị viên dùng được trang này.')
  const items: { kind: string; id: string; price: number | null; pack: number | null; stock: number; stock_seen: number }[] = []
  for (const id of form.getAll('id').map(String)) {
    const [price, pack, stock] = ['price', 'pack', 'stock'].map((k) => str(form, `${k}:${id}`))
    if (JSON.stringify([price, pack, stock]) === str(form, `seen:${id}`)) continue
    const name = str(form, `name:${id}`)
    const num = (s: string) => (s === '' ? null : Number(s))
    const row = { kind, id, price: num(price), pack: num(pack), stock: num(stock) ?? 0, stock_seen: Number(JSON.parse(str(form, `seen:${id}`))[2] || 0) }
    if ([row.price, row.pack, row.stock].some((n) => n != null && !(n >= 0))) return fail(`${name}: số nhập chưa đúng.`)
    if (kind === 'ingredient' && row.price != null && row.price < MIN_PRICE_PER_G) return fail(`${name}: giá ${row.price} đ mỗi gram quá thấp. Nhập số liền, không dùng dấu chấm ngăn hàng nghìn.`)
    if (kind === 'ingredient' && (row.price == null) !== (row.pack == null)) return fail(`${name}: cần nhập cả giá mỗi gram và cỡ gói.`)
    items.push(row)
  }
  if (!items.length) return { ok: true, message: 'Không có dòng nào thay đổi.' }
  const { error } = await supabase.rpc('save_kit_catalog', { p_items: items })
  if (error) return fail(`Chưa lưu: ${error.message}.`)
  revalidatePath('/admin/bo-kit')
  return { ok: true, message: `Đã lưu ${items.length} món.` }
}

export async function saveSettings(form: FormData) {
  const back = 'muc=cai-dat'
  const supabase = await admin(back)
  const { data, error } = await supabase.from('kit_settings').update({
    ship_fee_vnd: Number(str(form, 'ship_fee_vnd')), free_ship_from_vnd: Number(str(form, 'free_ship_from_vnd')) || null,
    vietqr_ship_discount_vnd: Number(str(form, 'vietqr_ship_discount_vnd')),
    hold_hours: Number(str(form, 'hold_hours')), max_open_orders: Number(str(form, 'max_open_orders')),
  }).eq('id', true).select('id')
  return done(back, error || !data?.length ? 'err' : 'ok', error?.message ?? (data?.length ? 'Đã lưu cài đặt.' : 'Chưa lưu được cài đặt.'))
}
