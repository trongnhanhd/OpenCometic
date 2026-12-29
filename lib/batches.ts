export type MakeCheck = {
  id: number
  make_id: number
  week: number
  separated: boolean
  smell_changed: boolean
  color_changed: boolean
  mold: boolean
  ph: number | null
  note: string | null
  checked_on: string
}

export type Stability = {
  recipe_id: string
  tracked_makes: number
  tracked_4w: number
  max_week: number
  separated: number
  smell_changed: number
  color_changed: number
  mold: number
}

/** Các mốc theo dõi gợi ý: 1, 4, 12 tuần sau khi làm. */
export const CHECK_WEEKS = [1, 4, 12] as const

export const CHECK_SELECT = 'id, make_id, week, separated, smell_changed, color_changed, mold, ph, note, checked_on'

/** Tóm tắt một lần kiểm tra. */
export function checkSummary(c: Pick<MakeCheck, 'separated' | 'smell_changed' | 'color_changed' | 'mold' | 'ph'>): string {
  const issues = [c.mold && 'có mốc', c.separated && 'tách lớp', c.smell_changed && 'đổi mùi', c.color_changed && 'đổi màu'].filter(Boolean)
  const ph = c.ph != null ? `pH ${String(c.ph).replace('.', ',')}` : ''
  return [issues.length ? issues.join(', ') : 'ổn định', ph].filter(Boolean).join(' · ')
}

/** Các mốc đã tới hạn nhưng chưa ghi, tính từ ngày làm. */
export function dueWeeks(madeOn: string, done: number[], today = new Date()): number[] {
  const days = Math.floor((today.getTime() - new Date(`${madeOn}T00:00:00Z`).getTime()) / 86400000)
  return CHECK_WEEKS.filter((w) => days >= w * 7 && !done.includes(w))
}

/** Ngày hẹn kiểm tra tuần w, viết gọn ngày/tháng: "5/1" */
export function weekDate(madeOn: string, w: number): string {
  const d = new Date(`${madeOn}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + w * 7)
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`
}

/** Nhãn chọn công thức khi thêm mẻ: tên công thức, thêm đường dẫn nếu trùng tên. */
export function recipeChoices(rows: { id: string; slug: string; title_vi: string }[]) {
  const count = new Map<string, number>()
  for (const r of rows) count.set(r.title_vi.toLowerCase(), (count.get(r.title_vi.toLowerCase()) ?? 0) + 1)
  return rows.map((r) => ({ id: r.id, label: (count.get(r.title_vi.toLowerCase()) ?? 0) > 1 ? `${r.title_vi} (${r.slug})` : r.title_vi }))
}
