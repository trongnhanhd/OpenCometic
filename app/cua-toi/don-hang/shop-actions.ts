'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

/** Gọi hàm CSDL (hàm tự kiểm tra chủ đơn) rồi về trang vừa bấm; chỉ nhận đường dẫn trong khu đơn hàng */
async function run(form: FormData, fn: string, args: Record<string, string | number | null>, ok: string): Promise<never> {
  const supabase = await createClient()
  const { error } = await supabase.rpc(fn, { p_id: String(form.get('id') ?? ''), ...args })
  if (!error) after(sendPendingEmails)
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : ok)
  revalidatePath('/cua-toi/don-hang', 'layout')
  const back = String(form.get('back') ?? '')
  redirect(/^\/cua-toi\/don-hang(?![^/?#])/.test(back) ? back : '/cua-toi/don-hang')
}

/** Người mua huỷ đơn chưa trả tiền; CSDL trả hàng về kho */
export async function cancelKitOrder(form: FormData) {
  return run(form, 'update_kit_order', { p_status: 'CANCELLED' }, 'Đã huỷ đơn.')
}
/** Người mua báo đã nhận hàng */
export async function receiveKitOrder(form: FormData) {
  return run(form, 'update_kit_order', { p_status: 'COMPLETED' }, 'Đã ghi nhận bạn nhận được hàng. Chúc mẻ đầu tiên suôn sẻ!')
}
export async function rateKitOrder(form: FormData) {
  return run(form, 'rate_kit_order', { p_rating: Number(form.get('rating')) || 0, p_review: String(form.get('review') ?? '').trim().slice(0, 500) || null }, 'Cảm ơn bạn đã đánh giá bộ kit.')
}
