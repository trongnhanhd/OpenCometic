/**
 * Các sự kiện hành vi mà trang đếm, dùng chung cho phần ghi trên trình duyệt (components/UxRecorder.tsx), nơi nhận (app/api/ux)
 * và trang quản trị (lib/ux-insight.ts). Chỉ có số đếm theo trang: không mã người dùng, không mã phiên, không chữ người dùng gõ.
 * Bảng lưu: supabase/migrations/20270215000000_ux_counts.sql. Kiểm thử: node scripts/check-ux.mts
 */

/** Mỗi sự kiện đếm nhiều nhất một lần cho một lượt xem trang, trừ dwell (cộng dồn số giây) */
export const METRICS = {
  view: 'lượt xem trang',
  enter: 'lượt ghé bắt đầu ở trang này; chi tiết: tới từ đâu',
  stay: 'lượt ghé bắt đầu ở trang này và có mở thêm trang thứ hai',
  next: 'từ trang này sang trang khác; chi tiết: trang kế tiếp',
  back: 'mở trang này rồi quay lại trang trước trong vòng 10 giây; chi tiết: trang trước',
  time: 'đã xem ít nhất chừng này giây',
  scroll: 'đã cuộn tới ít nhất chừng này phần trăm trang',
  sec: 'đã nhìn thấy mục này',
  dwell: 'số giây dừng ở mục này',
  tap: 'có bấm nút này',
  dead: 'bấm vào mà không có gì xảy ra',
  rage: 'bấm dồn từ ba lần vào một chỗ mà không thấy gì đổi',
  slow: 'bấm liên kết, hơn một giây sau trang mới đổi',
  off: 'bấm vào nút đang khoá',
  form: 'bắt đầu điền biểu mẫu',
  sent: 'đã bấm gửi biểu mẫu',
  quit: 'bỏ dở biểu mẫu; chi tiết: biểu mẫu và ô dừng lại',
  invalid: 'bị báo ô điền sai hoặc thiếu; chi tiết: tên ô',
  err: 'gặp dòng báo lỗi',
  empty: 'gặp kết quả trống',
  zoom: 'phải phóng to màn hình điện thoại mới đọc được',
  trouble: 'lượt ghé gặp trở ngại lần đầu ở trang này',
  wall: 'gặp yêu cầu đăng nhập',
  pro: 'mở hộp nâng cấp gói; chi tiết: từ tính năng nào',
  goal: 'tới một bước của việc chính; chi tiết: việc và số bước',
  lcp: 'trang hiện ra nhanh hay chậm',
  inp: 'trang phản ứng nhanh hay chậm khi bấm',
} as const
export type Metric = keyof typeof METRICS
export type Device = 'm' | 'd'
/** trang, sự kiện, chi tiết, số lần */
export type UxItem = { p: string; m: Metric; d: string; n: number }

export const TIME_MARKS = [5, 15, 30, 60, 180, 600]
export const SCROLL_MARKS = [25, 50, 75, 95]
/** Bấm bao lâu mà không có gì đổi thì coi là không phản hồi */
export const DEAD_MS = 1000
/** Liên kết sang trang khác được chờ lâu hơn trước khi coi là hỏng */
export const SLOW_MS = 5000
export const RAGE = { clicks: 3, gapMs: 1000, px: 30 }
export const QUICK_BACK_S = 10
/** Không bấm, gõ hay cuộn lâu hơn chừng này thì thôi tính giờ xem */
export const IDLE_MS = 30_000
export const VISIT_MS = 30 * 60_000

/** Trang có phần thay đổi trong địa chỉ. Tên công thức, tên người, mã đơn được thay bằng :ma nên không bao giờ rời trình duyệt. */
export const DYNAMIC = [
  '/blog/:ma', '/collections/:ma', '/community/:ma', '/community/:ma/edit', '/cua-toi/don-hang/:ma', '/en/recipes/:ma', '/exclusive/:ma',
  '/giai-ma-nhan/inci/:ma', '/group-buys/:ma', '/ingredients/:ma', '/kits/:ma', '/kits/:ma/mua', '/mau-cong-thuc/:ma', '/mau-cong-thuc/:ma/dat-lam',
  '/my/batches/:ma', '/my/pif/:ma', '/my/pif/:ma/print', '/recipes/:ma', '/recipes/:ma/bo-kit', '/recipes/:ma/compare', '/recipes/:ma/dat-lam',
  '/recipes/:ma/edit', '/recipes/:ma/history', '/recipes/:ma/hoan-thanh', '/recipes/:ma/label', '/recipes/:ma/legal', '/recipes/:ma/make',
  '/recipes/:ma/mua', '/recipes/:ma/optimize', '/recipes/:ma/print', '/s/:ma', '/sharing/:ma', '/sharing/wanted/:ma', '/suppliers/:ma',
  '/suppliers/:ma/quan-ly', '/u/:ma',
]
/** Trang cố định nằm cùng chỗ với phần thay đổi */
const FIXED = new Set(['/community/new', '/cua-toi/don-hang/phieu', '/ingredients/compare', '/ingredients/propose', '/kits/new', '/recipes/dong-gop', '/recipes/new', '/sharing/wanted', '/suppliers/lien-ket'])
const TEMPLATES = DYNAMIC.map((t) => ({ t, re: new RegExp(`^${t.replaceAll(':ma', '[^/]+')}$`) }))
export const NOT_FOUND = '/404'

