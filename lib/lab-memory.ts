/** Công thức gần nhất trong phòng pha chế, lưu ngay trên trình duyệt để form đóng góp lấy lại được */
const KEY = 'oc-lab'

export type LabMemory = {
  /** nguyên liệu và tỷ lệ, dạng encodeRows() */
  f: string
  pt: 'leave_on' | 'rinse_off'
  ph: number | null
  category: string
  /** lúc lưu, mili giây */
  at: number
}

export function rememberLab(m: Omit<LabMemory, 'at'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...m, at: Date.now() }))
  } catch { /* chế độ riêng tư hoặc hết chỗ */ }
}

/** Ghi lại nguyên văn (null là xoá) và báo cho các phần khác của cùng trang; sự kiện storage của trình duyệt chỉ báo cho thẻ khác */
export function writeLab(raw: string | null) {
  try {
    if (raw === null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, raw)
  } catch { return }
  window.dispatchEvent(new Event('storage'))
}

/** Chuỗi thô, dùng với useSyncExternalStore nên phải ổn định khi dữ liệu không đổi */
export function rawLab(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function parseLab(raw: string | null): LabMemory | null {
  if (!raw) return null
  try {
    const m = JSON.parse(raw) as LabMemory
    return typeof m.f === 'string' && m.f && typeof m.at === 'number' ? m : null
  } catch {
    return null
  }
}

/** Báo lại khi thẻ khác của trình duyệt lưu bản mới */
export function onLabChange(cb: () => void) {
  window.addEventListener('storage', cb)
  return () => window.removeEventListener('storage', cb)
}
