/**
 * Chỉnh tỷ lệ ngay trên trang tối ưu: mỗi nguyên liệu có nút − và +, số mới nằm trong địa chỉ trang
 * nên cả đánh giá, biểu đồ và gợi ý cải tiến đều tính lại theo, và chia sẻ đường dẫn thì người khác
 * thấy đúng phương án đó. Công thức gốc trong cơ sở dữ liệu không đổi.
 *
 * Dạng tham số: `e=niacinamide:4,tocopherol:0.3` (bỏ tiền tố `ing_`, giống tham số f của phòng pha chế).
 */
import type { OptItem } from './optimize'

export type Edits = Map<string, number>

const round2 = (x: number) => Math.round(x * 100) / 100
const clampPct = (x: number) => Math.max(0, Math.min(100, round2(x)))

/** Bước nhảy theo độ lớn hiện tại: chất dùng ít thì chỉnh tinh, chất nền thì chỉnh thô */
export function stepOf(pct: number): number {
  if (pct < 1) return 0.1
  if (pct < 5) return 0.25
  if (pct < 20) return 0.5
  return 1
}

/** Giá trị sau khi bấm − hoặc +: bám theo lưới bước nhảy, không xuống dưới 0 hay vượt 100 */
export function nextPct(pct: number, dir: -1 | 1): number {
  const step = stepOf(dir < 0 ? Math.max(0, pct - 1e-9) : pct)
  const grid = Math.round((pct / step) * 1e6) / 1e6
  const n = dir > 0 ? Math.floor(grid + 1e-6) + 1 : Math.ceil(grid - 1e-6) - 1
  return clampPct(n * step)
}

/** Đọc các chỉnh sửa từ địa chỉ trang; bỏ qua phần sai định dạng */
export function parseEdits(s: string | undefined, known?: (id: string) => boolean): Edits {
  const out: Edits = new Map()
  for (const part of (s ?? '').split(',')) {
    const [rawId, rawPct] = part.split(':')
    if (!rawId || rawPct == null) continue
    const id = rawId.startsWith('ing_') ? rawId : `ing_${rawId}`
    const pct = Number(rawPct)
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) continue
    if (known && !known(id)) continue
    out.set(id, round2(pct))
  }
  return out
}

/** Ghi lại thành tham số `e`; rỗng thì trả chuỗi rỗng để không để lại tham số thừa trên địa chỉ */
export const encodeEdits = (e: Edits): string =>
  [...e.entries()].map(([id, pct]) => `${id.replace(/^ing_/, '')}:${round2(pct)}`).join(',')

/** Đặt một tỷ lệ mới, bỏ khỏi danh sách chỉnh sửa nếu đúng bằng tỷ lệ gốc */
export function withEdit(e: Edits, id: string, pct: number, original: number): Edits {
  const out = new Map(e)
  if (Math.abs(pct - original) < 1e-9) out.delete(id)
  else out.set(id, clampPct(pct))
  return out
}

/**
 * Áp các chỉnh sửa lên bảng thành phần. Phần chênh lệch bù vào nước (vừa đủ) nếu công thức có nước,
 * đúng cách phần gợi ý cải tiến đang làm, để tổng vẫn quanh 100%.
 */
export function applyEdits(items: OptItem[], e: Edits): OptItem[] {
  if (e.size === 0) return items
  const out = items.map((i) => ({ ...i }))
  let delta = 0
  for (const it of out) {
    const pct = e.get(it.id)
    if (pct == null) continue
    delta += pct - it.pct
    it.pct = clampPct(pct)
  }
  const aqua = out.find((i) => i.id === 'ing_aqua')
  if (aqua && delta !== 0) aqua.pct = clampPct(Math.max(0, aqua.pct - delta))
  return out
}
