import { revalidatePath } from 'next/cache'
import { after, NextResponse } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { isPayPalId, paypalReady, type CaptureReply, type CaptureState } from '@/lib/paypal'
import { settle } from '@/lib/paypal-settle'
import { createClient, createPublicClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const MESSAGE: Record<CaptureState, string> = {
  paid: 'Gói của bạn đã kích hoạt',
  pending: 'PayPal đang xử lý khoản tiền này. Gói tự kích hoạt khi xong, bạn không cần trả lại lần nữa',
  review: 'Đã nhận tiền nhưng chưa kích hoạt được gói. Ban quản trị đã được báo để xử lý hoặc hoàn tiền',
  declined: 'Thẻ hoặc tài khoản bị từ chối, bạn chưa bị trừ tiền. Hãy chọn thẻ hoặc nguồn tiền khác',
  closed: 'Đơn này không còn chờ thanh toán. Bạn chưa bị trừ tiền',
}
const STATUS: Record<CaptureState, number> = { paid: 200, pending: 202, review: 200, declined: 402, closed: 409 }
const say = (state: CaptureState) => NextResponse.json({ state, message: MESSAGE[state] } satisfies CaptureReply, { status: STATUS[state], headers: { 'Cache-Control': 'no-store' } })
const error = (status: number, text: string) => NextResponse.json({ error: text }, { status, headers: { 'Cache-Control': 'no-store' } })

/** POST /api/payments/paypal/capture-order {paypal_order_id}: khách vừa duyệt ở PayPal, thu tiền rồi kích hoạt gói */
export async function POST(req: Request) {
  if (!paypalReady()) return error(503, 'Thanh toán PayPal chưa được bật')
  const id = ((await req.json().catch(() => null)) as { paypal_order_id?: unknown } | null)?.paypal_order_id
  if (!isPayPalId(id)) return error(400, 'Mã lệnh PayPal không hợp lệ')
  const { data: auth } = await (await createClient()).auth.getUser()
  if (!auth.user) return error(401, 'Phiên đăng nhập đã hết. Hãy đăng nhập lại')

  try {
    const state = await settle(createPublicClient(), id, auth.user.id)
    if (state === 'missing') return error(404, 'Không tìm thấy lệnh PayPal này')
    if (state === 'paid') {
      after(sendPendingEmails)
      revalidatePath('/nang-cap')
    }
    return say(state)
  } catch (e) {
    console.error(`paypal capture-order ${id}`, e)
    // Không chắc PayPal đã thu hay chưa: đừng mời khách trả lần nữa ngay
    return error(502, 'Chưa xác nhận được với PayPal. Hãy bấm Kiểm tra lại, đừng trả thêm lần nữa')
  }
}
