'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { keepBotLock } from '@/lib/bot-lock'
import { setFlash } from '@/lib/flash'
import { getViewer } from '@/lib/supabase/server'

async function done(kind: 'ok' | 'err', message: string): Promise<never> {
  await setFlash(kind, message)
  revalidatePath('/admin/khoa-may')
  redirect('/admin/khoa-may')
}

/** Đóng hoặc mở khoá máy tự động */
export async function setBotLock(form: FormData) {
  const { supabase, isAdmin } = await getViewer()
  if (!isAdmin) return done('err', 'Chỉ quản trị viên dùng được trang này.')
  const open = form.get('open') === '1'
  const { data, error } = await supabase.from('bot_lock').update({ open, changed_at: new Date().toISOString() }).eq('id', true).select('id')
  if (error || !data?.length) return done('err', `Chưa ${open ? 'mở' : 'đóng'} được khoá: ${error?.message ?? 'không ghi được'}.`)
  keepBotLock(open)
  return done('ok', open ? 'Đã mở khoá. Máy tự động vào được trang.' : 'Đã đóng khoá. Máy tự động không vào được trang nữa.')
}
