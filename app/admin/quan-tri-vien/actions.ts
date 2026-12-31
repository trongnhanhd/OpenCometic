'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

async function done(error: { message: string } | null, ok: string): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : ok)
  revalidatePath('/admin')
  revalidatePath('/admin/quan-tri-vien')
  redirect('/admin/quan-tri-vien')
}

/** Quyền do CSDL kiểm tra: quản trị viên nào cũng cấp được, chỉ tài khoản tối cao rút được (migration 20270226000000_site_owner.sql) */
export async function grantAdmin(form: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('grant_admin', { p_email: String(form.get('email') ?? '').trim() })
  return done(error, `${data} đã là quản trị viên.`)
}

export async function revokeAdmin(form: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('revoke_admin', { p_user: String(form.get('id') ?? '') })
  return done(error, `Đã rút quyền quản trị của ${data}.`)
}
