// Chặn bot cào dữ liệu và giới hạn tần suất truy cập theo IP, chạy trong proxy.ts trước mọi trang.
// Dữ liệu mở (CC BY-SA) vẫn tải được qua /api/export, /api/recipes/... và /schema/..., chỉ bị giới hạn tần suất.

/** Công cụ cào/tải tự động và bot thu thập dữ liệu huấn luyện AI: không được mở trang HTML */
const BLOCKED_UA = new RegExp(
  [
    // Thư viện và công cụ dòng lệnh
    'python-requests', 'python-urllib', 'aiohttp', 'httpx', 'scrapy', 'curl/', 'wget', 'go-http-client', 'java/', 'okhttp',
    'libwww-perl', 'node-fetch', 'axios/', 'undici', 'got \\(', 'php/', 'guzzlehttp', 'httrack', 'webcopier', 'webzip',
    'teleport', 'offline explorer', 'sitesucker', 'colly', 'mechanize', 'phantomjs', 'headlesschrome', 'puppeteer', 'playwright', 'selenium',
    // Bot thu thập dữ liệu huấn luyện AI và bot SEO cào toàn trang
    'gptbot', 'chatgpt-user', 'oai-searchbot', 'ccbot', 'claudebot', 'claude-web', 'anthropic-ai', 'bytespider', 'perplexitybot',
    'google-extended', 'applebot-extended', 'meta-externalagent', 'facebookbot', 'diffbot', 'omgili', 'img2dataset', 'cohere-ai',
    'ai2bot', 'youbot', 'timpibot', 'imagesiftbot', 'amazonbot', 'petalbot', 'ahrefsbot', 'semrushbot', 'mj12bot', 'dotbot', 'dataforseobot',
  ].join('|'),
  'i',
)

/** Đường dẫn dữ liệu mở: công cụ dòng lệnh được dùng, theo trang /developers */
const OPEN_DATA = /^\/(api\/export|api\/recipes\/|schema\/)/

/** Bot nào cũng phải đọc được robots.txt để biết mình bị cấm */
const ALWAYS = /^\/(robots\.txt|manifest\.webmanifest)$/

/** Webhook của cổng thanh toán: máy chủ SePay gọi bằng thư viện HTTP, có khoá API riêng */
const WEBHOOKS = /^\/api\/sepay\/webhook$/

/** Số yêu cầu tối đa mỗi phút cho một IP */
// Trang để rộng vì nhiều người có thể dùng chung một IP (mạng di động, văn phòng)
const LIMITS = { page: 240, data: 20 } as const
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

export function clientIp(headers: Headers) {
  return headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}

export type GuardResult = { ok: true } | { ok: false; status: 403 | 429; message: string; retryAfter?: number }

/**
 * Kiểm tra một yêu cầu. Bộ đếm nằm trong bộ nhớ của từng máy chủ nên chỉ là lớp chặn thô;
 * nên bật thêm luật giới hạn tần suất của tường lửa Vercel cho chắc.
 */
export function guard(pathname: string, method: string, headers: Headers, now = Date.now()): GuardResult {
  if (ALWAYS.test(pathname) || WEBHOOKS.test(pathname)) return { ok: true }
  const ua = headers.get('user-agent') ?? ''
  const isData = OPEN_DATA.test(pathname)
  if (!isData && (!ua.trim() || BLOCKED_UA.test(ua))) {
    return { ok: false, status: 403, message: 'Truy cập tự động bị chặn. Dữ liệu mở có tại /developers.' }
  }
  // Chỉ đếm yêu cầu đọc; gửi form (POST) đã có giới hạn riêng ở từng thao tác
  if (method !== 'GET' && method !== 'HEAD') return { ok: true }
  // Next.js tự tải trước các liên kết đang hiện trên màn hình: không tính vào giới hạn
  if (headers.get('next-router-prefetch')) return { ok: true }
  const kind = isData ? 'data' : 'page'
  const r = hit(`${kind}:${clientIp(headers)}`, LIMITS[kind], now)
  if (!r.ok) return { ok: false, status: 429, message: 'Bạn truy cập quá nhanh. Hãy thử lại sau ít phút.', retryAfter: r.retry }
  return { ok: true }
}
