/**
 * Đường dẫn nội bộ an toàn để chuyển hướng sau khi đăng nhập.
 * Chặn mọi đường dẫn có thể đưa người dùng sang trang khác: `//evil`, `/\evil`, `https://evil`…
 * (trình duyệt và `new URL()` coi `\` như `/`, nên `/\evil.com` thành `//evil.com`).
 */
export function safeNextPath(next: string | null | undefined, origin: string): string {
  if (!next || !next.startsWith('/') || next.includes('\\')) return '/'
  try {
    const url = new URL(next, origin)
    if (url.origin !== origin) return '/'
    return url.pathname + url.search + url.hash
  } catch {
    return '/'
  }
}
