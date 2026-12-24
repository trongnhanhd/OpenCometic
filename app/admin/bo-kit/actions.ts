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

export type SaveResult = { ok: boolean; message: string }
/** Lưu giá và số lượng các dụng cụ đã sửa. Ô để trống giá nghĩa là chưa bán. */
export async function saveTools(form: FormData): Promise<SaveResult> {
  const fail = (message: string) => ({ ok: false, message })
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return fail('Chỉ quản trị viên dùng được trang này.')
  const items: { kind: 'equipment'; id: string; price: number | null; stock: number; stock_seen: number }[] = []
  for (const id of form.getAll('id').map(String)) {
    const [price, stock] = ['price', 'stock'].map((k) => str(form, `${k}:${id}`))
    if (JSON.stringify([price, stock]) === str(form, `seen:${id}`)) continue
    const row = { kind: 'equipment' as const, id, price: price === '' ? null : Number(price), stock: Number(stock), stock_seen: Number(JSON.parse(str(form, `seen:${id}`))[1] || 0) }
    if (![row.price ?? 0, row.stock].every((n) => n >= 0)) return fail(`${str(form, `name:${id}`)}: số nhập chưa đúng.`)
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