/** Địa chỉ đang mở thành tên trang để đếm */
export function pagePattern(path: string): string {
  let p = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  p = p.replace(/^\/(@|%40)/i, '/s/')
  if (FIXED.has(p)) return p
  const hit = TEMPLATES.find((x) => x.re.test(p))
  if (hit) return hit.t
  return /^\/[a-z0-9/_-]{0,80}$/.test(p) ? p : NOT_FOUND
}

/** Khu có thông tin riêng của người dùng hoặc của người khác: tên mục có thể là tên người nên không ghi */
export const isPrivate = (page: string) => /^\/(my|cua-toi|u|s|notifications|exclusive|community|collections|feed|kits|sharing|group-buys|dat-lam-chung|suppliers|login|huy-thu)(\/|$)/.test(page) || /\/(dat-lam|edit|mua|bo-kit)$/.test(page)
export const tracked = (path: string) => !/^\/(admin|auth|api)(\/|$)/.test(path)

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
/** Bỏ mọi thứ có thể là dữ liệu của người dùng trong một dòng chữ của giao diện: phần trong ngoặc kép, email, số, liên kết */
export const scrub = (s: string, max = 60) =>
  squash(squash(s).replace(/“[^”]*”|"[^"]*"|‘[^’]*’|«[^»]*»/g, '“…”').replace(/\S+@\S+/g, '…').replace(/https?:\/\/\S+/g, '…').replace(/\d+([.,]\d+)*/g, '#')).slice(0, max).trim()
/** Phần chữ cố định của nút, nhãn: giữ tối đa tám chữ đầu và dừng ngay trước chữ viết hoa kế tiếp, vì giao diện viết thường còn tên riêng viết hoa */
export function plainWords(s: string): string {
  const words = scrub(s, 200).replace(/^[^\p{L}“#]+/u, '').split(' ')
  const out: string[] = []
  for (const [i, w] of words.entries()) {
    if (i > 0 && (w.toLowerCase() !== w || w.includes('…'))) break
    if (out.push(w) === 8) break
  }
  return out.join(' ').replace(/[:,.–-]+$/, '')
}
/** Tên mục trên trang. Khu riêng không lấy, bài blog mỗi bài một kiểu nên gộp lại không có nghĩa */
export const headingName = (s: string, page: string) => (isPrivate(page) || page === '/blog/:ma' ? '' : page.includes(':ma') ? plainWords(s) : scrub(s, 50))

/** Ghép và kiểm những gì trình duyệt gửi lên; phần sai định dạng bị bỏ */
export function cleanUx(raw: unknown): { device: Device; items: UxItem[] } | null {
  const b = raw as { v?: unknown; i?: unknown }
  if (!b || (b.v !== 'm' && b.v !== 'd') || !Array.isArray(b.i)) return null
  const items: UxItem[] = []
  for (const x of b.i.slice(0, 100)) {
    if (!Array.isArray(x)) continue
    const [p, m, d, n] = x as unknown[]
    if (typeof p !== 'string' || typeof m !== 'string' || !Object.hasOwn(METRICS, m) || pagePattern(p) !== p || !tracked(p)) continue
    const times = typeof n === 'number' && Number.isInteger(n) && n > 0 ? Math.min(n, 1800) : 0
    if (times) items.push({ p, m: m as Metric, d: typeof d === 'string' ? squash(d).slice(0, 120) : '', n: times })
  }
  return items.length ? { device: b.v, items } : null
}

// Trợ lý AI đứng trước vì gemini.google.com cũng khớp nhóm Google
const SOURCES: [RegExp, string][] = [
  [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com)$/, 'Trợ lý AI'], [/(^|\.)google\./, 'Google'],
  [/(^|\.)(facebook\.com|fb\.com|messenger\.com)$/, 'Facebook'], [/(^|\.)(zalo\.me|zaloapp\.com|zadn\.vn)$/, 'Zalo'], [/(^|\.)tiktok\.com$/, 'TikTok'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(coccoc\.com|bing\.com|duckduckgo\.com|yahoo\.com)$/, 'Máy tìm kiếm khác'],
  [/(^|\.)github\.com$/, 'GitHub'],
]
/** Người dùng tới từ đâu, chỉ xếp vào vài nhóm */
export function sourceOf(referrer: string, host: string): string {
  if (!referrer) return 'Vào thẳng'
  let h = ''
  try { h = new URL(referrer).hostname.replace(/^www\./, '') } catch { return 'Vào thẳng' }
  if (h === host.replace(/^www\./, '')) return 'Vào thẳng'
  return SOURCES.find(([re]) => re.test(h))?.[1] ?? 'Trang khác'
}
