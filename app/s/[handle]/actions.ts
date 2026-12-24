'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { HANDLE } from '@/lib/member-page'
import { createClient } from '@/lib/supabase/server'

export async function hidePage(form: FormData) {
  const handle = String(form.get('handle') ?? '')
  if (!HANDLE.test(handle)) redirect('/')
  const reason = String(form.get('reason') ?? '').trim()
  const supabase = await createClient()
  const { error } = await supabase.rpc('hide_member_page', { p_handle: handle, p_reason: reason || null })
  await setFlash(error ? 'err' : 'ok', error ? error.message : reason ? 'Đã ẩn trang và báo chủ trang.' : 'Đã hiện lại trang.')
  revalidatePath(`/s/${handle}`)
  redirect(`/@${handle}`)
}
