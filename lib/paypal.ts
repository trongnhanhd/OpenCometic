// PayPal REST API v2, chỉ chạy ở máy chủ. Cài đặt và cách thử trên Sandbox: docs/PAYPAL.md
//   PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET  ứng dụng ở developer.paypal.com. Client ID được gửi ra trình duyệt để tải nút, Secret thì không
//   PAYPAL_WEBHOOK_ID                       mã webhook, dùng để xác minh chữ ký
//   PAYPAL_API_BASE                         https://api-m.sandbox.paypal.com khi thử, https://api-m.paypal.com khi chạy thật
//   PAYPAL_DB_KEY                           khoá gọi các hàm paypal_* trong cơ sở dữ liệu, đặt bằng set_paypal_db_key()

const env = (name: string) => process.env[name]?.trim() ?? ''
const config = () => ({
  clientId: env('PAYPAL_CLIENT_ID'),
  secret: env('PAYPAL_CLIENT_SECRET'),
  webhookId: env('PAYPAL_WEBHOOK_ID'),
  base: env('PAYPAL_API_BASE').replace(/\/$/, ''),
  dbKey: env('PAYPAL_DB_KEY'),
})
/** Đủ năm biến mới mở bán, để không thu tiền khi chưa kích hoạt được gói */
export const paypalReady = () => Object.values(config()).every(Boolean)
export const paypalClientId = () => config().clientId
export const paypalDbKey = () => config().dbKey

export type PayPalMoney = { currency_code: string; value: string }
export type PayPalLink = { href: string; rel: string; method?: string }
export type PayPalCapture = {
  id: string
  status: 'COMPLETED' | 'PENDING' | 'DECLINED' | 'FAILED' | 'PARTIALLY_REFUNDED' | 'REFUNDED'
  amount?: PayPalMoney
  status_details?: { reason?: string }
  supplementary_data?: { related_ids?: { order_id?: string } }
  links?: PayPalLink[]
}
export type PayPalOrder = {
  id: string
  status: 'CREATED' | 'SAVED' | 'APPROVED' | 'VOIDED' | 'COMPLETED' | 'PAYER_ACTION_REQUIRED'
  purchase_units?: { payments?: { captures?: PayPalCapture[] } }[]
}
type PayPalErrorBody = { name?: string; message?: string; debug_id?: string; details?: { issue?: string; description?: string }[] }

/** Lỗi PayPal trả về. `issue` là mã lỗi chi tiết, ví dụ INSTRUMENT_DECLINED */
export class PayPalError extends Error {
  readonly status: number
  readonly issue: string
  constructor(what: string, status: number, body: PayPalErrorBody | null) {
    const issue = body?.details?.[0]?.issue ?? body?.name ?? ''
    super(`${what}: HTTP ${status} ${issue} ${body?.details?.[0]?.description ?? body?.message ?? ''} debug_id=${body?.debug_id ?? 'không có'}`)
    this.name = 'PayPalError'
    this.status = status
    this.issue = issue
  }
}

/** Mã lệnh và mã khoản thu của PayPal: kiểm trước khi ghép vào địa chỉ gọi đi */
export const isPayPalId = (v: unknown): v is string => typeof v === 'string' && /^[A-Z0-9-]{5,64}$/i.test(v)

async function send<T>(what: string, path: string, init: RequestInit): Promise<T> {
  const r = await fetch(config().base + path, { ...init, cache: 'no-store', signal: AbortSignal.timeout(20_000) })
  const body: unknown = await r.json().catch(() => null)
  if (!r.ok) throw new PayPalError(what, r.status, body as PayPalErrorBody | null)
  return body as T
}

