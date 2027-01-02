// Chặn bot cào dữ liệu và giới hạn tần suất truy cập theo IP, chạy trong proxy.ts trước mọi trang.
// Nút tải từng công thức (/api/recipes/...) dành cho người dùng trình duyệt và có giới hạn riêng, chặt hơn trang thường.

/** Công cụ cào/tải tự động và bot thu thập dữ liệu huấn luyện AI: không được mở trang HTML khi khoá máy tự động đang đóng (lib/bot-lock.ts) */
const BLOCKED_UA = new RegExp(
  [
    // Thư viện và công cụ dòng lệnh
    'python-requests', 'python-urllib', 'aiohttp', 'httpx', 'scrapy', 'curl/', 'wget', 'go-http-client', 'java/', 'okhttp',
    'libwww-perl', 'node-fetch', 'axios/', 'undici', 'got \\(', 'php/', 'guzzlehttp', 'httrack', 'webcopier', 'webzip',
    'teleport', 'offline explorer', 'sitesucker', 'colly', 'mechanize', 'phantomjs', 'headlesschrome', 'puppeteer', 'playwright', 'selenium',
    // Bot thu thập dữ liệu huấn luyện AI và bot SEO cào toàn trang. Bot tìm kiếm của ChatGPT (OAI-SearchBot) và lượt mở trang theo lời hỏi
    // của người dùng (ChatGPT-User) được vào, để câu trả lời dẫn về trang này; GPTBot lấy dữ liệu huấn luyện thì vẫn chặn. Khớp với app/robots.ts
    'gptbot', 'ccbot', 'claudebot', 'claude-web', 'anthropic-ai', 'bytespider', 'perplexitybot',
    'google-extended', 'applebot-extended', 'meta-externalagent', 'facebookbot', 'diffbot', 'omgili', 'img2dataset', 'cohere-ai',
    'ai2bot', 'youbot', 'timpibot', 'imagesiftbot', 'amazonbot', 'petalbot', 'ahrefsbot', 'semrushbot', 'mj12bot', 'dotbot', 'dataforseobot',
  ].join('|'),
  'i',
)

/** Tải từng công thức dạng CSV */
const DOWNLOADS = /^\/api\/recipes\//

/** Bot nào cũng phải đọc được robots.txt để biết mình bị cấm */
const ALWAYS = /^\/(robots\.txt|manifest\.webmanifest)$/

/** Webhook của cổng thanh toán: máy chủ SePay, PayPal gọi bằng thư viện HTTP, mỗi bên có chữ ký riêng */
const WEBHOOKS = /^\/api\/(sepay|payments\/paypal)\/webhook$/

/** Số yêu cầu tối đa mỗi phút cho một IP */
// Trang để rộng vì nhiều người có thể dùng chung một IP (mạng di động, văn phòng)
// soft: phần trang do chính trình duyệt đang mở trang gọi nền (tải trước liên kết, chuyển trang), một lần bấm có thể sinh hơn chục yêu cầu
const LIMITS = { page: 240, soft: 1800, data: 20 } as const
const WINDOW_MS = 60_000

type Bucket = { start: number; count: number }
const buckets = new Map<string, Bucket>()

function hit(key: string, limit: number, now: number) {
  const b = buckets.get(key)
  if (!b || now - b.start >= WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 })
    // Dọn bộ đếm cũ để bộ nhớ không phình ra
    if (buckets.size > 20_000) for (const [k, v] of buckets) if (now - v.start >= WINDOW_MS) buckets.delete(k)
    return { ok: true, retry: 0 }
  }
  b.count++
  return { ok: b.count <= limit, retry: Math.ceil((b.start + WINDOW_MS - now) / 1000) }
}

/** Giới hạn riêng cho một nơi nhận dữ liệu: còn trong mức cho phép mỗi phút thì trả về true */
export const within = (key: string, limit: number, now = Date.now()) => hit(key, limit, now).ok

export function clientIp(headers: Headers) {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

export type GuardResult = { ok: true } | { ok: false; status: 403 | 429; message: string; retryAfter?: number; /** bị chặn vì là máy tự động */ bot?: true }

/**
 * Kiểm tra một yêu cầu. Bộ đếm nằm trong bộ nhớ của từng máy chủ nên chỉ là lớp chặn thô.
 * unlocked: khoá máy tự động đang mở, máy tự động được vào nhưng vẫn chịu giới hạn tần suất và các lớp chặn còn lại.
 */
export function guard(pathname: string, method: string, headers: Headers, now = Date.now(), unlocked = false): GuardResult {
  if (ALWAYS.test(pathname) || WEBHOOKS.test(pathname)) return { ok: true }
  const ua = headers.get('user-agent') ?? ''
  if (!unlocked && (!ua.trim() || BLOCKED_UA.test(ua))) {
    return { ok: false, status: 403, message: 'Truy cập tự động bị chặn.', bot: true }
  }
  // Trình duyệt luôn kèm Origin khi gửi biểu mẫu hay gọi server action. Máy quét lỗ hổng thường không kèm: chặn ở đây để khỏi tốn công dựng trang.
  // /api có cách kiểm tra riêng ở từng nơi nhận
  if (method === 'POST' && !headers.has('origin') && !pathname.startsWith('/api/')) {
    return { ok: false, status: 403, message: 'Yêu cầu không gửi từ trang này.' }
  }
  // Chỉ đếm yêu cầu đọc; gửi form (POST) đã có giới hạn riêng ở từng thao tác
  if (method !== 'GET' && method !== 'HEAD') return { ok: true }
  // Next.js tự tải trước các liên kết đang hiện trên màn hình. Trong proxy, Next đã gỡ các header rsc và next-router-prefetch
  // nên phải nhận ra bằng header của trình duyệt: gọi nền cùng trang thì đếm riêng với mức rộng hơn.
  const background = headers.get('sec-fetch-dest') === 'empty' && headers.get('sec-fetch-site') === 'same-origin'
  const kind = DOWNLOADS.test(pathname) ? 'data' : background ? 'soft' : 'page'
  const r = hit(`${kind}:${clientIp(headers)}`, LIMITS[kind], now)
  if (!r.ok) return { ok: false, status: 429, message: 'Bạn truy cập quá nhanh. Hãy thử lại sau ít phút.', retryAfter: r.retry }
  return { ok: true }
}
