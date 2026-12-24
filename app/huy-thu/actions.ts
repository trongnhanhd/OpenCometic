'use server'

import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

export async function stopEmails(form: FormData) {
  const t = String(form.get('t') ?? '')
  const valid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t)
  const supabase = await createClient()
  const { error } = valid ? await supabase.rpc('stop_reminder_emails', { p_mail: t }) : { error: true }
  await setFlash(error ? 'err' : 'ok', error ? 'Liên kết không đúng. Hãy đăng nhập và tắt ở trang Tài khoản.' : 'Đã tắt thư nhắc hạn.')
  redirect('/huy-thu')
}
