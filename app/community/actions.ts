'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { setFlash } from '@/lib/flash'
import { RULES_PATH, RULES_POST_ID, rulesHref, saysAgree } from '@/lib/rules'
import { safeNextPath } from '@/lib/safe-redirect'
import { SITE_URL } from '@/lib/supabase/env'
import { refreshTag } from '@/lib/shared-cache'
import { FORUM_CATEGORIES, FORUM_CATEGORY, SUBJECT_KINDS } from '@/lib/forum'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const opt = (f: FormData, k: string) => str(f, k) || null

async function done(path: string, params: { ok: string } | { err: string }, hash = ''): Promise<never> {
  await setFlash('ok' in params ? 'ok' : 'err', 'ok' in params ? params.ok : params.err)
  revalidatePath('/community')
  if ('ok' in params) refreshTag('forum') // cột bên của trang cộng đồng lưu đệm chung
  revalidatePath(path)
  redirect(path + hash)
}

async function requireUser(next: string) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  return supabase
}

/** Lỗi từ CSDL: đổi vài lỗi ràng buộc thường gặp thành câu dễ hiểu. */
function friendly(msg: string) {
  if (msg.includes('forum_posts_news_source')) return 'Tin luật và tin tức cần có liên kết nguồn (http hoặc https).'
  if (msg.includes('source_url')) return 'Liên kết nguồn phải bắt đầu bằng http:// hoặc https://.'
  if (msg.includes('forum_posts_review_fields')) return 'Bài đánh giá cần đủ số sao, loại đối tượng và tên đối tượng.'
  if (msg.includes('title')) return 'Tiêu đề cần từ 5 đến 200 ký tự.'
  return msg
}

function readPost(form: FormData) {
  return {
    title: str(form, 'title'),
    body: str(form, 'body'),
    source_url: opt(form, 'source_url'),
    seo_description: opt(form, 'seo_description'),
  }
}

/** Ba ô của bài đánh giá; chủ đề khác thì để trống hết */
function readReview(form: FormData, category: string) {
  if (category !== 'review') return { rating: null, subject_kind: null, subject_name: null }
  const rating = Number(str(form, 'rating'))
  const kind = str(form, 'subject_kind')
  return {
    rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null,
    subject_kind: SUBJECT_KINDS.includes(kind) ? kind : null,
    subject_name: str(form, 'subject_name').slice(0, 120) || null,
  }
}

export async function createPost(form: FormData) {
  const supabase = await requireUser('/community/new')
  const category = str(form, 'category')
  const post = readPost(form)
  const back = `/community/new?c=${encodeURIComponent(category)}`
  if (!FORUM_CATEGORIES.includes(category)) await done(back, { err: 'Chọn một chủ đề.' })
  if (post.title.length < 5) await done(back, { err: 'Tiêu đề cần ít nhất 5 ký tự.' })
  if (!post.body) await done(back, { err: 'Nội dung đang trống.' })
  if (FORUM_CATEGORY[category].needsSource && !post.source_url) await done(back, { err: 'Tin luật và tin tức cần có liên kết nguồn.' })
  const review = readReview(form, category)
  if (category === 'review' && (!review.rating || !review.subject_kind || !review.subject_name)) {
    await done(back, { err: 'Bài đánh giá cần chọn số sao, loại đối tượng và tên đối tượng.' })
  }
  const { data, error } = await supabase
    .from('forum_posts')
    .insert({ ...post, ...review, category, recipe_id: opt(form, 'recipe_id'), ingredient_id: opt(form, 'ingredient_id') })
    .select('id, status')
    .single()
  if (error || !data) await done(back, { err: `Không đăng được bài: ${friendly(error?.message ?? '')}` })
  await done(`/community/${data!.id}`, {
    ok: data!.status === 'pending' ? 'Đã gửi bài. Tin luật và tin tức sẽ hiện sau khi điều hành viên đối chiếu nguồn.' : 'Đã đăng bài.',
  })
}

