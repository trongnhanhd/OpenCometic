import { AFFILIATE_COOKIE, VISITOR_COOKIE } from './affiliate.ts'

/**
 * Những trang chỉ thành viên đã đăng nhập mới xem được: trang tạo công thức, các trang con của công thức
 * (làm từng bước, phiếu pha chế…) và mọi trang mua nguyên liệu (bộ kit, giỏ đi chợ, mua chung, nơi mua).
 * Trang chính của công thức mở cho khách và máy tìm kiếm: công thức mở đọc được trọn vẹn, công thức Pro chỉ có phần giới thiệu.
 * Phòng pha chế và mẫu công thức cũng mở; chỉ phiếu pha chế và trang đặt làm cần tài khoản. Nút cần tài khoản trên các trang mở dùng LoginLink để đăng nhập tại chỗ.
 */
const GATED = [
  /^\/recipes\/new(\/|$)/,
  /^\/recipes\/[^/]+\/.+/,
  /^\/lab\/(phieu|dat-lam)(\/|$)/,
  /^\/mau-cong-thuc\/[^/]+\/dat-lam(\/|$)/,
  /^\/kits(\/|$)/,
  /^\/shopping(\/|$)/,
  /^\/group-buys(\/|$)/,
  /^\/suppliers(\/|$)/,
]

// Ảnh xem trước khi chia sẻ link (Facebook, Zalo…) vẫn phải lấy được khi chưa đăng nhập.
const ALWAYS_OPEN = /\/opengraph-image(-\w+)?$/

/**
 * Khách tới từ liên kết tiếp thị (cookie tl_<cửa hàng>) hoặc trang @ten của người bán (cookie kit_<người bán>) xem được trang một bộ kit và các bộ kit của cửa hàng đó.
 * Đặt mua vẫn cần đăng nhập. `search` là phần tham số của địa chỉ, `cookies` là tên các cookie của khách.
 */
function openedByLink(pathname: string, search: string, cookies: string[]): boolean {
  if (/^\/kits\/\d+$/.test(pathname)) return cookies.some((c) => c.startsWith(AFFILIATE_COOKIE) || c.startsWith(VISITOR_COOKIE))
  const shop = pathname === '/kits' ? new URLSearchParams(search).get('ch') : null
  return !!shop && (cookies.includes(AFFILIATE_COOKIE + shop) || cookies.includes(VISITOR_COOKIE + shop))
}

export function requiresLogin(pathname: string, search = '', cookies: string[] = []): boolean {
  if (ALWAYS_OPEN.test(pathname) || openedByLink(pathname, search, cookies)) return false
  return GATED.some((re) => re.test(pathname))
}

export function gateMessage(next: string | undefined): string | null {
  if (!next) return null
  const path = next.split(/[?#]/)[0]
  if (!requiresLogin(path)) return null
  if (/^\/recipes\/new(\/|$)/.test(path)) return 'Đăng nhập để tạo và lưu công thức. Chỉ mất vài giây, không cần mật khẩu.'
  if (/\/dat-lam(\/|$)/.test(path)) return 'Đăng nhập để đặt làm sản phẩm.'
  return /^\/(recipes|lab)\//.test(path) && !/\/(mua|bo-kit)(\/|$)/.test(path)
    ? 'Đăng nhập để dùng tính năng này. Chỉ mất vài giây, không cần mật khẩu.'
    : 'Đăng nhập để mua nguyên liệu và bộ kit.'
}
