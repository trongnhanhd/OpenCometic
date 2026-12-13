'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ING = /^ing_[a-z0-9_]{1,100}$/
const backTo = (f: FormData) => {
  const b = str(f, 'back')
  return b.startsWith('/') && !b.startsWith('//') ? b : '/my/watches'
}

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/my/watches')
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

export async function watchIngredient(form: FormData) {
  const back = backTo(form)
  const { supabase } = await signedIn(back)
  const ingredient_id = str(form, 'ingredient_id')
  if (!ING.test(ingredient_id)) await done(back, 'err', 'Hãy chọn nguyên liệu.')
  const { error } = await supabase.from('ingredient_watches').insert({ ingredient_id })
  await done(back, error ? 'err' : 'ok',
    error ? (error.code === '23505' ? 'Bạn đã theo dõi nguyên liệu này.' : error.message) : 'Đã theo dõi. Bạn sẽ được báo khi giá giảm hoặc có người gần bạn chia lẻ, mua chung.')
}

export async function unwatchIngredient(form: FormData) {
  const back = backTo(form)
  const { supabase, uid } = await signedIn(back)
  const { error } = await supabase.from('ingredient_watches').delete().eq('user_id', uid).eq('ingredient_id', str(form, 'ingredient_id'))
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã bỏ theo dõi.')
}

export async function updateWatch(form: FormData) {
  const back = backTo(form)
  const { supabase, uid } = await signedIn(back)
  const field = str(form, 'field')
  if (!['price_alerts', 'local_alerts'].includes(field)) await done(back, 'err', 'Không hợp lệ.')
  const { error } = await supabase.from('ingredient_watches').update({ [field]: str(form, 'on') === '1' }).eq('user_id', uid).eq('ingredient_id', str(form, 'ingredient_id'))
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã lưu cách báo.')
}
