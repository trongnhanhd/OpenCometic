/** Bài đang làm thực hành: nhớ trong thẻ đang mở, để trang thực hành dẫn người học quay lại đúng bài */
export type LessonNow = { no: number; slug: string; title: string }
const KEY = 'oc-bai-dang-lam'
const EVENT = 'oc-bai-dang-lam'

export const readNow = () => { try { return sessionStorage.getItem(KEY) ?? '' } catch { return '' } }
export const listenNow = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb) }
export function writeNow(l: LessonNow | null) {
  try {
    if (l) sessionStorage.setItem(KEY, JSON.stringify(l))
    else sessionStorage.removeItem(KEY)
  } catch { return /* trình duyệt không cho lưu: chỉ mất thanh quay lại */ }
  window.dispatchEvent(new Event(EVENT))
}
export function parseNow(raw: string): LessonNow | null {
  try {
    const x = JSON.parse(raw || 'null') as Partial<LessonNow> | null
    return x && typeof x.no === 'number' && typeof x.slug === 'string' && typeof x.title === 'string' ? (x as LessonNow) : null
  } catch { return null }
}
