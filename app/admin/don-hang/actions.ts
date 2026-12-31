'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { setFlash } from '@/lib/flash'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

/** Gọi một hàm CSDL rồi quay lại đúng bộ lọc đang xem. back chỉ là chuỗi truy vấn, không nhận địa chỉ. */
async function run(form: FormData, fn: string, args: Record<string, string | null>, ok: string): Promise<never> {
  const { supabase } = await getViewer()
  const { error } = await supabase.rpc(fn, args)
  if (!error) after(sendPendingEmails)
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : ok)
  revalidatePath('/admin', 'layout')
  redirect(`/admin/don-hang?${new URLSearchParams(str(form, 'back'))}`)
}

const MOVED: Record<string, string> = { PAID: 'Đã ghi nhận tiền về.', SHIPPING: 'Đã báo người mua là hàng đang giao.', COMPLETED: 'Đã hoàn tất đơn.' }

/** Chuyển trạng thái đơn bộ kit */
export async function moveOrder(form: FormData) {
  const status = str(form, 'status')
  return run(form, 'update_kit_order', { p_id: str(form, 'id'), p_status: status, p_tracking_code: str(form, 'tracking_code') || null, p_carrier: str(form, 'carrier') || null }, MOVED[status] ?? 'Đã lưu.')
}

/** Thêm hoặc sửa mã vận đơn của đơn đang giao */
export async function saveTracking(form: FormData) {
  return run(form, 'set_kit_tracking', { p_id: str(form, 'id'), p_code: str(form, 'tracking_code'), p_carrier: str(form, 'carrier') || null }, 'Đã lưu mã vận đơn.')
}

/** Giao đơn đặt làm cho cửa hàng, chuyên gia khác, hoặc để OpenCosmetic làm. CSDL báo cả hai nơi và người mua. */
export async function assignMaker(form: FormData) {
  return run(form, 'set_made_maker', { p_id: str(form, 'id'), p_maker: str(form, 'maker') || null }, 'Đã giao đơn cho nơi làm này.')
}

/** Duyệt hoặc từ chối ảnh biên lai khách gửi; duyệt là đơn được ghi đã trả tiền */
export async function decideReceipt(form: FormData) {
  const ok = str(form, 'ok') === '1'
  revalidatePath('/nang-cap')
  return run(form, 'decide_payment_receipt', { p_id: str(form, 'id'), p_ok: ok ? 'true' : 'false', p_reply: str(form, 'reply') || null }, ok ? 'Đã duyệt. Đơn được ghi là đã thanh toán.' : 'Đã từ chối và báo khách.')
}

/** Huỷ đơn bộ kit, đặt làm hoặc đơn gói; CSDL báo khách kèm lý do và cách nhận lại tiền */
export async function cancelOrder(form: FormData) {
  revalidatePath('/nang-cap')
  return run(form, 'cancel_order', { p_code: str(form, 'code'), p_reason: str(form, 'reason') }, 'Đã huỷ đơn và báo khách.')
}

/** Khiếu nại hoàn tiền của đơn đã huỷ: đã chuyển khoản trả khách, hoặc từ chối có lý do */
export async function decideRefund(form: FormData) {
  const ok = str(form, 'ok') === '1'
  return run(form, 'decide_refund_claim', { p_id: str(form, 'id'), p_ok: ok ? 'true' : 'false', p_reply: str(form, 'reply') || null }, ok ? 'Đã ghi nhận hoàn tiền và báo khách.' : 'Đã từ chối và báo khách.')
}

/** Ghi nhận tiền về hoặc huỷ đơn mua gói */
export async function movePlanOrder(form: FormData) {
  const action = str(form, 'action')
  revalidatePath('/nang-cap')
  return run(form, 'update_premium_order', { p_id: str(form, 'id'), p_action: action }, action === 'confirm_paid' ? 'Đã xác nhận và kích hoạt gói.' : 'Đã huỷ đơn.')
}
