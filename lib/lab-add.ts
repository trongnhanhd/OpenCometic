/** Thêm hoặc bỏ một nguyên liệu trong bảng pha chế đang nhớ trên trình duyệt (lib/lab-memory), bù trừ vào nước cất. */
import type { LabMemory } from './lab-memory'

type Draft = Omit<LabMemory, 'at'>
type Row = { id: string; pct: number }
const WATER = 'aqua'
const MAX_ROWS = 60
const round = (n: number) => Math.round(n * 1000) / 1000
const short = (id: string) => id.replace(/^ing_/, '')

export const labRows = (f: string): Row[] =>
  f.split(',').flatMap((x) => {
    const [id, pct] = x.split(':')
    return id && Number.isFinite(Number(pct)) ? [{ id, pct: Number(pct) }] : []
  })
const join = (rows: Row[]) => rows.map((r) => `${r.id}:${round(r.pct)}`).join(',')

export const inLab = (m: Draft | null, id: string) => !!m && labRows(m.f).some((r) => r.id === short(id))

/** Bảng đang trống thì bắt đầu với nước cất cho đủ 100%. Bảng không có nước thì chỉ thêm dòng, Phòng pha chế sẽ báo tổng tỷ lệ. */
export function addToLab(m: Draft | null, id: string, pct: number): Draft {
  const rows = m ? labRows(m.f) : []
  if (!rows.length) return { pt: 'leave_on', ph: null, category: 'face_care', f: join([...(pct < 100 ? [{ id: WATER, pct: 100 - pct }] : []), { id: short(id), pct }]) }
  if (rows.some((r) => r.id === short(id)) || rows.length >= MAX_ROWS) return m!
  return { ...m!, f: join([...rows.map((r) => (r.id === WATER ? { ...r, pct: Math.max(0, r.pct - pct) } : r)), { id: short(id), pct }]) }
}

/** Bỏ một nguyên liệu và trả tỷ lệ của nó về nước; null khi chỉ còn nước */
export function removeFromLab(m: Draft, id: string): Draft | null {
  const rows = labRows(m.f)
  const gone = rows.find((r) => r.id === short(id))
  if (!gone) return m
  const rest = rows.filter((r) => r !== gone).map((r) => (r.id === WATER ? { ...r, pct: Math.min(100, r.pct + gone.pct) } : r))
  return rest.some((r) => r.id !== WATER) ? { ...m, f: join(rest) } : null
}

export function labHref(m: Draft, profileId?: string): string {
  const q = new URLSearchParams({ f: m.f, pt: m.pt })
  if (m.ph != null) q.set('ph', String(m.ph))
  if (m.category !== 'face_care') q.set('cat', m.category)
  if (profileId) q.set('hs', profileId)
  return `/lab?${q}`
}
