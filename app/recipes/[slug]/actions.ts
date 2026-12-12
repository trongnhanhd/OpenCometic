'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
/** Điểm 1–5 hoặc null (tiêu chí không chấm) */
const score = (f: FormData, k: string) => {
  const n = Number(str(f, k))
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null
}
const SKIN_TYPES = ['dry', 'oily', 'combination', 'normal', 'sensitive']

async function back(slug: string, params: { ok: string } | { err: string }, hash = '#cong-dong'): Promise<never> {
  await setFlash('ok' in params ? 'ok' : 'err', 'ok' in params ? params.ok : params.err)
  revalidatePath(`/recipes/${slug}`)
  redirect(`/recipes/${slug}${hash}`)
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
  const recipeId = str(form, 'recipe_id')
  const stars = score(form, 'stars')
  if (!stars) await back(slug, { err: 'Chọn từ 1 đến 5 sao.' })
  const weeks = Number(str(form, 'used_weeks'))
  const skin = str(form, 'skin_type')
  const review = {
    stars: stars!,
    ease: score(form, 'ease'),
    feel: score(form, 'feel'),
    stability: score(form, 'stability'),
    used_weeks: str(form, 'used_weeks') && Number.isInteger(weeks) && weeks >= 0 && weeks <= 104 ? weeks : null,
    skin_type: SKIN_TYPES.includes(skin) ? skin : null,
    body: str(form, 'body').slice(0, 4000) || null,
  }
  const { data: mine } = await supabase.from('ratings').select('stars').eq('recipe_id', recipeId).eq('user_id', user.id).maybeSingle()
  const { error } = mine
    ? await supabase.from('ratings').update(review).eq('recipe_id', recipeId).eq('user_id', user.id)
    : await supabase.from('ratings').insert({ ...review, recipe_id: recipeId })
  await back(slug, error ? { err: `Không lưu được đánh giá: ${error.message}` } : { ok: mine ? 'Đã cập nhật đánh giá.' : 'Cảm ơn bạn đã đánh giá.' }, '#danh-gia')
}

export async function deleteRating(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const { error } = await supabase.from('ratings').delete().eq('recipe_id', str(form, 'recipe_id')).eq('user_id', user.id)
  await back(slug, error ? { err: error.message } : { ok: 'Đã xoá đánh giá của bạn.' }, '#danh-gia')
}

export async function moderateRating(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase } = await requireUser(slug)
  const { error } = await supabase.rpc('moderate_rating', {
    p_recipe_id: str(form, 'recipe_id'),
    p_user_id: str(form, 'user_id'),
    p_status: str(form, 'status'),
    p_note: str(form, 'note') || null,
  })
  await back(slug, error ? { err: error.message } : { ok: 'Đã cập nhật đánh giá.' }, '#danh-gia')
}

/** Lưu / bỏ lưu công thức yêu thích */
export async function toggleFavorite(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const recipeId = str(form, 'recipe_id')
  const { error } = str(form, 'on') === '1'
    ? await supabase.from('recipe_favorites').insert({ recipe_id: recipeId })
    : await supabase.from('recipe_favorites').delete().eq('recipe_id', recipeId).eq('user_id', user.id)
  revalidatePath('/my/favorites')
  await back(slug, error ? { err: `Không lưu được: ${error.message}` } : { ok: str(form, 'on') === '1' ? 'Đã lưu vào công thức yêu thích.' : 'Đã bỏ khỏi công thức yêu thích.' }, '')
}

export async function logMake(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const batch = Number(str(form, 'batch_g'))
  const phRaw = str(form, 'ph_measured').replace(',', '.')
  const ph = Number(phRaw)
  const { error } = await supabase.from('recipe_makes').insert({
    recipe_id: str(form, 'recipe_id'),
    user_id: user.id,
    batch_g: batch > 0 ? batch : null,
    ph_measured: phRaw && Number.isFinite(ph) && ph >= 0 && ph <= 14 ? ph : null,
    note: str(form, 'note') || null,
  })
  await back(slug, error ? { err: `Không lưu được: ${error.message}` } : { ok: 'Cảm ơn bạn đã chia sẻ mẻ làm thử! Ghi tiếp nhật ký sau 1, 4, 12 tuần ở trang Nhật ký mẻ.' })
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

/** Ghi nhận công thức hợp / bình thường / không hợp với một hồ sơ da (verdict rỗng: xoá ghi nhận). */
export async function setSkinFeedback(form: FormData) {
  const slug = str(form, 'slug')
  const profile = str(form, 'profile_id')
  const { supabase } = await requireUser(slug)
  const raw = str(form, 'verdict')
  const verdict = raw === '' ? null : Number(raw)
  const { error } = await supabase.rpc('set_recipe_skin_feedback', {
    p_recipe_id: str(form, 'recipe_id'),
    p_profile_id: profile,
    p_verdict: verdict,
    p_note: str(form, 'note') || null,
  })
  if (error) await setFlash('err', `Không lưu được ghi nhận: ${error.message}`)
  revalidatePath(`/recipes/${slug}`)
  redirect(`/recipes/${slug}?hs=${encodeURIComponent(profile)}#hop-da`)
}
