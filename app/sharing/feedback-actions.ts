'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const backTo = (f: FormData) => {
  const b = str(f, 'back')
  return b.startsWith('/') && !b.startsWith('//') ? b : '/sharing'
}

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(path.split('#')[0].split('?')[0])
  redirect(path)
}

async function signedIn(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return { supabase, uid: data.user.id }
}

export async function saveFeedback(form: FormData) {
  const back = backTo(form)
  const { supabase, uid } = await signedIn(back)
  const kind = str(form, 'kind')
  const ref_id = Number(str(form, 'ref_id'))
  const to_user = str(form, 'to_user')
  if (!['offer', 'group_buy', 'wanted', 'kit'].includes(kind) || !Number.isInteger(ref_id) || !UUID.test(to_user)) await done(back, 'err', 'Đánh giá không hợp lệ.')
  const positive = str(form, 'positive') === '1'
  const comment = str(form, 'comment').slice(0, 300) || null
  const { data: existing } = await supabase.from('exchange_feedback').select('id').eq('kind', kind).eq('ref_id', ref_id).eq('from_user', uid).eq('to_user', to_user).maybeSingle()
  const { error } = existing
    ? await supabase.from('exchange_feedback').update({ positive, comment }).eq('id', existing.id)
    : await supabase.from('exchange_feedback').insert({ kind, ref_id, to_user, positive, comment })
  revalidatePath(`/u/${to_user}`)
  await done(back, error ? 'err' : 'ok', error ? error.message : existing ? 'Đã sửa đánh giá.' : 'Cảm ơn bạn đã đánh giá. Uy tín giúp cộng đồng trao đổi yên tâm hơn.')
}

export async function deleteFeedback(form: FormData) {
  const back = backTo(form)
  const { supabase } = await signedIn(back)
  const { error } = await supabase.from('exchange_feedback').delete().eq('id', Number(str(form, 'id')))
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã xoá đánh giá.')
}

export async function hideFeedback(form: FormData) {
  const back = backTo(form)
  const { supabase } = await signedIn(back)
  const show = str(form, 'show') === '1'
  const reason = str(form, 'reason').slice(0, 300)
  if (!show && !reason) await done(back, 'err', 'Cần ghi lý do khi ẩn đánh giá.')
  const { error } = await supabase.from('exchange_feedback').update(show ? { status: 'visible' } : { status: 'hidden', hidden_reason: reason }).eq('id', Number(str(form, 'id')))
  await done(back, error ? 'err' : 'ok', error ? error.message : show ? 'Đã hiện lại đánh giá.' : 'Đã ẩn đánh giá.')
}
