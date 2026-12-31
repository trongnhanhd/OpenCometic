'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { setFlash } from '@/lib/flash'
import { createClient } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

/** Quay lại đúng nhóm, từ khoá và trang đang xem */
async function done(form: FormData, error: { message: string } | null, ok: string): Promise<never> {
  await setFlash(error ? 'err' : 'ok', error ? `${error.message}.` : ok)
  revalidatePath('/admin')
  revalidatePath('/admin/thanh-vien')
  const back = str(form, 'back')
  redirect(/^\/admin\/thanh-vien(\?[\w\-=&%+.]*)?$/.test(back) ? back : '/admin/thanh-vien')
}

export async function messageMember(form: FormData) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('message_member', { p_user: str(form, 'id'), p_title: str(form, 'title'), p_body: str(form, 'body') })
  return done(form, error, `Đã nhắn ${data}. Tin nằm ở trang Thông báo của người đó.`)
}

export async function setExpert(form: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_expert', { p_user: str(form, 'id'), p_title: str(form, 'expert_title').slice(0, 80) })
  return done(form, error, 'Đã cập nhật danh hiệu chuyên gia.')
}

/** Chỉ đổi giữa thành viên và điều hành viên; quản trị viên ở /admin/quan-tri-vien */
export async function setRole(form: FormData) {
  const supabase = await createClient()
  const role = str(form, 'role') === 'moderator' ? 'moderator' : 'member'
  const { data, error } = await supabase.from('profiles').update({ role }).eq('id', str(form, 'id')).neq('role', 'admin').select('id')
  return done(form, error ?? (data?.length ? null : { message: 'Người này không còn trong danh sách thành viên' }), 'Đã cập nhật vai trò.')
}
