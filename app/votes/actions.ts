'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { safeBack } from '@/lib/reports'

/** Bấm / bỏ "hữu ích" cho một nhận xét (đánh giá công thức hoặc nguyên liệu). */
export async function toggleHelpful(form: FormData) {
  const back = safeBack(String(form.get('back') ?? '/'))
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back.split('#')[0])}`)
  const entity_type = String(form.get('entity_type'))
  const entity_id = String(form.get('entity_id'))
  if (!['rating', 'ingredient_review'].includes(entity_type)) redirect(back)
  const on = form.get('on') === '1'
  const { error } = on
    ? await supabase.from('review_votes').insert({ entity_type, entity_id })
    : await supabase.from('review_votes').delete().eq('entity_type', entity_type).eq('entity_id', entity_id).eq('user_id', data.user.id)
  if (error && error.code !== '23505') await setFlash('err', `Không lưu được: ${error.message}`)
  revalidatePath(back.split('#')[0])
  redirect(back)
}
