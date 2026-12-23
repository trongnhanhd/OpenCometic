/**
 * Những trang chỉ thành viên đã đăng nhập mới xem được: trang tạo công thức, các trang con của công thức
 * (làm từng bước, phiếu pha chế…) và mọi trang mua nguyên liệu (bộ kit, giỏ đi chợ, mua chung, nơi mua).
 * Trang chính của công thức mở cho khách và máy tìm kiếm, nhưng chỉ là bản xem trước: không có tỷ lệ và cách làm.
 */
const GATED = [
  /^\/recipes\/new(\/|$)/,
  /^\/recipes\/[^/]+\/.+/,
  /^\/kits(\/|$)/,
  /^\/shopping(\/|$)/,
  /^\/group-buys(\/|$)/,
  /^\/suppliers(\/|$)/,
]

// Ảnh xem trước khi chia sẻ link (Facebook, Zalo…) vẫn phải lấy được khi chưa đăng nhập.
const ALWAYS_OPEN = /\/opengraph-image(-\w+)?$/

export function requiresLogin(pathname: string): boolean {
  if (ALWAYS_OPEN.test(pathname)) return false
  return GATED.some((re) => re.test(pathname))
}

export function gateMessage(next: string | undefined): string | null {
  if (!next) return null
  const path = next.split(/[?#]/)[0]
  if (!requiresLogin(path)) return null
  return /^\/(en\/)?recipes\//.test(path) && !/\/mua(\/|$)/.test(path)
    ? 'Đăng nhập để xem chi tiết công thức. Chỉ mất vài giây, không cần mật khẩu.'
    : 'Đăng nhập để mua nguyên liệu và bộ kit.'
}
