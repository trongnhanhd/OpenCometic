'use server'

import { randomUUID } from 'node:crypto'
import { after } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { isPayCode } from '@/lib/payment'
import { MIME, PHOTO_MAX_BYTES, sniffImage } from '@/lib/photos'
import { RECEIPT_BUCKET } from '@/lib/receipts'
import { getViewer } from '@/lib/supabase/server'

export type ReceiptResult = { ok: boolean; error?: string } | null

/** Khách đã chuyển khoản mà đơn chưa tự xác nhận: gửi ảnh biên lai cho quản trị viên duyệt */
export async function sendReceipt(_: ReceiptResult, form: FormData): Promise<ReceiptResult> {
  const code = String(form.get('code') ?? '')
  const f = form.get('photo')
  if (!isPayCode(code)) return { ok: false, error: 'Mã đơn không hợp lệ' }
  if (!(f instanceof File) || f.size === 0) return { ok: false, error: 'Hãy chọn ảnh biên lai' }
  if (f.size > PHOTO_MAX_BYTES) return { ok: false, error: 'Ảnh tối đa 3 MB. Hãy thu nhỏ ảnh rồi thử lại' }
  const bytes = new Uint8Array(await f.arrayBuffer())
  const ext = sniffImage(bytes)
  if (!ext) return { ok: false, error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP' }
  const { supabase, user } = await getViewer()
  if (!user) return { ok: false, error: 'Phiên đăng nhập đã hết. Hãy tải lại trang và đăng nhập lại' }
  const path = `${user.id}/${randomUUID()}.${ext}`
  const up = await supabase.storage.from(RECEIPT_BUCKET).upload(path, bytes, { contentType: MIME[ext], upsert: false })
  if (up.error) return { ok: false, error: 'Chưa tải được ảnh. Hãy thử lại' }
  const { error } = await supabase.rpc('send_payment_receipt', { p_code: code, p_photo: path, p_note: String(form.get('note') ?? '').trim().slice(0, 300) || null })
  if (error) {
    await supabase.storage.from(RECEIPT_BUCKET).remove([path])
    return { ok: false, error: error.message }
  }
  after(sendPendingEmails)
  return { ok: true }
}
