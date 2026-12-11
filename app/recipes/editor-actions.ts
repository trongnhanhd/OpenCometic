'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

export async function saveRecipeAction(payload: Record<string, unknown>): Promise<{ error: string }> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/login?next=/recipes/new')
  const { data, error } = await supabase.rpc('save_recipe', { p: payload })
  if (error) return { error: error.message }
  const saved = data as { slug: string }
  revalidatePath(`/recipes/${saved.slug}`)
  revalidatePath('/my')
  await setFlash('ok', 'Đã lưu công thức.')
  redirect(`/recipes/${saved.slug}`)
}

export async function changeStatusAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_recipe_status', {
    p_id: String(form.get('id') ?? ''),
    p_status: String(form.get('status') ?? ''),
    p_note: null,
  })
  revalidatePath(`/recipes/${slug}`)
  revalidatePath('/my')
  revalidatePath('/admin')
  if (error) await setFlash('err', error.message)
  else await setFlash('ok', form.get('status') === 'pending_review' ? 'Đã gửi duyệt. Điều hành viên sẽ xem xét công thức và các cảnh báo.' : 'Đã cập nhật trạng thái.')
  redirect(`/recipes/${slug}`)
}

/** Tác giả: tạo phiên bản mới (bản sao, phiên bản + 1). Người khác: tạo bản phái sinh (phiên bản 1). */
export async function forkRecipeAction(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect(`/login?next=/recipes/${slug}`)
  const { data, error } = await supabase.rpc('fork_recipe', { p_id: String(form.get('id') ?? '') })
  if (error) {
    await setFlash('err', error.message)
    redirect(`/recipes/${slug}`)
  }
  const res = data as { slug: string; existing: boolean }
  revalidatePath('/my')
  const ok = res.existing
    ? 'Bạn đã có một bản đang soạn từ công thức này, mở lại bản đó.'
    : 'Đã tạo bản sao ở trạng thái nháp. Sửa xong thì gửi duyệt; bản đang xuất bản vẫn giữ nguyên cho tới khi bản mới được duyệt.'
  await setFlash('ok', ok)
  redirect(`/recipes/${res.slug}/edit`)
}
