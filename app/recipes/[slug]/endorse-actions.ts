'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const SLUG = /^[\w-]{1,200}$/

async function done(slug: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(`/recipes/${slug}`)
  redirect(`/recipes/${slug}#tham-dinh`)
}

export async function endorseRecipe(form: FormData) {
  const slug = str(form, 'slug')
  if (!SLUG.test(slug)) redirect('/')
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=/recipes/${slug}`)
  const note = str(form, 'note').slice(0, 2000)
  if (note.length < 20) await done(slug, 'err', 'Nhận xét thẩm định cần ít nhất 20 ký tự.')
  const { error } = await supabase.from('recipe_endorsements').insert({ recipe_id: str(form, 'recipe_id'), note })
  await done(slug, error ? 'err' : 'ok', error ? error.message : 'Đã ghi nhận thẩm định của bạn.')
}

export async function withdrawEndorsement(form: FormData) {
  const slug = str(form, 'slug')
  if (!SLUG.test(slug)) redirect('/')
  const supabase = await createClient()
  const { data, error } = await supabase.from('recipe_endorsements').delete().eq('id', Number(str(form, 'id'))).select('id')
  await done(slug, error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã rút lại thẩm định.' : 'Không rút được thẩm định này.')
}