let token: { value: string; until: number; of: string } | null = null
async function accessToken(): Promise<string> {
  const { clientId, secret } = config()
  if (token && token.of === clientId && Date.now() < token.until) return token.value
  const t = await send<{ access_token: string; expires_in: number }>('PayPal lấy token', '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  // Bỏ sớm một phút để token không hết hạn giữa chừng
  token = { value: t.access_token, until: Date.now() + (t.expires_in - 60) * 1000, of: clientId }
  return token.value
}

async function api<T>(what: string, method: 'GET' | 'POST', path: string, body?: string, headers: Record<string, string> = {}): Promise<T> {
  const call = async () => send<T>(what, path, { method, body, headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json', ...headers } })
  try {
    return await call()
  } catch (e) {
    // Token bị thu hồi trước hạn: lấy token mới rồi gọi lại một lần
    if (!(e instanceof PayPalError) || e.status !== 401) throw e
    token = null
    return call()
  }
}

export type NewOrder = { orderId: string; code: string; name: string; amount: string; requestId: string }
export const orderBody = (o: NewOrder) => ({
  intent: 'CAPTURE',
  purchase_units: [{ reference_id: o.orderId, custom_id: o.orderId, description: `OpenCosmetic ${o.name} (${o.code})`.slice(0, 127), amount: { currency_code: 'USD', value: o.amount } }],
  // application_context áp dụng cho cả nút PayPal lẫn nút thẻ. payment_source.paypal.experience_context chỉ áp dụng khi trả bằng ví PayPal
  application_context: { brand_name: 'OpenCosmetic', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
})

/** Tạo lệnh. Cùng requestId thì PayPal trả lại đúng lệnh đã tạo, nên bấm nhiều lần không sinh nhiều lệnh. */
export const createOrder = (o: NewOrder) => api<PayPalOrder>('PayPal tạo lệnh', 'POST', '/v2/checkout/orders', JSON.stringify(orderBody(o)), { 'PayPal-Request-Id': o.requestId })

/** Khoản thu đã xong, nếu chưa có thì khoản mới nhất */
export const captureOf = (o: PayPalOrder): PayPalCapture | null => {
  const all = (o.purchase_units ?? []).flatMap((u) => u.payments?.captures ?? [])
  return all.find((c) => c.status === 'COMPLETED') ?? all.at(-1) ?? null
}

/** Ngân hàng từ chối thẻ hoặc nguồn tiền: khách chọn nguồn khác trên cùng lệnh được */
export const isDeclined = (e: unknown): e is PayPalError => e instanceof PayPalError && ['INSTRUMENT_DECLINED', 'PAYER_CANNOT_PAY', 'PAYER_ACTION_REQUIRED', 'CARD_EXPIRED', 'TRANSACTION_REFUSED'].includes(e.issue)

/**
 * Thu tiền của lệnh khách đã duyệt. Trình duyệt và webhook có thể cùng gọi, hoặc câu trả lời bị mất giữa đường:
 * gặp lỗi thì đọc lại lệnh, nếu PayPal đã thu rồi thì dùng luôn khoản đó. PayPal không bao giờ thu một lệnh hai lần.
 */
export async function captureOrder(id: string): Promise<PayPalOrder> {
  const path = `/v2/checkout/orders/${encodeURIComponent(id)}`
  try {
    return await api<PayPalOrder>('PayPal thu tiền', 'POST', `${path}/capture`, '{}', { Prefer: 'return=representation' })
  } catch (e) {
    if (isDeclined(e)) throw e
    const order = await api<PayPalOrder>('PayPal đọc lệnh', 'GET', path).catch(() => null)
    if (order && captureOf(order)) return order
    throw e
  }
}

const SIGNED = { auth_algo: 'paypal-auth-algo', cert_url: 'paypal-cert-url', transmission_id: 'paypal-transmission-id', transmission_sig: 'paypal-transmission-sig', transmission_time: 'paypal-transmission-time' } as const

/** Nội dung gửi đi xác minh. Ghép nguyên văn sự kiện vào, vì đọc JSON rồi ghi lại có thể đổi cách viết số và làm chữ ký sai. Thiếu đầu mục thì trả null. */
export function verifyBody(raw: string, headers: Headers, webhookId: string): string | null {
  const fields: Record<string, string> = { webhook_id: webhookId }
  for (const [field, header] of Object.entries(SIGNED)) {
    const v = headers.get(header)
    if (!v) return null
    fields[field] = v
  }
  return `${JSON.stringify(fields).slice(0, -1)},"webhook_event":${raw}}`
}

/** Hỏi PayPal xem sự kiện có đúng do PayPal gửi không. Không hỏi được thì báo lỗi, để PayPal gửi lại sau. */
export async function verifyWebhook(raw: string, headers: Headers): Promise<boolean> {
  const body = verifyBody(raw, headers, config().webhookId)
  if (!body) return false
  const r = await api<{ verification_status: 'SUCCESS' | 'FAILURE' }>('PayPal xác minh webhook', 'POST', '/v1/notifications/verify-webhook-signature', body)
  return r.verification_status === 'SUCCESS'
}

export type PayPalRefund = { id: string; amount?: PayPalMoney; seller_payable_breakdown?: { total_refunded_amount?: PayPalMoney }; links?: PayPalLink[] }
export type PayPalEvent =
  | { id: string; event_type: 'CHECKOUT.ORDER.APPROVED'; resource: PayPalOrder }
  | { id: string; event_type: 'PAYMENT.CAPTURE.COMPLETED' | 'PAYMENT.CAPTURE.DENIED' | 'PAYMENT.CAPTURE.DECLINED'; resource: PayPalCapture }
  | { id: string; event_type: 'PAYMENT.CAPTURE.REFUNDED' | 'PAYMENT.CAPTURE.REVERSED'; resource: PayPalRefund }

const upTo = (links: PayPalLink[] | undefined, kind: 'orders' | 'captures') => links?.map((l) => new RegExp(`/${kind}/([A-Z0-9-]+)$`, 'i').exec(l.href)?.[1]).find(Boolean)
/** Lệnh PayPal mà khoản thu thuộc về */
export const orderIdOf = (c: PayPalCapture) => c.supplementary_data?.related_ids?.order_id ?? upTo(c.links, 'orders') ?? null
/** Khoản thu bị hoàn. Khi khách khiếu nại (REVERSED), resource có khi chính là khoản thu */
export const capturedIdOf = (r: PayPalRefund) => upTo(r.links?.filter((l) => l.rel === 'up'), 'captures') ?? r.id
/** Tổng đã hoàn tới lúc này; null nghĩa là hoàn hết */
export const refundedOf = (r: PayPalRefund) => r.seller_payable_breakdown?.total_refunded_amount?.value ?? r.amount?.value?.replace(/^-/, '') ?? null

/** Kết quả trả về trình duyệt sau khi thu tiền */
export type CaptureState = 'paid' | 'pending' | 'review' | 'declined' | 'closed'
export type CaptureReply = { state: CaptureState; message: string }
export type CreateReply = { paypal_order_id: string } | { error: string }
