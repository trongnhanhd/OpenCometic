'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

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
