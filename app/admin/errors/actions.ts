'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

export async function resolveError(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('resolve_error', {
    p_id: Number(form.get('id')),
    p_resolved: form.get('resolved') === '1',
  })
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật.')
  revalidatePath('/admin/errors')
  redirect(`/admin/errors${form.get('resolved') === '1' ? '' : '?s=resolved'}`)
}
