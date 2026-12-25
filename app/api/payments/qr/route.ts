import type { NextRequest } from 'next/server'
import { isPayCode, payLeft, paymentConfigured, vietQrUrl, type PayState } from '@/lib/payment'
import { createClient } from '@/lib/supabase/server'

const fail = (status: number, text: string) => new Response(text, { status, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } })
const MAX_BYTES = 2_000_000

/** GET /api/payments/qr?ma=…: ảnh mã QR của đơn, trả từ chính trang này để trình duyệt lưu được về máy. Số tiền lấy từ CSDL, chỉ chủ đơn tải được. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('ma')
  if (!isPayCode(code) || !paymentConfigured()) return fail(400, 'Mã đơn không hợp lệ')
  const { data } = await (await createClient()).rpc('my_payment', { p_code: code })
  const pay = data as PayState | null
  if (!pay || pay.state !== 'waiting') return fail(404, 'Không có đơn nào đang chờ thanh toán với mã này')
  try {
    const r = await fetch(vietQrUrl(payLeft(pay), code), { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    const type = r.headers.get('content-type')?.split(';')[0] ?? ''
    const body = await r.arrayBuffer()
    if (!r.ok || !/^image\/(png|jpeg|webp)$/.test(type) || body.byteLength > MAX_BYTES) return fail(502, 'Chưa tạo được ảnh mã QR')
    return new Response(body, { headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'Content-Disposition': `attachment; filename="${code}.${type === 'image/jpeg' ? 'jpg' : type.slice(6)}"` } })
  } catch {
    return fail(502, 'Chưa tạo được ảnh mã QR')
  }
}
