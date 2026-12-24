'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { cleanCode } from '@/lib/promotions'
import { autoConfirm } from '@/lib/payment'

export async function subscribePremium(form: FormData) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/login?next=/nang-cap')
  const code = cleanCode(String(form.get('code') ?? ''))
  // Không có mã thì gọi như cũ, để trang vẫn bán được trong lúc cơ sở dữ liệu chưa cập nhật
  const { data: order, error } = await supabase.rpc('create_premium_order', { p_plan_id: String(form.get('plan_id') ?? ''), ...(code ? { p_code: code } : {}) })
  revalidatePath('/nang-cap')
  if (error) {
    await setFlash('err', error.message)
    redirect(`/nang-cap${code ? `?ma=${code}` : ''}#goi`)
  }
  await setFlash('ok', autoConfirm()
    ? 'Đã tạo đơn đăng ký. Quét mã QR bên dưới để chuyển khoản; gói tự kích hoạt khi tiền về.'
    : 'Đã tạo đơn đăng ký. Chuyển khoản theo mã QR bên dưới; gói được kích hoạt khi ban quản trị xác nhận đã nhận tiền.')
  redirect(`/nang-cap?don=${(order as { id: string }).id}#don`)
}

export async function cancelPremiumOrder(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_premium_order', { p_id: String(form.get('id') ?? ''), p_action: 'cancel' })
  revalidatePath('/nang-cap')
  if (error) await setFlash('err', error.message)
  else await setFlash('ok', 'Đã huỷ đơn.')
  redirect('/nang-cap#don')
}
