import { after, NextResponse } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { capturedIdOf, orderIdOf, paypalDbKey, paypalReady, refundedOf, verifyWebhook, type PayPalEvent } from '@/lib/paypal'
import { complete, fail, settle } from '@/lib/paypal-settle'
import { createPublicClient } from '@/lib/supabase/server'

// Webhook PayPal. Mọi sự kiện đều được xác minh chữ ký với PayPal trước khi đụng tới đơn.
//   CHECKOUT.ORDER.APPROVED            khách đã duyệt nhưng đóng trình duyệt trước khi trang kịp thu tiền: thu hộ
//   PAYMENT.CAPTURE.COMPLETED          tiền đã về: kích hoạt gói nếu chưa kích hoạt
//   PAYMENT.CAPTURE.DENIED, DECLINED   khoản thu bị từ chối
//   PAYMENT.CAPTURE.REFUNDED, REVERSED đã trả lại tiền cho khách
// Trả 2xx thì PayPal thôi gửi. Lỗi tạm thời trả 500 để PayPal gửi lại; xử lý lại không cộng hạn lần hai.
export const dynamic = 'force-dynamic'

const done = (result: string) => NextResponse.json({ received: true, result })
const no = (status: number, message: string) => NextResponse.json({ received: false, message }, { status })

async function handle(event: PayPalEvent): Promise<string> {
  const db = createPublicClient()
  switch (event.event_type) {
    case 'CHECKOUT.ORDER.APPROVED':
      return settle(db, event.resource.id)
    case 'PAYMENT.CAPTURE.COMPLETED': {
      const order = orderIdOf(event.resource)
      return order ? complete(db, order, event.resource.id, event) : 'unknown'
    }
    case 'PAYMENT.CAPTURE.DENIED':
    case 'PAYMENT.CAPTURE.DECLINED': {
      const order = orderIdOf(event.resource)
      if (order) await fail(db, order, event)
      return order ? 'failed' : 'unknown'
    }
    case 'PAYMENT.CAPTURE.REFUNDED':
    case 'PAYMENT.CAPTURE.REVERSED': {
      const { data, error } = await db.rpc('paypal_refunded', { p_key: paypalDbKey(), p_paypal_capture_id: capturedIdOf(event.resource), p_refunded: refundedOf(event.resource), p_raw_payload: event })
      if (error) throw new Error(`paypal_refunded: ${error.message}`)
      return data as string
    }
    default:
      return 'ignored'
  }
}

export async function POST(req: Request) {
  if (!paypalReady()) return no(503, 'Chưa cấu hình PayPal')
  const raw = await req.text()
  if (raw.length > 200_000) return no(413, 'Nội dung quá dài')
  let event: PayPalEvent
  try {
    event = JSON.parse(raw) as PayPalEvent
  } catch {
    return no(400, 'JSON không hợp lệ')
  }
  if (!event || typeof event !== 'object' || typeof event.event_type !== 'string' || !event.resource) return no(400, 'Sự kiện không hợp lệ')

  try {
    if (!(await verifyWebhook(raw, req.headers))) {
      console.warn(`paypal webhook: chữ ký không hợp lệ, sự kiện ${String(event.id).slice(0, 60)}`)
      return no(401, 'Chữ ký không hợp lệ')
    }
    const result = await handle(event)
    console.info(`paypal webhook ${event.event_type} ${event.id}: ${result}`)
    if (result === 'applied' || result === 'paid') after(sendPendingEmails)
    return done(result)
  } catch (e) {
    console.error(`paypal webhook ${event.event_type} ${event.id}`, e)
    return no(500, 'Lỗi tạm thời')
  }
}
