'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const PATH = '/my/gioi-thieu'
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

export async function setCode(form: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('set_my_referral_code', { p_code: str(form, 'code') })
  await setFlash(error ? 'err' : 'ok', error ? error.message : `Mã của bạn giờ là ${data}. Liên kết mang mã cũ không còn dùng được.`)
  revalidatePath(PATH)
  redirect(PATH)
}

export async function requestPayout(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('request_payout', {
    p_bank: str(form, 'bank_name').slice(0, 80), p_account_no: str(form, 'account_no').slice(0, 40), p_account_name: str(form, 'account_name').slice(0, 80),
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã gửi yêu cầu. Quản trị viên chuyển khoản rồi báo lại cho bạn.')
  revalidatePath(PATH)
  redirect(PATH)
}
