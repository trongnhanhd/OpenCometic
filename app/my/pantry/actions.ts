'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const ID = /^ing_[a-z0-9_]{1,100}$/

export async function savePantry(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/pantry')
  const wanted = new Set(form.getAll('ing').map(String).filter((x) => ID.test(x)).slice(0, 1000))
  const { data: cur } = await supabase.from('my_pantry').select('ingredient_id')
  const have = new Set(((cur ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const add = [...wanted].filter((x) => !have.has(x))
  const remove = [...have].filter((x) => !wanted.has(x))
  let error = null
  if (remove.length) error = (await supabase.from('my_pantry').delete().in('ingredient_id', remove)).error
  if (!error && add.length) error = (await supabase.from('my_pantry').insert(add.map((ingredient_id) => ({ ingredient_id })))).error
  await setFlash(error ? 'err' : 'ok', error ? error.message : `Đã lưu tủ nguyên liệu (${wanted.size} nguyên liệu).`)
  revalidatePath('/my/pantry')
  redirect('/my/pantry#goi-y')
}
