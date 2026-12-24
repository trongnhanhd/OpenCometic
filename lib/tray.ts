/**
 * Khay công thức trên trang nguyên liệu: người dùng nhặt nguyên liệu từ thư viện, khay dựng một bản nháp
 * tỷ lệ khởi điểm rồi mở trong Phòng pha chế (/lab?f=…).
 *
 * Khay nằm trong URL (?tray=niacinamide,glycerin) nên không cần đăng nhập và chia sẻ được; components/ingredients/Tray giữ phần đang mở trên trình duyệt.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-tray.mts).
 */

export const TRAY_MAX = 20
const SHORT = /^[a-z0-9_]{1,100}$/

export type TrayIngredient = {
  id: string
  name_vi: string
  functions: string[]
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
}

export type TrayRow = { id: string; pct: number }
export type TrayNote = { level: 'warn' | 'info'; text: string }
export type TrayDraft = { rows: TrayRow[]; water: number; anhydrous: boolean; notes: TrayNote[] }

/** "niacinamide,glycerin" → ["ing_niacinamide", "ing_glycerin"], bỏ trùng, tối đa TRAY_MAX. */
export function parseTray(s: string | string[] | undefined | null): string[] {
  const raw = Array.isArray(s) ? s.join(',') : s ?? ''
  const out: string[] = []
  for (const part of raw.split(',')) {
    const short = part.trim().replace(/^ing_/, '')
    if (!SHORT.test(short)) continue
    const id = `ing_${short}`
    if (!out.includes(id)) out.push(id)
    if (out.length >= TRAY_MAX) break
  }
  return out
}

export const trayString = (ids: string[]) => ids.map((id) => id.replace(/^ing_/, '')).join(',')

/** Thêm nếu chưa có, bỏ nếu đã có. Khay đầy thì không thêm. */
export function toggleTray(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id)
  return ids.length >= TRAY_MAX ? ids : [...ids, id]
}

/** Liều mặc định khi nguyên liệu chưa có khoảng liều thường dùng, theo chức năng đầu tiên khớp. */
const FALLBACK: [string, number][] = [
  ['preservative', 1],
  ['ph_adjuster', 0.1],
  ['fragrance', 0.3],
  ['colorant', 0.1],
  ['antioxidant', 0.5],
  ['preservative_booster', 0.5],
  ['active', 2],
  ['exfoliant', 2],
  ['botanical_extract', 2],
  ['thickener', 0.5],
  ['emulsifier', 4],
  ['co_emulsifier', 2],
  ['humectant', 3],
  ['surfactant', 10],
  ['conditioning', 2],
  ['wax', 5],
  ['butter', 5],
  ['emollient', 5],
]

const round = (n: number) => Math.round(n * 100) / 100

/** Khoảng liều rộng hơn mức này (dầu nền, bơ, gel nha đam 1–100 %) thì không lấy điểm giữa. */
const WIDE = 20
const WIDE_START = 10

/**
 * Liều khởi điểm của một nguyên liệu: giữa khoảng thường dùng, nếu không có thì theo chức năng.
 * Khoảng quá rộng thì bắt đầu ở 10 % (hoặc liều tối thiểu nếu cao hơn), vì điểm giữa của 1–100 % không có nghĩa.
 */
export function startPct(i: TrayIngredient): number {
  const lo = i.typical_use_min != null ? Number(i.typical_use_min) : null
  const hi = i.typical_use_max != null ? Number(i.typical_use_max) : null
  if (lo != null && hi != null) return hi - lo > WIDE ? round(Math.min((lo + hi) / 2, Math.max(lo, WIDE_START))) : round((lo + hi) / 2)
  if (hi != null) return round(hi / 2)
  if (lo != null) return round(lo)
  for (const [fn, pct] of FALLBACK) if (i.functions.includes(fn)) return pct
  return 1
}

const has = (items: TrayIngredient[], fn: string) => items.some((i) => i.functions.includes(fn))

