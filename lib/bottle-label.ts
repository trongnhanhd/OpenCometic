import { CHECK_WEEKS } from './batches'

/** Nhãn dán chai: cỡ nhãn, xếp kín tờ A4 và các mốc ngày. */
export type LabelMake = { id: number; made_on: string; batch_g: number | null; checked_on: string | null }

/** Vùng in của tờ A4 (mm) sau khi trừ lề 12 mm; cao trừ thêm 1 mm để không tràn sang tờ sau. */
export const SHEET = { w: 186, h: 272 } as const

export const SIZES = {
  s: { name: 'Nhỏ (4,6 cm)', cols: 4, pt: 6 },
  m: { name: 'Vừa (6,2 cm)', cols: 3, pt: 6.5 },
  l: { name: 'Lớn (9,3 cm)', cols: 2, pt: 8 },
} as const
export type SizeKey = keyof typeof SIZES

/**
 * Số hàng nhiều nhất trên một tờ và mức phóng chữ lớn nhất vẫn giữ được số hàng đó.
 * height(scale): chiều cao thật của nhãn (mm) khi chữ phóng scale lần.
 */
export function layout(height: (scale: number) => number): { rows: number; scale: number } {
  const need = (scale: number) => height(scale) * 1.01
  const rows = Math.max(1, Math.floor(SHEET.h / Math.max(need(1), 10)))
  let scale = 1
  while (scale < 1.5 && need(scale + 0.02) <= SHEET.h / rows) scale += 0.02
  return { rows, scale: Math.round(scale * 100) / 100 }
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (s: string, days: number) => iso(new Date(Date.parse(`${s}T00:00:00Z`) + days * 86400000))

/** Cộng tháng, giữ ngày; tháng đích ngắn hơn thì lấy ngày cuối tháng. */
export function addMonths(s: string, months: number): string {
  const [y, m, d] = s.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return iso(new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))))
}

/** Mốc theo dõi kế tiếp của mẻ (tuần 1, 4, 12); đã qua hết các mốc thì để trống. */
export function nextCheck(made: string, today: string): string {
  return CHECK_WEEKS.map((w) => addDays(made, w * 7)).find((d) => d >= today) ?? ''
}

export const vnDay = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s.split('-').reverse().join('/') : '')

/** Hôm nay theo giờ Việt Nam. */
export const vnToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
