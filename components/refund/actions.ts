'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { isPayCode } from '@/lib/payment'
import { MIME, PHOTO_MAX_BYTES, sniffImage } from '@/lib/photos'
import { RECEIPT_BUCKET } from '@/lib/receipts'
import { getViewer } from '@/lib/supabase/server'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

/** Khách đã chuyển tiền mà đơn bị huỷ: gửi tài khoản nhận lại tiền. Trả về lời báo lỗi, null là xong. */
export async function openRefund(form: FormData): Promise<string | null> {
  const code = str(form, 'code')
  if (!isPayCode(code)) return 'Mã đơn không hợp lệ'
  const { supabase, user } = await getViewer()
  if (!user) return 'Phiên đăng nhập đã hết. Hãy tải lại trang và đăng nhập lại'
  const f = form.get('photo')
  let path: string | null = null
  if (f instanceof File && f.size > 0) {
    if (f.size > PHOTO_MAX_BYTES) return 'Ảnh tối đa 3 MB. Hãy thu nhỏ ảnh rồi thử lại'
    const bytes = new Uint8Array(await f.arrayBuffer())
    const ext = sniffImage(bytes)
    if (!ext) return 'Chỉ nhận ảnh JPEG, PNG hoặc WebP'
    path = `${user.id}/${randomUUID()}.${ext}`
    const up = await supabase.storage.from(RECEIPT_BUCKET).upload(path, bytes, { contentType: MIME[ext], upsert: false })
    if (up.error) return 'Chưa tải được ảnh. Hãy thử lại'
  }
  const { error } = await supabase.rpc('open_refund_claim', {
    p_code: code, p_amount: Number(str(form, 'amount').replace(/\D/g, '')) || 0, p_bank: str(form, 'bank').slice(0, 60),
    p_account: str(form, 'account').slice(0, 40), p_name: str(form, 'name').slice(0, 80), p_note: str(form, 'note').slice(0, 300) || null, p_photo: path,
  })
  if (error) {
    if (path) await supabase.storage.from(RECEIPT_BUCKET).remove([path])
    return error.message
  }
  revalidatePath('/cua-toi/don-hang', 'layout')
  revalidatePath('/nang-cap')
  revalidatePath('/exclusive', 'layout')
  return null
}
