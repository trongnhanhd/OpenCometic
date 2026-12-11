'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function back(slug: string, params: { ok: string } | { err: string }): Promise<never> {
  await setFlash('ok' in params ? 'ok' : 'err', 'ok' in params ? params.ok : params.err)
  revalidatePath(`/recipes/${slug}`)
  redirect(`/recipes/${slug}#cong-dong`)
}

async function requireUser(slug: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=/recipes/${slug}`)
  return { supabase, user: data.user }
}

export async function addComment(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const body = str(form, 'body')
  if (!body) await back(slug, { err: 'Bình luận đang trống.' })
  const { error } = await supabase.from('comments').insert({ recipe_id: str(form, 'recipe_id'), user_id: user.id, body })
  await back(slug, error ? { err: `Không gửi được bình luận: ${error.message}` } : { ok: 'Đã đăng bình luận.' })
}

export async function deleteComment(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase } = await requireUser(slug)
  const { error } = await supabase.from('comments').delete().eq('id', Number(str(form, 'id')))
  await back(slug, error ? { err: error.message } : { ok: 'Đã xoá bình luận.' })
}

export async function moderateComment(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase } = await requireUser(slug)
  const { error } = await supabase.rpc('moderate_comment', {
    p_id: Number(str(form, 'id')),
    p_status: str(form, 'status'),
    p_note: null,
  })
  await back(slug, error ? { err: error.message } : { ok: 'Đã cập nhật bình luận.' })
}

export async function rate(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const stars = Number(str(form, 'stars'))
  if (!(stars >= 1 && stars <= 5)) await back(slug, { err: 'Chọn từ 1 đến 5 sao.' })
  const { error } = await supabase
    .from('ratings')
    .upsert({ recipe_id: str(form, 'recipe_id'), user_id: user.id, stars }, { onConflict: 'recipe_id,user_id' })
  await back(slug, error ? { err: `Không lưu được đánh giá: ${error.message}` } : { ok: 'Đã lưu đánh giá.' })
}

export async function logMake(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const batch = Number(str(form, 'batch_g'))
  const { error } = await supabase.from('recipe_makes').insert({
    recipe_id: str(form, 'recipe_id'),
    user_id: user.id,
    batch_g: batch > 0 ? batch : null,
    note: str(form, 'note') || null,
  })
  await back(slug, error ? { err: `Không lưu được: ${error.message}` } : { ok: 'Cảm ơn bạn đã chia sẻ mẻ làm thử!' })
}

export async function proposeWarning(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const text = str(form, 'text_vi')
  if (text.length < 10) await back(slug, { err: 'Nội dung cảnh báo cần ít nhất 10 ký tự.' })
  const { error } = await supabase.from('safety_warnings').insert({
    scope: 'recipe',
    target_id: str(form, 'recipe_id'),
    severity: str(form, 'severity'),
    category: str(form, 'category'),
    text_vi: text,
    created_by: user.id,
  })
  await back(slug, error ? { err: `Không gửi được đề xuất: ${error.message}` } : { ok: 'Đã gửi đề xuất cảnh báo. Điều hành viên sẽ xem xét.' })
}
