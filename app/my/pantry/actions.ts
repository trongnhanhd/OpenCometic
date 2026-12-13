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

const DAY = /^\d{4}-\d{2}-\d{2}$/
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim().replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}

export async function updatePantryItem(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/pantry')
  const id = String(form.get('ingredient_id') ?? '')
  if (!ID.test(id)) redirect('/my/pantry')
  const amount = num(form.get('amount_g'))
  const opened = String(form.get('opened_on') ?? '').trim()
  const expires = String(form.get('expires_on') ?? '').trim()
  const note = String(form.get('note') ?? '').trim().slice(0, 200)
  if (amount != null && (Number.isNaN(amount) || amount < 0 || amount > 100000)) {
    await setFlash('err', 'Lượng còn lại phải từ 0 đến 100.000 g.')
    redirect('/my/pantry#chi-tiet')
  }
  if ((opened && !DAY.test(opened)) || (expires && !DAY.test(expires))) {
    await setFlash('err', 'Ngày không hợp lệ.')
    redirect('/my/pantry#chi-tiet')
  }
  const { error } = await supabase
    .from('my_pantry')
    .update({ amount_g: amount, opened_on: opened || null, expires_on: expires || null, note: note || null })
    .eq('ingredient_id', id)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã cập nhật nguyên liệu trong tủ.')
  revalidatePath('/my/pantry')
  redirect('/my/pantry#chi-tiet')
}
