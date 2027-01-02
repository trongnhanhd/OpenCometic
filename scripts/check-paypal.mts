/** PayPal: nội dung lệnh, xác minh webhook giữ nguyên văn, tìm đúng lệnh và khoản thu, giá USD sau giảm: node scripts/check-paypal.mts */
import assert from 'node:assert/strict'
import { guard } from '../lib/bot-guard.ts'
import { PayPalError, captureOf, capturedIdOf, isDeclined, isPayPalId, orderBody, orderIdOf, paypalReady, refundedOf, verifyBody } from '../lib/paypal.ts'
import { usdPrice } from '../lib/plans.ts'

const body = orderBody({ orderId: 'd1', code: 'OCPRO123456', name: 'Gói 1 tháng', amount: '7.99', requestId: 'r' })
assert.equal(body.intent, 'CAPTURE')
assert.equal(body.application_context.shipping_preference, 'NO_SHIPPING')
assert.deepEqual(body.purchase_units[0].amount, { currency_code: 'USD', value: '7.99' })

// Khoảng trắng và cách viết số phải còn nguyên, nếu không PayPal báo chữ ký sai
const raw = '{"id":"WH-1",  "resource":{"amount":7.990}}'
const signed = new Headers({ 'paypal-auth-algo': 'a', 'paypal-cert-url': 'b', 'paypal-transmission-id': 'c', 'paypal-transmission-sig': 'd"', 'paypal-transmission-time': 'e' })
const sent = verifyBody(raw, signed, 'WH')!
assert.ok(sent.endsWith(`"webhook_event":${raw}}`))
assert.equal(JSON.parse(sent).transmission_sig, 'd"')
signed.delete('paypal-transmission-sig')
assert.equal(verifyBody(raw, signed, 'WH'), null, 'thiếu chữ ký thì không hỏi PayPal')

assert.equal(orderIdOf({ id: 'C', status: 'COMPLETED', supplementary_data: { related_ids: { order_id: 'O1' } } }), 'O1')
assert.equal(orderIdOf({ id: 'C', status: 'COMPLETED', links: [{ rel: 'up', href: 'https://api.paypal.com/v2/checkout/orders/O2' }] }), 'O2')
assert.equal(orderIdOf({ id: 'C', status: 'COMPLETED' }), null)
assert.equal(capturedIdOf({ id: 'R', links: [{ rel: 'self', href: 'https://x/v2/payments/refunds/R' }, { rel: 'up', href: 'https://x/v2/payments/captures/C1' }] }), 'C1')
assert.equal(refundedOf({ id: 'R', amount: { currency_code: 'USD', value: '2.00' }, seller_payable_breakdown: { total_refunded_amount: { currency_code: 'USD', value: '5.00' } } }), '5.00', 'tính tổng đã hoàn, không chỉ lần này')
assert.equal(captureOf({ id: 'O', status: 'COMPLETED', purchase_units: [{ payments: { captures: [{ id: '1', status: 'DECLINED' }, { id: '2', status: 'COMPLETED' }] } }] })?.id, '2')
assert.equal(captureOf({ id: 'O', status: 'APPROVED' }), null)
assert.ok(isDeclined(new PayPalError('thử', 422, { details: [{ issue: 'INSTRUMENT_DECLINED' }] })))
assert.ok(!isDeclined(new PayPalError('thử', 500, null)))
assert.ok(isPayPalId('5O190127TN364715T') && !isPayPalId('../x') && !isPayPalId(5))

assert.equal(usdPrice(19.99, 200000, 150000), 14.99)
assert.equal(usdPrice(7.99, 49000, 49000), 7.99)

assert.equal(paypalReady(), false, 'chưa đặt biến thì không bán')
Object.assign(process.env, { PAYPAL_CLIENT_ID: 'a', PAYPAL_CLIENT_SECRET: 'b', PAYPAL_WEBHOOK_ID: 'c', PAYPAL_API_BASE: 'd' })
assert.equal(paypalReady(), false, 'thiếu PAYPAL_DB_KEY thì chưa bán, vì thu tiền xong không kích hoạt được')
process.env.PAYPAL_DB_KEY = 'e'
assert.equal(paypalReady(), true)
assert.ok(guard('/api/payments/paypal/webhook', 'POST', new Headers()).ok, 'PayPal gọi webhook không bị chặn như máy tự động')
console.log('ok: PayPal tạo lệnh, xác minh webhook, giá USD')
