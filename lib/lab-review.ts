/**
 * Đánh giá lại công thức sau khi máy sửa: so bảng trước khi sửa với bảng đang có trên trang, chạy lại đủ các phép kiểm của Phòng pha chế.
 * Con số lấy từ phép kiểm của trang chứ không lấy từ dự tính của máy sửa, nên cũng là lần kiểm tra thứ hai cho cách sửa ấy.
 * Hàm thuần; kiểm thử: scripts/check-lab-review.mts
 */
import type { Warning } from './lab'
import type { EmulsionCheck, TechAlert } from './lab-tech'

/** Kết quả mọi phép kiểm ở một thời điểm */
export type Checkup = { total: number; ph: number | null; score: number | null; warnings: Warning[]; tech: TechAlert[]; emulsion: EmulsionCheck | null; water: boolean }
export type ReviewRow = { label: string; from: string; to: string; tone: 'good' | 'bad' | null }
export type Issue = { key: string; title: string }
export type Review = {
  rows: ReviewRow[]
  cleared: Issue[]
  /** Lỗi còn lại ở mục Cảnh báo và gợi ý, ở tab Kỹ thuật & Bảo quản, và lỗi mới có sau khi sửa */
  left: Issue[]
  tech: Issue[]
  fresh: Issue[]
  /** Gợi ý và lời dặn khi pha: không bắt buộc sửa */
  hints: number
}

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const vn = (x: number) => number.format(x)
const isError = (w: Warning) => !w.advice && w.severity !== 'info'
const issues = (c: Checkup) => ({
  own: c.warnings.filter(isError).map((w): Issue => ({ key: w.key, title: w.title })),
  tech: [...new Map(c.tech.map((a) => [a.key, { key: a.key, title: a.text }])).values()],
})
/** Hai mục cùng báo một lỗi thì chỉ kể một lần, theo lời của mục Cảnh báo và gợi ý */
const TWIN: Record<string, RegExp> = { 'kt:preservative': /^(bao-quan|me:weak)/, 'kt:weak': /^me:weak/ }
const once = (tech: Issue[], own: Issue[]) => tech.filter((x) => !TWIN[x.key] || !own.some((y) => TWIN[x.key].test(y.key)))
const KEEP = /^kt:(preservative|weak|dau:)/
/** 0 đạt, 1 nên sửa, 2 cần sửa */
const grade = (list: TechAlert[]) => (list.some((a) => a.level === 'serious') ? 2 : list.length ? 1 : 0)
const GRADE = ['Đạt', 'Nên sửa', 'Cần sửa']

export function reviewFix(before: Checkup, after: Checkup): Review {
  const a = issues(before), b = issues(after)
  const old = new Set([...a.own, ...a.tech].map((x) => x.key)), now = new Set([...b.own, ...b.tech].map((x) => x.key))
  const rows: ReviewRow[] = []
  const row = (label: string, from: string, to: string, gain: number) => rows.push({ label, from, to, tone: gain > 0 ? 'good' : gain < 0 ? 'bad' : null })
  // Bớt mà chưa hết thì chưa đánh dấu đạt
  row('Lỗi cần sửa', vn(a.own.length), vn(b.own.length), b.own.length && b.own.length <= a.own.length ? 0 : a.own.length - b.own.length)
  const status = (label: string, pick: (x: TechAlert) => boolean, on: (c: Checkup) => boolean) => {
    if (!on(before) && !on(after)) return
    const g = [before, after].map((c) => (on(c) ? grade(c.tech.filter(pick)) : 0))
    row(label, GRADE[g[0]], GRADE[g[1]], g[0] - g[1])
  }
  status('Bảo quản', (x) => KEEP.test(x.key), (c) => c.water)
  status('Nhũ hoá', (x) => !KEEP.test(x.key), (c) => !!c.emulsion || c.tech.some((x) => !KEEP.test(x.key)))
  if (before.score != null && after.score != null) row('Điểm hợp da', vn(before.score), vn(after.score), after.score - before.score)
  if (before.ph !== after.ph) row('pH', before.ph == null ? 'chưa có' : vn(before.ph), after.ph == null ? 'chưa có' : vn(after.ph), 0)
  const off = (c: Checkup) => Math.abs(c.total - 100)
  if (Math.abs(before.total - after.total) >= 0.01) row('Tổng', `${vn(before.total)}%`, `${vn(after.total)}%`, off(before) - off(after))
  const gone = a.own.filter((x) => !now.has(x.key)), left = b.own.filter((x) => old.has(x.key)), born = b.own.filter((x) => !old.has(x.key))
  return {
    rows,
    cleared: [...gone, ...once(a.tech.filter((x) => !now.has(x.key)), gone)],
    left,
    tech: once(b.tech.filter((x) => old.has(x.key)), left),
    fresh: [...born, ...once(b.tech.filter((x) => !old.has(x.key)), born)],
    hints: after.warnings.filter((w) => !isError(w)).length,
  }
}
