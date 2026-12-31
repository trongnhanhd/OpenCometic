'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { saveOwn } from '@/lib/save-own'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const UUID = /^[0-9a-f-]{36}$/

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath('/governance')
  revalidatePath('/admin/nominations')
  redirect(path)
}

async function signedIn() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/governance')
  return { supabase, uid: data.user.id }
}

export async function nominate(form: FormData) {
  const { supabase, uid } = await signedIn()
  const nominee = str(form, 'nominee_id') || uid
  const statement = str(form, 'statement').slice(0, 2000)
  if (!UUID.test(nominee)) await done('/governance', 'err', 'Thành viên không hợp lệ.')
  if (statement.length < 20) await done('/governance#de-cu', 'err', 'Lời giới thiệu cần ít nhất 20 ký tự.')
  const { error } = await supabase.from('moderator_nominations').insert({ nominee_id: nominee, statement })
  await done('/governance#de-cu', error ? 'err' : 'ok',
    error ? error.message : nominee === uid ? 'Đã gửi đơn ứng cử. Cộng đồng có 14 ngày để góp ý.' : 'Đã gửi đề cử. Người được đề cử cần nhận lời trước khi quản trị viên xét.')
}

export async function vote(form: FormData) {
  const { supabase, uid } = await signedIn()
  const id = Number(str(form, 'id'))
  const choice = str(form, 'support')
  const back = `/governance#de-cu-${id}`
  if (choice === 'remove') {
    const { error } = await supabase.from('nomination_votes').delete().eq('nomination_id', id).eq('voter_id', uid)
    await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã rút phiếu.')
  }
  const { error } = await saveOwn(supabase, 'nomination_votes', { voter_id: uid }, { nomination_id: id },
    { support: choice === 'yes', comment: str(form, 'comment').slice(0, 500) || null })
  await done(back, error ? 'err' : 'ok', error ? error.message : 'Đã ghi phiếu của bạn.')
}

export async function acceptNomination(form: FormData) {
  const { supabase } = await signedIn()
  const id = Number(str(form, 'id'))
  const { error } = await supabase.rpc('accept_nomination', { p_id: id })
  await done(`/governance#de-cu-${id}`, error ? 'err' : 'ok', error ? error.message : 'Bạn đã nhận lời đề cử.')
}

export async function withdrawNomination(form: FormData) {
  const { supabase } = await signedIn()
  const id = Number(str(form, 'id'))
  const { error } = await supabase.rpc('withdraw_nomination', { p_id: id })
  await done('/governance', error ? 'err' : 'ok', error ? error.message : 'Đã rút đề cử.')
}

export async function decideNomination(form: FormData) {
  const { supabase } = await signedIn()
  const { error } = await supabase.rpc('decide_nomination', {
    p_id: Number(str(form, 'id')),
    p_approve: str(form, 'decision') === 'approve',
    p_note: str(form, 'note').slice(0, 1000),
  })
  await done('/admin/nominations', error ? 'err' : 'ok', error ? error.message : 'Đã quyết định đề cử.')
}
