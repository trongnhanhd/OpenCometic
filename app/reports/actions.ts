'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { refreshTag } from '@/lib/shared-cache'
import { REPORT_ENTITY, REPORT_REASON, safeBack } from '@/lib/reports'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

export async function reportContent(form: FormData) {
  const back = safeBack(str(form, 'back'))
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(back.split('#')[0])}`)
  const entity_type = str(form, 'entity_type')
  const reason = str(form, 'reason')
  if (!(entity_type in REPORT_ENTITY) || !(reason in REPORT_REASON)) {
    await setFlash('err', 'Chọn lý do báo cáo.')
    redirect(back)
  }
  const { error } = await supabase.from('content_reports').insert({
    entity_type,
    entity_id: str(form, 'entity_id'),
    reason,
    note: str(form, 'note').slice(0, 1000) || null,
  })
  if (error?.code === '23505') await setFlash('err', 'Bạn đã báo cáo nội dung này, điều hành viên đang xem xét.')
  else if (error) await setFlash('err', `Không gửi được báo cáo: ${error.message}`)
  else await setFlash('ok', 'Đã gửi báo cáo. Cảm ơn bạn, điều hành viên sẽ xem xét sớm.')
  revalidatePath('/admin/reports')
  redirect(back)
}

export async function resolveReport(form: FormData) {
  const supabase = await createClient()
  const status = str(form, 'status')
  const { data: n, error } = await supabase.rpc('resolve_report', {
    p_id: Number(str(form, 'id')),
    p_status: status,
    p_hide: str(form, 'hide') === '1',
    p_note: str(form, 'note') || null,
  })
  await setFlash(
    error ? 'err' : 'ok',
    error ? error.message : `${status === 'dismissed' ? 'Đã bỏ qua' : 'Đã xử lý'} ${n ?? 1} báo cáo.`,
  )
  if (!error) refreshTag('forum') // có thể vừa ẩn bài hay trả lời ở cộng đồng
  revalidatePath('/admin/reports')
  redirect('/admin/reports')
}

/** Xác nhận vi phạm và ẩn nội dung (bình luận, bài / trả lời cộng đồng, đánh giá nguyên liệu). */
export async function hideAndResolveReport(form: FormData) {
  form.set('hide', '1')
  form.set('status', 'resolved')
  await resolveReport(form)
}
