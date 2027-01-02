import { createPublicClient } from './supabase/server'
import { captureOf, captureOrder, isDeclined, paypalDbKey, type CaptureState, type PayPalCapture } from './paypal'

type Db = ReturnType<typeof createPublicClient>
type Ready = 'ready' | 'paid' | 'closed' | 'missing'
type Completed = 'applied' | 'duplicate' | 'review' | 'unknown'

/** Ghi khoản đã thu và kích hoạt gói (fn_complete_paypal_payment). Gọi lại cùng khoản thu không cộng hạn lần hai, nên lỗi mạng thì thử lại được. */
export async function complete(db: Db, orderId: string, captureId: string, payload: unknown): Promise<Completed> {
  const args = { p_key: paypalDbKey(), p_paypal_order_id: orderId, p_paypal_capture_id: captureId, p_raw_payload: payload }
  let r = await db.rpc('paypal_complete', args)
  if (r.error) r = await db.rpc('paypal_complete', args)
  if (r.error) throw new Error(`paypal_complete ${orderId} ${captureId}: ${r.error.message}`)
  console.info(`paypal: lệnh ${orderId}, khoản thu ${captureId}: ${r.data}`)
  return r.data as Completed
}

/** Lệnh hỏng, lần bấm sau tạo lệnh mới. Không ghi được thì chỉ báo vào nhật ký, vì chưa có tiền nào bị thu. */
export async function fail(db: Db, orderId: string, payload: unknown) {
  const { error } = await db.rpc('paypal_failed', { p_key: paypalDbKey(), p_paypal_order_id: orderId, p_raw_payload: payload })
  if (error) console.error(`paypal_failed ${orderId}: ${error.message}`)
}

/**
 * Thu tiền một lệnh khách đã duyệt rồi kích hoạt gói. Dùng chung cho nút ở trình duyệt và webhook.
 * userId: người đang bấm, phải là chủ đơn. Webhook thì để trống.
 */
export async function settle(db: Db, orderId: string, userId?: string): Promise<CaptureState | 'missing'> {
  const { data, error } = await db.rpc('paypal_ready', { p_key: paypalDbKey(), p_paypal_order_id: orderId, p_user: userId ?? null })
  if (error) throw new Error(`paypal_ready ${orderId}: ${error.message}`)
  const ready = data as Ready
  if (ready !== 'ready') return ready

  let order
  try {
    order = await captureOrder(orderId)
  } catch (e) {
    if (!isDeclined(e)) throw e
    console.warn(e.message)
    return 'declined'
  }
  const capture: PayPalCapture | null = captureOf(order)
  if (capture?.status === 'COMPLETED') {
    try {
      return (await complete(db, orderId, capture.id, order)) === 'review' ? 'review' : 'paid'
    } catch (e) {
      // Tiền đã thu: không báo lỗi để khách khỏi trả lần nữa. Webhook PAYMENT.CAPTURE.COMPLETED sẽ kích hoạt tiếp
      console.error('paypal: đã thu tiền nhưng chưa ghi được', e)
      return 'pending'
    }
  }
  if (capture?.status === 'DECLINED' || capture?.status === 'FAILED') {
    await fail(db, orderId, order)
    return 'declined'
  }
  // PayPal giữ khoản tiền để xét duyệt: webhook báo khi xong
  if (capture) {
    const { error: e } = await db.rpc('paypal_pending', { p_key: paypalDbKey(), p_paypal_order_id: orderId, p_paypal_capture_id: capture.id, p_raw_payload: order })
    if (e) console.error(`paypal_pending ${orderId}: ${e.message}`)
  }
  console.warn(`paypal: lệnh ${orderId} đang chờ, khoản thu ${capture?.id ?? 'chưa có'} ${capture?.status_details?.reason ?? ''}`)
  return 'pending'
}
