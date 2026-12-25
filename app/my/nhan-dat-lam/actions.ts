'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

/** Gọi hàm CSDL rồi về trang Nhận đặt làm. Hàm tự kiểm tra đơn và hồ sơ có phải của người gọi không. */
async function run(fn: string, args: Record<string, string | number | boolean | null>, ok: string | ((data: unknown) => string), at = ''): Promise<never> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc(fn, args)
  if (!error) after(sendPendingEmails)
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : typeof ok === 'string' ? ok : ok(data))
  revalidatePath('/my/nhan-dat-lam')
  redirect(`/my/nhan-dat-lam${at}`)
}

const SAVED: Record<string, string> = {
  pending: 'Đã gửi. Ban quản trị xem giấy chứng nhận rồi báo bạn ở mục Thông báo.',
  approved: 'Đã lưu. Khách thấy thông tin mới từ bây giờ.',
  paused: 'Đã lưu. Hồ sơ vẫn đang tạm dừng.',
}
export async function applyMaker(form: FormData) {
  return run('apply_made_maker', { p_producer: str(form, 'producer'), p_contact: str(form, 'contact'), p_intro: str(form, 'intro') || null, p_lead_days: Number(str(form, 'lead_days')) || null }, (s) => SAVED[s as string] ?? 'Đã lưu.')
}

export async function setAccepting(form: FormData) {
  const on = str(form, 'on') === '1'
  return run('set_made_accepting', { p_on: on }, on ? 'Đã mở nhận đơn.' : 'Đã tạm nghỉ. Đơn đã nhận vẫn cần làm xong.')
}

export async function shipMade(form: FormData) {
  const id = str(form, 'id')
  return run('update_kit_order', { p_id: id, p_status: 'SHIPPING', p_tracking_code: str(form, 'tracking_code') || null, p_carrier: str(form, 'carrier') || null }, 'Đã báo khách là hàng đang giao.', `#don-${id}`)
}
export async function trackMade(form: FormData) {
  const id = str(form, 'id')
  return run('set_kit_tracking', { p_id: id, p_code: str(form, 'tracking_code'), p_carrier: str(form, 'carrier') || null }, 'Đã lưu mã vận đơn.', `#don-${id}`)
}
/** Không làm được: trả đơn về cho OpenCosmetic kèm lý do */
export async function returnMade(form: FormData) {
  return run('set_made_maker', { p_id: str(form, 'id'), p_maker: null, p_note: str(form, 'note') }, 'Đã trả đơn về cho OpenCosmetic.')
}
