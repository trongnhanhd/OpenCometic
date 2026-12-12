'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

/** Người đề xuất sửa cảnh báo đang chờ duyệt hoặc bị trả về "cần sửa"; sửa nội dung thì cảnh báo về lại hàng chờ duyệt (trigger guard_warning). */
export async function updateMyWarning(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my')
  const id = String(form.get('id') ?? '')
  const text = String(form.get('text_vi') ?? '').trim()
  if (text.length < 10) {
    await setFlash('err', 'Nội dung cảnh báo cần ít nhất 10 ký tự.')
    redirect('/my#canh-bao')
  }
  const { data: row, error } = await supabase
    .from('safety_warnings')
    .update({ text_vi: text })
    .eq('id', id)
    .eq('created_by', data.user.id)
    .select('status')
    .maybeSingle()
  revalidatePath('/my')
  revalidatePath('/admin')
  if (error || !row) await setFlash('err', `Không lưu được: ${error?.message ?? 'chỉ sửa được cảnh báo đang chờ duyệt hoặc cần sửa của bạn'}`)
  else if (row.status !== 'pending_review') await setFlash('err', 'Nội dung chưa thay đổi nên cảnh báo chưa được gửi lại. Hãy sửa theo ghi chú của người duyệt.')
  else await setFlash('ok', 'Đã lưu và gửi lại cảnh báo cho điều hành viên duyệt.')
  redirect('/my#canh-bao')
}

/** Sửa tên hiển thị và giới thiệu trên hồ sơ công khai. */
export async function updateProfile(form: FormData) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login?next=/my')
  const display_name = String(form.get('display_name') ?? '').trim().slice(0, 80)
  const bio = String(form.get('bio') ?? '').trim().slice(0, 500)
  if (!display_name) {
    await setFlash('err', 'Tên hiển thị không được để trống.')
    redirect('/my#gioi-thieu')
  }
  const { error } = await supabase.from('profiles').update({ display_name, bio: bio || null }).eq('id', data.user.id)
  await setFlash(error ? 'err' : 'ok', error ? `Không lưu được: ${error.message}` : 'Đã lưu hồ sơ công khai.')
  revalidatePath('/my')
  revalidatePath(`/u/${data.user.id}`)
  redirect('/my#gioi-thieu')
}