export async function updatePost(form: FormData) {
  const id = Number(str(form, 'id'))
  const supabase = await requireUser(`/community/${id}/edit`)
  const post = readPost(form)
  const rating = Number(str(form, 'rating'))
  const subjectName = str(form, 'subject_name')
  const extra = subjectName
    ? { subject_name: subjectName.slice(0, 120), ...(Number.isInteger(rating) && rating >= 1 && rating <= 5 ? { rating } : {}) }
    : {}
  const { data, error } = await supabase.from('forum_posts').update({ ...post, ...extra }).eq('id', id).select('status').maybeSingle()
  if (error || !data) await done(`/community/${id}/edit`, { err: `Không lưu được: ${friendly(error?.message ?? 'bạn không có quyền sửa bài này')}` })
  await done(`/community/${id}`, { ok: data!.status === 'pending' ? 'Đã lưu. Bài chờ điều hành viên duyệt lại.' : 'Đã lưu thay đổi.' })
}

export async function deletePost(form: FormData) {
  const id = Number(str(form, 'id'))
  const supabase = await requireUser(`/community/${id}`)
  const { error, count } = await supabase.from('forum_posts').delete({ count: 'exact' }).eq('id', id)
  if (error || !count) await done(`/community/${id}`, { err: `Không xoá được: ${error?.message ?? 'bạn không có quyền xoá bài này'}` })
  await done('/community', { ok: 'Đã xoá bài viết.' })
}

export async function addReply(form: FormData) {
  const id = Number(str(form, 'post_id'))
  const supabase = await requireUser(`/community/${id}`)
  const body = str(form, 'body')
  if (!body) await done(`/community/${id}`, { err: 'Trả lời đang trống.' }, '#tra-loi')
  // Ô "Đồng ý" ở bài quy tắc: đồng ý xong thì về nơi đang xem dở
  if (id === RULES_POST_ID && form.has('agree')) {
    const next = safeNextPath(str(form, 'next') || '/community', SITE_URL)
    if (!saysAgree(body)) await done(rulesHref(next), { err: 'Bạn gõ hai chữ “Đồng ý” vào ô bình luận nhé.' })
    const { error } = await supabase.from('forum_replies').insert({ post_id: id, body })
    if (error) await done(rulesHref(next), { err: `Không gửi được: ${error.message}` })
    revalidatePath(RULES_PATH)
    await done(next, { ok: 'Cảm ơn bạn đã đồng ý. Giờ bạn đăng bài, bình luận và đánh giá được rồi.' })
  }
  const { error } = await supabase.from('forum_replies').insert({ post_id: id, body })
  await done(`/community/${id}`, error ? { err: `Không gửi được: ${error.message}` } : { ok: 'Đã gửi trả lời.' }, '#tra-loi')
}

export async function deleteReply(form: FormData) {
  const id = Number(str(form, 'post_id'))
  const supabase = await requireUser(`/community/${id}`)
  const { error } = await supabase.from('forum_replies').delete().eq('id', Number(str(form, 'id')))
  await done(`/community/${id}`, error ? { err: error.message } : { ok: 'Đã xoá trả lời.' }, '#tra-loi')
}

export async function moderatePost(form: FormData) {
  const id = Number(str(form, 'id'))
  const supabase = await requireUser(`/community/${id}`)
  const { error } = await supabase.rpc('moderate_forum_post', { p_id: id, p_status: str(form, 'status'), p_note: opt(form, 'note') })
  const back = str(form, 'back') === 'admin' ? '/admin/community' : `/community/${id}`
  await done(back, error ? { err: error.message } : { ok: 'Đã cập nhật trạng thái bài viết.' })
}

export async function setPostFlags(form: FormData) {
  const id = Number(str(form, 'id'))
  const supabase = await requireUser(`/community/${id}`)
  const { error } = await supabase.rpc('set_forum_post_flags', { p_id: id, p_pinned: str(form, 'pinned') === 'true', p_locked: str(form, 'locked') === 'true' })
  await done(`/community/${id}`, error ? { err: error.message } : { ok: 'Đã cập nhật bài viết.' })
}

export async function moderateReply(form: FormData) {
  const id = Number(str(form, 'post_id'))
  const supabase = await requireUser(`/community/${id}`)
  const { error } = await supabase.rpc('moderate_forum_reply', { p_id: Number(str(form, 'id')), p_status: str(form, 'status'), p_note: null })
  await done(`/community/${id}`, error ? { err: error.message } : { ok: 'Đã cập nhật trả lời.' }, '#tra-loi')
}
