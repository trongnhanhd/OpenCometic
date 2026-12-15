'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const ph = (f: FormData) => {
  const v = str(f, 'ph').replace(',', '.')
  const n = Number(v)
  return v && Number.isFinite(n) && n >= 0 && n <= 14 ? n : null
}

/** Ghi (hoặc ghi đè) lần kiểm tra mẻ ở một mốc tuần. */
export async function saveCheck(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/batches')
  const makeId = Number(str(form, 'make_id'))
  const week = Number(str(form, 'week'))
  if (!Number.isInteger(week) || week < 0 || week > 104) {
    await setFlash('err', 'Chọn số tuần từ 0 đến 104.')
    redirect(str(form, 'back') === 'detail' ? `/my/batches/${makeId}` : '/my/batches')
  }
  const date = str(form, 'checked_on')
  const row = {
    separated: form.get('separated') === 'on',
    smell_changed: form.get('smell_changed') === 'on',
    color_changed: form.get('color_changed') === 'on',
    mold: form.get('mold') === 'on',
    ph: ph(form),
    note: str(form, 'note').slice(0, 1000) || null,
    ...(/^\d{4}-\d{2}-\d{2}$/.test(date) ? { checked_on: date } : {}),
  }
  const { data: existing } = await supabase.from('make_checks').select('id').eq('make_id', makeId).eq('week', week).maybeSingle()
  const { error } = existing
    ? await supabase.from('make_checks').update(row).eq('id', existing.id)
    : await supabase.from('make_checks').insert({ ...row, make_id: makeId, week })
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : `Đã ghi nhật ký tuần ${week}.`)
  revalidatePath('/my/batches')
  revalidatePath(`/my/batches/${makeId}`)
  redirect(str(form, 'back') === 'detail' ? `/my/batches/${makeId}#nhat-ky` : `/my/batches#me-${makeId}`)
}

export async function deleteMake(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/batches')
  const { error } = await supabase.from('recipe_makes').delete().eq('id', Number(str(form, 'id'))).eq('user_id', data.user.id)
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã xoá mẻ và nhật ký của mẻ.')
  revalidatePath('/my/batches')
  redirect('/my/batches')
}
