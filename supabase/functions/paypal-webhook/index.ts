// Trạm chuyển tiếp webhook PayPal. PayPal không gọi thẳng vào máy chủ Nhân Hòa được (không yêu cầu nào tới nơi, 02/01/2027),
// nên PayPal gọi vào đây rồi hàm này gửi nguyên văn sang trang. Không giữ khoá nào và không tự xử lý gì:
// trang vẫn xác minh chữ ký với PayPal (app/api/payments/paypal/webhook/route.ts). Triển khai với verify_jwt = false.
const TARGET = 'https://opencometic.com/api/payments/paypal/webhook'
const PASS = ['content-type', 'paypal-auth-algo', 'paypal-cert-url', 'paypal-transmission-id', 'paypal-transmission-sig', 'paypal-transmission-time']

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })
  // Thiếu chữ ký thì chắc chắn không phải PayPal: khỏi làm phiền máy chủ
  if (!req.headers.get('paypal-transmission-sig')) return new Response('Unauthorized', { status: 401 })
  const body = await req.arrayBuffer()
  if (body.byteLength > 200_000) return new Response('Payload Too Large', { status: 413 })
  const headers = new Headers()
  for (const h of PASS) {
    const v = req.headers.get(h)
    if (v) headers.set(h, v)
  }
  try {
    const r = await fetch(TARGET, { method: 'POST', headers, body, redirect: 'manual', signal: AbortSignal.timeout(25_000) })
    console.log(`paypal ${req.headers.get('paypal-transmission-id')}: ${r.status}`)
    // Trả lại đúng mã của trang: khác 2xx thì PayPal tự gửi lại sau
    return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json' } })
  } catch (e) {
    console.error('paypal chuyển tiếp lỗi', e)
    return new Response('Bad Gateway', { status: 502 })
  }
})
