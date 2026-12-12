/** Gửi lỗi phía trình duyệt về /api/errors (không chặn giao diện, bỏ qua mọi lỗi khi gửi). */
let sent = 0

export function reportClientError(message: string, digest?: string) {
  if (typeof window === 'undefined' || sent >= 5) return
  sent++
  try {
    void fetch('/api/errors', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ message: message.slice(0, 500), digest: digest?.slice(0, 100), path: window.location.pathname }),
    }).catch(() => {})
  } catch {
    // bỏ qua
  }
}

export function errorText(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}`
  return typeof e === 'string' ? e : 'Lỗi không xác định'
}
