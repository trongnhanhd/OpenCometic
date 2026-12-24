'use server'

import { revalidatePath, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { MIN_PRICE_PER_G, type ImportError, type ImportItem } from '@/lib/ingredient-import'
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

type Changed = { row: number; inci_name: string }
export type ImportSummary = {
  ok: true; dry_run: boolean; total: number; inserted: number; updated: number; unchanged: number
  price_changed: number; stock_changed: number; links_changed: number; limits_changed: number
  pending: Changed[]
  limits_loosened: (Changed & { jurisdiction: string; product_type: string; from: number; to: number; basis: string })[]
  price_jumps: (Changed & { from: number; to: number })[]
  stock_seen: Record<string, number>
}
export type ImportResult = ImportSummary | { ok: false; errors: ImportError[] }

/** Nhập cả tệp trong một giao dịch: có dòng sai thì không ghi dòng nào. dryRun: chỉ xem trước. */
export async function importIngredients(items: ImportItem[], dryRun: boolean): Promise<ImportResult> {
  const { supabase, isAdmin } = await getViewer()
  const fail = (message: string): ImportResult => ({ ok: false, errors: [{ row: 0, inci_name: '', message }] })
  if (!isAdmin) return fail('Chỉ quản trị viên dùng được trang này.')
  const { data, error } = await supabase.rpc('bulk_upsert_ingredients', { p_items: items, p_dry_run: dryRun })
  if (error) return fail(error.code === '57014' ? 'Tệp có quá nhiều nguyên liệu mới nên ghi không kịp. Chưa ghi gì cả, hãy chia thành các tệp nhỏ hơn.' : `Chưa ghi gì cả: ${error.message}.`)
  const result = data as ImportResult
  if (result.ok && !dryRun) {
    updateTag('ingredients') // thư viện, giới hạn pháp lý và link mua đều lưu đệm theo nhãn này
    revalidatePath('/admin/bo-kit')
  }
  return result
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
