/**
 * Bảng việc của một công thức, đọc được trong một cái nhìn: đang làm bước nào, làm tiếp việc gì, còn những việc nào chưa làm.
 * Ghép tiến độ của công thức (lib/journey.ts) với đường đi của lần làm việc này (lib/trip.ts). Hàm thuần; kiểm thử ở scripts/check-board.mts.
 */
import { EDITOR_STOPS, stopIndex, STOPS, type Journey, type Task } from './journey.ts'
import { seenKey, type Trip } from './trip.ts'

/** now: đang làm (hồng đậm); done: xong (xanh lá); todo: còn thiếu việc bắt buộc (cam); off: chưa làm (xám) */
export type Tone = 'now' | 'done' | 'todo' | 'off'
export type Row = {
  tone: Tone
  text: string
  /** việc làm tiếp nằm ở bước này */
  next: boolean
  /** đã mở trong lần làm việc này; bước xong từ trước mà chưa mở lại thì vẽ nhạt hơn */
  seen: boolean
  tasks: Task[]
}
export type Board = {
  /** bước đang làm, hoặc bước vừa dừng khi mở trang ngoài luồng; -1: chưa làm bước nào */
  at: number
  /** đang đứng ngay ở trang của bước đó */
  here: boolean
  next: Task | null
  rows: Row[]
  /** số bước đã xong */
  done: number
  /** số việc bắt buộc chưa làm, không tính việc làm tiếp */
  left: number
  /** số việc tuỳ chọn */
  extra: number
}

export const sameTask = (a: Task, b: Task | null) => !!b && a.stop === b.stop && a.text === b.text

/** here: bước của trang đang mở, -1 khi trang không thuộc luồng. onIt: trang đang mở chính là nơi làm việc tiếp theo, nên chỉ sang việc sau nó. */
export function board(j: Journey, trip: Trip | null, here: number, onIt = false): Board {
  const at = here >= 0 ? here : trip ? trip.at : j.idle || j.rest || j.closed ? -1 : stopIndex(j.task.stop)
  const over = !!j.closed || !!j.finished
  const seen = STOPS.map((_, i) => i === at || !!trip?.seen.includes(seenKey(i)))
  const last = seen.lastIndexOf(true)
  // Làm theo công thức của người khác: năm bước đầu là phần để đọc, mở ra xem là xong
  const read = (i: number) => j.mode === 'follow' && i < EDITOR_STOPS
  const rows = j.stops.map((s, i): Row => {
    const done = read(i) ? (seen[i] && i !== at) || (!!s.auto && i < last) : s.done
    const guide = s.guide ?? { stop: s.key, text: STOPS[i].hint, why: '' }
    const tasks = over || (done && !s.tasks?.length) ? [] : read(i) ? [guide] : s.tasks ?? [guide]
    return { tone: done ? 'done' : 'off', text: '', next: false, seen: seen[i] || (!!s.auto && i < last), tasks }
  })
  const hard = (t: Task) => !t.soft

  // Việc làm tiếp: đang đọc công thức thì sang phần kế, còn lại theo bản đồ; đang ở đúng chỗ làm việc đó thì sang việc sau nó
  let next: Task | null = j.task
  const from = Math.max(at, onIt ? stopIndex(j.task.stop) : -1)
  const after = () => rows.flatMap((r, i) => (i > from ? r.tasks : [])).find(hard) ?? rows.flatMap((r, i) => (i < at ? r.tasks : [])).find(hard) ?? null
  if (over || j.idle) next = j.task
  else if (onIt || (j.mode === 'follow' && !j.stops[stopIndex('make')].done && at < stopIndex('make'))) next = after()

  const nextAt = next && !over ? stopIndex(next.stop) : -1
  const all = rows.flatMap((r) => r.tasks)
  // Việc gộp ("Sửa 2 lỗi") tính là cả nhóm việc của bước đó; lời mời sang bước sau thì chưa làm việc nào của bước ấy
  const listed = all.some((t) => sameTask(t, next))
  const covered = (t: Task) => (listed ? sameTask(t, next) : t.stop === next?.stop && next.act?.do !== 'step')
  const left = all.filter((t) => hard(t) && !covered(t)).length

  rows.forEach((r, i) => {
    const s = j.stops[i]
    // Việc còn phải đợi bước khác thì chưa có nút, không tính là đang thiếu
    const n = r.tasks.filter((t) => hard(t) && t.cta).length
    r.next = i === nextAt && i !== at
    if (i === at) { r.tone = 'now'; r.text = here < 0 ? 'Đang dừng ở đây' : read(i) ? 'Đang xem' : 'Đang làm'; return }
    if (r.tone === 'done') { r.text = r.next ? 'Làm tiếp' : read(i) ? 'Đã xem' : 'Xong'; return }
    if (over) { r.text = 'Đã bỏ qua'; return }
    if (s.wait) { r.text = s.wait; return }
    // Tạo mới thì bước chưa mở không tính là thiếu; công thức đã lưu mà có lỗi thì báo thiếu dù chưa mở lại
    if (n && (r.seen || (j.mode === 'saved' && s.left > 0))) { r.tone = 'todo'; r.text = r.next ? 'Làm tiếp' : `Còn ${n} việc`; return }
    r.text = r.next ? 'Làm tiếp' : r.tasks.length && !r.tasks.some(hard) ? 'Tuỳ chọn' : read(i) ? 'Chưa xem' : 'Chưa làm'
  })
  return { at, here: here >= 0, next, rows, done: rows.filter((r, i) => (i === at && !read(i) ? j.stops[i].done : r.tone === 'done')).length, left, extra: all.filter((t) => t.soft && !sameTask(t, next)).length }
}
