'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { DISPUTE_BUCKET } from '@/lib/disputes'
import { setFlash } from '@/lib/flash'
import { MIME, PHOTO_MAX_BYTES, sniffImage } from '@/lib/photos'
import { createClient } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
type Client = Awaited<ReturnType<typeof createClient>>

async function done(form: FormData, error: string | null | undefined, ok: string): Promise<never> {
  const back = str(form, 'back')
  await setFlash(error ? 'err' : 'ok', error ?? ok)
  revalidatePath('/cua-toi/don-hang')
  redirect(back.startsWith('/') && !back.startsWith('//') ? back : '/cua-toi/don-hang')
}

/** Đọc và kiểm tra ảnh trong form; không chọn ảnh thì trả null */
async function readPhoto(form: FormData): Promise<{ bytes: Uint8Array; ext: keyof typeof MIME } | string | null> {
  const f = form.get('photo')
  if (!(f instanceof File) || f.size === 0) return null
  if (f.size > PHOTO_MAX_BYTES) return 'Ảnh tối đa 3 MB. Hãy thu nhỏ ảnh rồi thử lại.'
  const bytes = new Uint8Array(await f.arrayBuffer())
  const ext = sniffImage(bytes)
  return ext ? { bytes, ext } : 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.'
}

async function attach(supabase: Client, id: number, photo: { bytes: Uint8Array; ext: keyof typeof MIME }): Promise<string | null> {
  const { data } = await supabase.auth.getUser()
  if (!data.user) return 'Hãy đăng nhập lại.'
  const path = `${data.user.id}/${randomUUID()}.${photo.ext}`
  const up = await supabase.storage.from(DISPUTE_BUCKET).upload(path, photo.bytes, { contentType: MIME[photo.ext], upsert: false })
  if (up.error) return `Không tải được ảnh: ${up.error.message}`
  const { error } = await supabase.rpc('add_dispute_photo', { p_id: id, p_path: path })
  if (error) await supabase.storage.from(DISPUTE_BUCKET).remove([path])
  return error?.message ?? null
}

export async function openDispute(form: FormData) {
  const body = str(form, 'body')
  if (body.length < 10) await done(form, 'Hãy mô tả vấn đề, ít nhất 10 ký tự.', '')
  // Ảnh hỏng thì dừng trước khi tạo khiếu nại
  const photo = await readPhoto(form)
  if (typeof photo === 'string') return done(form, photo, '')
  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc('open_kit_dispute', { p_order: Number(str(form, 'order_id')), p_kind: str(form, 'kind'), p_body: body.slice(0, 1000) })
  if (error) await done(form, error.message, '')
  const photoError = photo ? await attach(supabase, id as number, photo) : null
  await done(form, photoError && `Đã gửi khiếu nại nhưng chưa kèm được ảnh. ${photoError}`, 'Đã gửi khiếu nại cho người bán và ban quản trị.')
}

export async function addDisputePhoto(form: FormData) {
  const photo = await readPhoto(form)
  if (!photo || typeof photo === 'string') return done(form, photo ?? 'Chọn một ảnh để tải lên.', '')
  await done(form, await attach(await createClient(), Number(str(form, 'id')), photo), 'Đã thêm ảnh.')
}

export async function replyDispute(form: FormData) {
  const refund = str(form, 'refund') === '1'
  const { error } = await (await createClient()).rpc('reply_kit_dispute', { p_id: Number(str(form, 'id')), p_reply: str(form, 'reply').slice(0, 1000) || null, p_refund: refund })
  await done(form, error?.message, refund ? 'Đã đồng ý hoàn tiền và báo người mua. Hãy chuyển tiền cho họ.' : 'Đã gửi câu trả lời cho người mua.')
}

export async function withdrawDispute(form: FormData) {
  const { error } = await (await createClient()).rpc('withdraw_kit_dispute', { p_id: Number(str(form, 'id')) })
  await done(form, error?.message, 'Đã rút khiếu nại.')
}

export async function decideDispute(form: FormData) {
  const { error } = await (await createClient()).rpc('decide_kit_dispute', { p_id: Number(str(form, 'id')), p_outcome: str(form, 'outcome'), p_decision: str(form, 'decision') })
  revalidatePath('/admin/disputes')
  await done(form, error?.message, 'Đã quyết định và báo cho hai bên.')
}
