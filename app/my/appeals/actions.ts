'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { APPEAL_ENTITY } from '@/lib/appeals'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function done(path: string, kind: 'ok' | 'err', msg: string): Promise<never> {
  await setFlash(kind, msg)
  revalidatePath(path)
  redirect(path)
}

export async function submitAppeal(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my/appeals')
  const type = str(form, 'entity_type')
  const reason = str(form, 'reason').slice(0, 2000)
  if (!(type in APPEAL_ENTITY)) await done('/my/appeals', 'err', 'Loại nội dung không hợp lệ.')
  if (reason.length < 20) await done('/my/appeals', 'err', 'Lý do kháng nghị cần ít nhất 20 ký tự.')
  const { error } = await supabase.from('appeals').insert({ entity_type: type, entity_id: str(form, 'entity_id').slice(0, 100), reason })
  await done('/my/appeals', error ? 'err' : 'ok', error ? error.message : 'Đã gửi kháng nghị. Một quản trị viên sẽ xem xét và bạn sẽ nhận thông báo.')
}

export async function withdrawAppeal(form: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.from('appeals').delete().eq('id', Number(str(form, 'id'))).select('id')
  await done('/my/appeals', error || !data?.length ? 'err' : 'ok', error ? error.message : data?.length ? 'Đã rút kháng nghị.' : 'Không rút được kháng nghị này.')
}

export async function decideAppeal(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('decide_appeal', {
    p_id: Number(str(form, 'id')),
    p_overturn: str(form, 'decision') === 'overturn',
    p_note: str(form, 'note').slice(0, 1000),
  })
  await done('/admin/appeals', error ? 'err' : 'ok', error ? error.message : 'Đã xét kháng nghị.')
}
