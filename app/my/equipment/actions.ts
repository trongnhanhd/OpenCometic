'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { MAX_NAMES, normName, splitNames } from '@/lib/ingredient-names'

const EQ = /^eq_[a-z0-9_]{1,60}$/

/** Lưu toàn bộ bộ dụng cụ: thêm món mới đánh dấu, bỏ món không còn đánh dấu. */
export async function saveMyEquipment(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/equipment')
  const want = new Set(form.getAll('eq').map(String).filter((x) => EQ.test(x)))
  const { data: rows } = await supabase.from('user_equipment').select('equipment_id')
  const have = new Set((rows ?? []).map((r) => r.equipment_id as string))
  const add = [...want].filter((x) => !have.has(x))
  const del = [...have].filter((x) => !want.has(x))
  let err = ''
  if (add.length) {
    const { error } = await supabase.from('user_equipment').insert(add.map((equipment_id) => ({ equipment_id })))
    if (error) err = error.message
  }
  if (!err && del.length) {
    const { error } = await supabase.from('user_equipment').delete().in('equipment_id', del)
    if (error) err = error.message
  }
  await setFlash(err ? 'err' : 'ok', err ? `Không lưu được: ${err}` : `Đã lưu bộ dụng cụ (${want.size} món).`)
  revalidatePath('/my/equipment')
  redirect('/my/equipment')
}

/** Thêm dụng cụ theo tên, nhiều tên một lúc: tên khớp danh mục thì đánh dấu, tên khác lưu là dụng cụ tự thêm. */
export async function addEquipmentNames(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/equipment')
  const ids = [...new Set(form.getAll('names_id').map(String).filter((x) => EQ.test(x)))]
  const names = splitNames(String(form.has('names_new') ? form.get('names_new') : form.get('names') ?? '')).map((e) => e.name).slice(0, MAX_NAMES)
  if (!ids.length && !names.length) {
    await setFlash('err', 'Hãy gõ ít nhất một tên dụng cụ (từ 2 ký tự).')
    redirect('/my/equipment#them-dung-cu')
  }
  const [{ data: rows }, { data: customRows }] = await Promise.all([
    supabase.from('user_equipment').select('equipment_id'),
    supabase.from('user_custom_equipment').select('name'),
  ])
  const have = new Set((rows ?? []).map((r) => r.equipment_id as string))
  const haveNames = new Set((customRows ?? []).map((r) => normName(r.name as string)))
  const addIds = ids.filter((x) => !have.has(x))
  const addNames = names.filter((n) => !haveNames.has(normName(n)))
  let err = ''
  if (addIds.length) err = (await supabase.from('user_equipment').insert(addIds.map((equipment_id) => ({ equipment_id })))).error?.message ?? ''
  if (!err && addNames.length) err = (await supabase.from('user_custom_equipment').insert(addNames.map((name) => ({ name })))).error?.message ?? ''
  const total = addIds.length + addNames.length
  await setFlash(err ? 'err' : 'ok', err ? `Không lưu được: ${err}` : total
    ? `Đã thêm ${total} dụng cụ${addNames.length ? ` (${addNames.length} dụng cụ tự thêm: ${addNames.join(', ')})` : ''}.`
    : 'Các dụng cụ này đã có trong bộ của bạn.')
  revalidatePath('/my/equipment')
  redirect('/my/equipment#them-dung-cu')
}

export async function deleteCustomEquipment(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/equipment')
  const { error } = await supabase.from('user_custom_equipment').delete().eq('id', Number(form.get('id')))
  await setFlash(error ? 'err' : 'ok', error ? error.message : 'Đã xoá dụng cụ tự thêm.')
  revalidatePath('/my/equipment')
  redirect('/my/equipment#them-dung-cu')
}
