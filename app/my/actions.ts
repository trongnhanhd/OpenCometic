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
