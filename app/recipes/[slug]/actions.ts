'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { refreshRecipes } from '@/lib/api/ingredients.service'
import { createClient } from '@/lib/supabase/server'
import { activeDossierId, pifHref } from '@/lib/pif-load'
import { setFlash } from '@/lib/flash'
import { SAMPLE_CODES } from '@/lib/stability'
import { insertPlan } from '@/lib/stability-db'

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
  if (!error) refreshRecipes()
  await back(slug, error ? { err: `Không lưu được đánh giá: ${error.message}` } : { ok: mine ? 'Đã cập nhật đánh giá.' : 'Cảm ơn bạn đã đánh giá.' }, '#danh-gia')
}

export async function deleteRating(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const { error } = await supabase.from('ratings').delete().eq('recipe_id', str(form, 'recipe_id')).eq('user_id', user.id)
  if (!error) refreshRecipes()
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
  if (!error) refreshRecipes()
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
  revalidatePath('/my/collections')
  await back(slug, error ? { err: `Không lưu được: ${error.message}` } : { ok: str(form, 'on') === '1' ? 'Đã lưu vào công thức yêu thích.' : 'Đã bỏ khỏi công thức yêu thích.' }, '')
}

export async function logMake(form: FormData) {
  const slug = str(form, 'slug')
  const { supabase, user } = await requireUser(slug)
  const batch = Number(str(form, 'batch_g'))
  const phRaw = str(form, 'ph_measured').replace(',', '.')
  const ph = Number(phRaw)
  const { data: made, error } = await supabase.from('recipe_makes').insert({
    recipe_id: str(form, 'recipe_id'),
    user_id: user.id,
    batch_g: batch > 0 ? batch : null,
    ph_measured: phRaw && Number.isFinite(ph) && ph >= 0 && ph <= 14 ? ph : null,
    note: str(form, 'note') || null,
  }).select('id').single()
  if (error || !made) return back(slug, { err: `Không lưu được: ${error?.message ?? 'lỗi không rõ'}` })
  let pantryMsg = ''
  // Nguồn riêng chọn trong chế độ làm (src_<ingredient_id> = id nguồn); trigger kiểm tra nguồn là của người ghi
  const srcRows = [...form.entries()]
    .filter(([k, v]) => k.startsWith('src_') && /^ing_[\w-]{1,80}$/.test(k.slice(4)) && /^\d{1,12}$/.test(String(v)))
    .slice(0, 40)
    .map(([k, v]) => ({ make_id: made.id, ingredient_id: k.slice(4), source_id: Number(v) }))
  let srcMsg = ''
  if (srcRows.length) {
    const { error: se } = await supabase.from('make_ingredient_sources').insert(srcRows)
    srcMsg = se ? ' Chưa gắn được nguồn riêng, bạn ghi lại ở trang mẻ nhé.' : ` Đã gắn ${srcRows.length} nguồn riêng vào mẻ.`
  }
  if (str(form, 'deduct') === '1' && batch > 0 && batch <= 100000) pantryMsg = await deductPantry(supabase, str(form, 'recipe_id'), batch)
  // Từ chế độ làm: mở trang mẻ, kèm bộ mẫu thử nhanh nếu chọn chia mẻ
  if (str(form, 'open') === 'batch') {
    let stabMsg = ''
    if (str(form, 'stab') === '1') {
      const codes = SAMPLE_CODES.filter((c) => form.get(`s_${c}`) === 'on')
      const w = Number(str(form, 'stab_weight').replace(',', '.'))
      if (codes.length) {
        const e = await insertPlan(supabase, made.id, codes, Number.isFinite(w) && w > 0 && w <= 10000 ? w : null, null)
        stabMsg = e ? ` ${e}` : ` Đã tạo bộ mẫu thử nhanh ${codes.join(', ')}.`
      }
    }
    revalidatePath('/my/batches')
    await setFlash('ok', `Đã ghi mẻ.${srcMsg}${stabMsg}${pantryMsg}`)
    // “Ghi mẻ và sang hồ sơ”
    if (str(form, 'next') === 'pif') redirect(pifHref(await activeDossierId(supabase, str(form, 'recipe_id')), slug))
    redirect(`/my/batches/${made.id}`)
  }
  await back(slug, { ok: `Cảm ơn bạn đã chia sẻ mẻ làm thử! Ghi tiếp nhật ký sau 1, 4, 12 tuần ở trang Nhật ký mẻ.${pantryMsg}` })
}

/** Trừ lượng nguyên liệu mẻ vừa làm khỏi tủ (chỉ món có ghi lượng còn lại). Trả về câu báo kết quả. */
async function deductPantry(supabase: Awaited<ReturnType<typeof createClient>>, recipeId: string, batch: number) {
  const { data: items } = await supabase.from('recipe_items').select('ingredient_id, percentage').eq('recipe_id', recipeId)
  const used = new Map<string, number>()
  for (const i of (items ?? []) as { ingredient_id: string; percentage: number }[]) {
    const g = (Number(i.percentage) * batch) / 100
    if (g > 0) used.set(i.ingredient_id, (used.get(i.ingredient_id) ?? 0) + g)
  }
  if (!used.size) return ''
  const { data: rows } = await supabase.from('my_pantry').select('ingredient_id, amount_g, ingredient:ingredients(name_vi)').in('ingredient_id', [...used.keys()]).not('amount_g', 'is', null)
  const tracked = (rows ?? []) as unknown as { ingredient_id: string; amount_g: number; ingredient: { name_vi: string } | null }[]
  if (!tracked.length) return ' Tủ nguyên liệu chưa ghi lượng còn lại của món nào trong công thức này nên không trừ.'
  const done: string[] = []
  const empty: string[] = []
  for (const r of tracked) {
    const g = used.get(r.ingredient_id) ?? 0
    const left = Math.max(0, Math.round((Number(r.amount_g) - g) * 100) / 100)
    const { error } = await supabase.from('my_pantry').update({ amount_g: left }).eq('ingredient_id', r.ingredient_id)
    if (error) continue
    const name = r.ingredient?.name_vi ?? r.ingredient_id
    done.push(`${name} −${g < 10 ? g.toFixed(1) : Math.round(g)} g`)
    if (left < 10) empty.push(left === 0 ? `${name} (hết)` : `${name} (còn ${left} g)`)
  }
  revalidatePath('/my/pantry')
  return `${done.length ? ` Đã trừ khỏi tủ: ${done.join(', ')}.` : ''}${empty.length ? ` Sắp hết: ${empty.join(', ')}.` : ''}`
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
