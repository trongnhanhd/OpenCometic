'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
/** Tiêu chí tuỳ chọn: 1–5 hoặc null */
const score = (f: FormData, k: string) => {
  const n = Number(str(f, k))
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null
}

async function done(id: string, params: { ok: string } | { err: string }): Promise<never> {
  await setFlash('ok' in params ? 'ok' : 'err', 'ok' in params ? params.ok : params.err)
  revalidatePath('/ingredients')
  revalidatePath(`/ingredients/${id}`)
  redirect(`/ingredients/${id}#danh-gia`)
}

async function requireUser(id: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(`/ingredients/${id}`)}`)
  return { supabase, userId: data.user.id }
}

/** Thêm hoặc sửa đánh giá của mình cho một nguyên liệu (mỗi người một đánh giá). */
export async function saveReview(form: FormData) {
  const id = str(form, 'ingredient_id')
  const { supabase, userId } = await requireUser(id)
  const stars = score(form, 'stars')
  if (!stars) await done(id, { err: 'Hãy chọn số sao từ 1 đến 5.' })
  const review = {
    stars: stars!,
    quality: score(form, 'quality'),
    ease: score(form, 'ease'),
    scent: score(form, 'scent'),
    where_to_buy: str(form, 'where_to_buy').slice(0, 200) || null,
    body: str(form, 'body').slice(0, 4000) || null,
  }
  const { data: mine } = await supabase.from('ingredient_reviews').select('id').eq('ingredient_id', id).eq('user_id', userId).maybeSingle()
  const { error } = mine
    ? await supabase.from('ingredient_reviews').update(review).eq('id', mine.id)
    : await supabase.from('ingredient_reviews').insert({ ...review, ingredient_id: id })
  await done(id, error ? { err: `Không lưu được đánh giá: ${error.message}` } : { ok: mine ? 'Đã cập nhật đánh giá của bạn.' : 'Cảm ơn bạn đã đánh giá.' })
}

export async function deleteReview(form: FormData) {
  const id = str(form, 'ingredient_id')
  const { supabase } = await requireUser(id)
  const { error, count } = await supabase.from('ingredient_reviews').delete({ count: 'exact' }).eq('id', Number(str(form, 'id')))
  await done(id, error || !count ? { err: `Không xoá được: ${error?.message ?? 'bạn không có quyền xoá đánh giá này'}` } : { ok: 'Đã xoá đánh giá.' })
}

export async function moderateReview(form: FormData) {
  const id = str(form, 'ingredient_id')
  const { supabase } = await requireUser(id)
  const { error } = await supabase.rpc('moderate_ingredient_review', {
    p_id: Number(str(form, 'id')),
    p_status: str(form, 'status'),
    p_note: str(form, 'note') || null,
  })
  await done(id, error ? { err: error.message } : { ok: 'Đã cập nhật đánh giá.' })
}
