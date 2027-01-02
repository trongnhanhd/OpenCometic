import { NextResponse } from 'next/server'
import { within } from '@/lib/bot-guard'
import { createOrder, isPayPalId, paypalDbKey, paypalReady, type CreateReply } from '@/lib/paypal'
import { cleanCode } from '@/lib/promotions'
import { createClient, createPublicClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const reply = (status: number, body: CreateReply) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
type Begin = { order_id: string; code: string; name: string; amount: string; paypal_order_id: string | null; request_id: string }

/**
 * POST /api/payments/paypal/create-order {service_package_id, code?}
 * service_package_id là mã gói trong premium_plans, code là mã giảm giá. Số tiền do cơ sở dữ liệu tính, không nhận từ trình duyệt.
 */
export async function POST(req: Request) {
  if (!paypalReady()) return reply(503, { error: 'Thanh toán PayPal chưa được bật' })
  const body = (await req.json().catch(() => null)) as { service_package_id?: unknown; code?: unknown } | null
  const plan = body?.service_package_id
  if (typeof plan !== 'string' || !/^[a-z0-9_]{1,40}$/.test(plan)) return reply(400, { error: 'Gói không hợp lệ' })
  const code = typeof body?.code === 'string' ? cleanCode(body.code) : ''

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return reply(401, { error: 'Bạn cần đăng nhập để mua gói' })
  if (!within(`paypal:${auth.user.id}`, 20)) return reply(429, { error: 'Bạn bấm quá nhanh. Hãy thử lại sau một phút' })

  try {
    const { data, error } = await supabase.rpc('paypal_begin', { p_plan_id: plan, p_code: code || null })
    // P0001: lời từ chối viết sẵn cho người mua trong hàm SQL, ví dụ đang còn hạn gói. Lỗi khác thì không lộ chi tiết
    if (error?.code === 'P0001') return reply(409, { error: error.message })
    if (error) throw new Error(`paypal_begin: ${error.message}`)
    const o = data as Begin
    if (o.paypal_order_id) return reply(200, { paypal_order_id: o.paypal_order_id })

    const order = await createOrder({ orderId: o.order_id, code: o.code, name: o.name, amount: o.amount, requestId: o.request_id })
    if (!isPayPalId(order.id)) throw new Error('PayPal không trả mã lệnh')
    // Ghi xong mới đưa mã lệnh ra trình duyệt, nên không có lệnh nào được trả tiền mà trang không biết
    const saved = await createPublicClient().rpc('paypal_record', { p_key: paypalDbKey(), p_order_id: o.order_id, p_paypal_order_id: order.id, p_amount: o.amount, p_raw_payload: order })
    if (saved.error) throw new Error(`paypal_record: ${saved.error.message}`)
    console.info(`paypal: tạo lệnh ${order.id} cho đơn ${o.code}, $${o.amount}`)
    return reply(201, { paypal_order_id: order.id })
  } catch (e) {
    console.error('paypal create-order', e)
    return reply(502, { error: 'Chưa kết nối được với PayPal. Bạn chưa bị trừ tiền, hãy thử lại' })
  }
}
