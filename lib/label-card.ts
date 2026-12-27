import { safetyVerdict } from './label-report.ts'
import type { LabelView } from './label-view'

/** Bản tóm tắt kết quả phân tích: vẽ lên ảnh thẻ và hiện ở trang /kq/mã. Không có bảng thành phần đã dán. */
export type LabelCard = {
  score: number | null
  total: number
  /** số tên nhận ra được */
  known: number
  /** số chất có ít nhất một cảnh báo */
  notable: number
  banned: number
  allergens: number
  skin: Record<string, number>
  /** hoạt chất và nền chính, nhiều nhất sáu chất */
  keys: { id: string; name: string }[]
}

export const cardOf = (v: LabelView): LabelCard => ({
  score: v.report.safety.score,
  total: v.rows.length,
  known: v.rows.filter((r) => r.source !== 'unknown').length,
  notable: v.rows.filter((r) => r.flags.length > 0).length,
  banned: v.report.flags.filter((f) => f.kind === 'banned').length,
  allergens: new Set(v.report.flags.filter((f) => f.kind === 'allergen' || f.kind === 'scent' || f.kind === 'group').flatMap((f) => f.names)).size,
  skin: Object.fromEntries(v.report.skin.map((x) => [x.skin_type, Math.round(x.score)])),
  keys: v.keyIds.slice(0, 6).map((id) => ({ id, name: v.nameById[id] })),
})
export const cardVerdict = (c: Pick<LabelCard, 'score' | 'banned'>) => safetyVerdict(c.score, c.banned > 0)

/** Mã trong địa chỉ của bản tóm tắt */
export const SHARE_CODE = /^[a-z0-9]{10}$/
export const sharePath = (code: string) => `/kq/${code}`

/** Câu báo trước trên hộp đăng nhập: đã đọc được gì từ nhãn vừa dán */
export type LabelPeekData = Pick<LabelCard, 'total' | 'known' | 'notable'>
export function peekLine(p: LabelPeekData): string {
  if (!p.known) return 'Chưa nhận ra tên thành phần nào. Kiểm tra lại xem đã dán đúng phần Ingredients trên nhãn chưa.'
  const seen = p.known === p.total ? `Đã nhận ra cả ${p.total} thành phần` : `Đã nhận ra ${p.known} trên ${p.total} thành phần`
  return p.notable ? `${seen}, ${p.notable} chất đáng chú ý.` : `${seen}, chưa thấy chất nào phải chú ý.`
}