/**
 * Bản nháp tỷ lệ từ khay.
 *  - Có nguyên liệu pha nước hoặc pha nguội → thêm nước cất cho đủ 100 %.
 *  - Toàn pha dầu hoặc chất rắn → công thức khan: phóng tỷ lệ cho đủ 100 %, không thêm nước.
 *  - Tổng liều vượt 95 % ở công thức có nước → thu nhỏ đều để còn ít nhất 5 % nước.
 * Kèm lưu ý cấu trúc (thiếu chất bảo quản, thiếu chất nhũ hoá…), không thay cho kiểm tra ở Phòng pha chế.
 */
export function draftFromTray(items: TrayIngredient[]): TrayDraft {
  const list = items.filter((i) => i.id !== 'ing_aqua')
  const notes: TrayNote[] = []
  if (!list.length) return { rows: [], water: 0, anhydrous: false, notes }

  const watery = list.some((i) => i.phase_hint === 'water' || i.phase_hint === 'cool_down' || i.phase_hint == null)
  const oily = list.some((i) => i.phase_hint === 'oil' || i.phase_hint === 'solid')
  const anhydrous = !watery
  let rows = list.map((i) => ({ id: i.id, pct: startPct(i) }))
  const sum = rows.reduce((s, r) => s + r.pct, 0)

  if (anhydrous) {
    rows = rows.map((r) => ({ ...r, pct: round((r.pct / sum) * 100) }))
    const diff = round(100 - rows.reduce((s, r) => s + r.pct, 0))
    if (diff && rows.length) {
      const big = rows.reduce((a, b) => (b.pct > a.pct ? b : a))
      big.pct = round(big.pct + diff)
    }
    notes.push({ level: 'info', text: 'Toàn nguyên liệu pha dầu hoặc chất rắn nên khay dựng công thức khan (không nước), tỷ lệ được phóng cho đủ 100 %.' })
    if (!has(list, 'antioxidant')) notes.push({ level: 'info', text: 'Công thức khan nên có chất chống oxy hoá (ví dụ vitamin E 0,2–0,5 %) để dầu lâu ôi.' })
    return { rows, water: 0, anhydrous, notes }
  }

  if (sum > 95) {
    const k = 95 / sum
    rows = rows.map((r) => ({ ...r, pct: round(r.pct * k) }))
    notes.push({ level: 'warn', text: 'Tổng liều khởi điểm vượt 95 % nên khay thu nhỏ đều mọi nguyên liệu. Xem lại liều từng chất ở Phòng pha chế.' })
  }
  const water = round(100 - rows.reduce((s, r) => s + r.pct, 0))
  if (!has(list, 'preservative')) notes.push({ level: 'warn', text: 'Công thức có nước nhưng chưa có chất bảo quản. Thêm một chất bảo quản phổ rộng trước khi làm.' })
  if (oily && !has(list, 'emulsifier') && !has(list, 'surfactant'))
    notes.push({ level: 'warn', text: 'Có cả pha dầu và pha nước nhưng chưa có chất nhũ hoá, hỗn hợp sẽ tách lớp.' })
  return { rows, water, anhydrous, notes }
}

/** Chuỗi f= cho /lab, cùng định dạng với encodeRows trong lib/lab.ts. */
export function labParam(d: TrayDraft): string {
  const rows = d.water > 0 ? [{ id: 'ing_aqua', pct: d.water }, ...d.rows] : d.rows
  return rows.map((r) => `${r.id.replace(/^ing_/, '')}:${Math.round(r.pct * 1000) / 1000}`).join(',')
}

/** Đọc lại khay đã nhớ trên trình duyệt; dữ liệu hỏng thì coi như khay trống */
export function readTray(json: string | null): TrayIngredient[] {
  try {
    const list = JSON.parse(json ?? '[]') as TrayIngredient[]
    return Array.isArray(list)
      ? list.filter((i) => typeof i?.id === 'string' && /^ing_[a-z0-9_]{1,100}$/.test(i.id) && typeof i.name_vi === 'string' && Array.isArray(i.functions)).slice(0, TRAY_MAX)
      : []
  } catch {
    return []
  }
}
