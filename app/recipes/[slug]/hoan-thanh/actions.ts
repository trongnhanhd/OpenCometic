'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

/** Kết thúc hoặc mở lại một công thức của mình: bản đồ thôi nhắc, hoặc nhắc tiếp */
export async function setFinished(form: FormData) {
  const slug = String(form.get('slug') ?? '').trim()
  const open = form.get('open') === '1'
  const here = `/recipes/${encodeURIComponent(slug)}/hoan-thanh`
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(here)}`)
  const { data: r } = await supabase.from('recipes').select('id, author_id').eq('slug', slug).maybeSingle()
  if (!r || r.author_id !== data.user.id) redirect('/my')
  const { error } = open
    ? await supabase.from('recipe_finishes').delete().eq('user_id', data.user.id).eq('recipe_id', r.id)
    : await supabase.from('recipe_finishes').insert({ user_id: data.user.id, recipe_id: r.id })
  // 23505: đã kết thúc từ trước
  if (error && error.code !== '23505') await setFlash('err', 'Chưa lưu được, bạn thử lại nhé.')
  revalidatePath('/', 'layout')
  redirect(here)
}
