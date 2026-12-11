'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function saveRecipeAction(payload: Record<string, unknown>): Promise<{ error: string }> {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) redirect('/login?next=/recipes/new')
  const { data, error } = await supabase.rpc('save_recipe', { p: payload })
  if (error) return { error: error.message }
  const saved = data as { slug: string }
  revalidatePath(`/recipes/${saved.slug}`)
  revalidatePath('/my')
  redirect(`/recipes/${saved.slug}?ok=${encodeURIComponent('Đã lưu công thức.')}`)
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
  const msg: Record<string, string> = error
    ? { err: error.message }
    : { ok: form.get('status') === 'pending_review' ? 'Đã gửi duyệt. Điều hành viên sẽ xem xét công thức và các cảnh báo.' : 'Đã cập nhật trạng thái.' }
  redirect(`/recipes/${slug}?${new URLSearchParams(msg).toString()}`)
}
