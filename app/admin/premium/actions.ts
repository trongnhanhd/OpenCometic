'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { emailOutboxKey, sendPendingEmails } from '@/lib/email'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

export async function updatePremiumOrder(form: FormData) {
  const supabase = await createClient()
  const action = str(form, 'action')
  const { error } = await supabase.rpc('update_premium_order', { p_id: str(form, 'id'), p_action: action })
  if (!error) after(sendPendingEmails)
  revalidatePath('/admin/premium')
  revalidatePath('/nang-cap')
  await setFlash(error ? 'err' : 'ok', error ? error.message : action === 'confirm_paid' ? 'Đã xác nhận và kích hoạt gói.' : 'Đã huỷ đơn.')
  redirect('/admin/premium')
}

/** Lưu bản băm của khoá hàng đợi email vào cơ sở dữ liệu (hàm SQL chỉ cho admin). Bấm lại sau mỗi lần đổi khoá Resend. */
export async function enableOrderEmails() {
  const key = emailOutboxKey()
  if (!key) {
    await setFlash('err', 'Chưa đặt RESEND_API_KEY trên Vercel.')
    redirect('/admin/premium')
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_email_outbox_key', { p_key: key })
  if (!error) after(sendPendingEmails)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã bật email thông báo đơn.')
  redirect('/admin/premium')
}

export async function savePlan(form: FormData) {
  const supabase = await createClient()
  const price = Math.round(Number(str(form, 'price_vnd')))
  const name = str(form, 'name_vi')
  if (!Number.isFinite(price) || price < 1000 || !name) {
    await setFlash('err', 'Tên gói không được trống và giá tối thiểu 1.000đ.')
    redirect('/admin/premium')
  }
  const { error } = await supabase
    .from('premium_plans')
    .update({ name_vi: name, price_vnd: price, active: form.get('active') === 'on' })
    .eq('id', str(form, 'id'))
  revalidatePath('/admin/premium')
  revalidatePath('/nang-cap')
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã lưu gói. Đơn đã tạo trước đó giữ giá cũ.')
  redirect('/admin/premium')
}
