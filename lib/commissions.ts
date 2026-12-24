/** Mốc của khoản "báo đã chuyển", giống 20270112000000_commission_auto_confirm.sql */
export const AUTO_CONFIRM_DAYS = 14
export const REPORT_DAYS = 30

const DAY = 86_400_000
type Paid = { status: string; paid_at: string | null; denied_at: string | null }

/** Khoản đã được tính là nhận tiền chưa: người tiếp thị xác nhận, hoặc quá 14 ngày mà chưa từng báo thiếu */
export const commissionReceived = (c: Paid, now = Date.now()) =>
  c.status === 'confirmed' || (c.status === 'paid' && !c.denied_at && !!c.paid_at && new Date(c.paid_at).getTime() + AUTO_CONFIRM_DAYS * DAY <= now)

export const autoConfirmAt = (paidAt: string) => new Date(new Date(paidAt).getTime() + AUTO_CONFIRM_DAYS * DAY).toISOString()
export const reportUntil = (paidAt: string) => new Date(new Date(paidAt).getTime() + (AUTO_CONFIRM_DAYS + REPORT_DAYS) * DAY).toISOString()

export type Payment = { owner_id: string; paid_at: string; amount_vnd: number; note: string | null; denied: boolean; received: boolean }

/** Gom các khoản thành từng lần chuyển mà người tiếp thị còn trả lời được, lần mới trước */
export function openPayments(rows: (Paid & { owner_id: string | null; amount_vnd: number; note: string | null })[], now = Date.now()): Payment[] {
  const byKey = new Map<string, Payment>()
  for (const c of rows) {
    if (c.status !== 'paid' || !c.owner_id || !c.paid_at) continue
    if (!c.denied_at && new Date(reportUntil(c.paid_at)).getTime() <= now) continue
    const key = `${c.owner_id} ${c.paid_at}`
    const p = byKey.get(key)
    if (p) p.amount_vnd += c.amount_vnd
    else byKey.set(key, { owner_id: c.owner_id, paid_at: c.paid_at, amount_vnd: c.amount_vnd, note: c.note, denied: !!c.denied_at, received: commissionReceived(c, now) })
  }
  return [...byKey.values()].sort((a, b) => b.paid_at.localeCompare(a.paid_at))
}
