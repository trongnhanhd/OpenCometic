'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { safeBack } from '@/lib/reports'

async function client() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/notifications')
  return supabase
}

export async function markAllRead() {
  const supabase = await client()
  const { error } = await supabase.rpc('mark_notifications_read', { p_ids: null })
  if (error) await setFlash('err', error.message)
  revalidatePath('/', 'layout')
  redirect('/notifications')
}

/** Mở một thông báo: đánh dấu đã đọc rồi chuyển tới nội dung. */
export async function openNotification(form: FormData) {
  const supabase = await client()
  const id = Number(form.get('id'))
  await supabase.rpc('mark_notifications_read', { p_ids: [id] })
  revalidatePath('/', 'layout')
  redirect(safeBack(String(form.get('link') ?? '/notifications')))
}

export async function clearRead() {
  const supabase = await client()
  const { error } = await supabase.from('notifications').delete().not('read_at', 'is', null)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã xoá các thông báo đã đọc.')
  revalidatePath('/notifications')
  redirect('/notifications')
}
