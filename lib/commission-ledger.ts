import type { CsvRow } from './csv.ts'

/** Kỳ của sổ: một tháng (2026-12), cả năm (2026), hoặc các khoản chưa trả (chua-tra) */
export type Period = { key: string; label: string; from: string | null; to: string | null }

const pad = (n: number) => String(n).padStart(2, '0')
const at = (year: number, month: number) => new Date(`${month > 12 ? year + 1 : year}-${pad(month > 12 ? 1 : month)}-01T00:00:00+07:00`).toISOString()

/** Đọc kỳ từ địa chỉ; sai định dạng thì null. Mốc đầu, cuối tính theo giờ Việt Nam. */
export function readPeriod(raw: string | null): Period | null {
  if (raw === 'chua-tra') return { key: raw, label: 'Các khoản chưa trả', from: null, to: null }
  const m = /^(20\d{2})(?:-(0[1-9]|1[0-2]))?$/.exec(raw ?? '')
  if (!m) return null
  const year = Number(m[1])
  if (!m[2]) return { key: m[1], label: `Cả năm ${year}`, from: at(year, 1), to: at(year, 13) }
  const month = Number(m[2])
  return { key: m[0], label: `Tháng ${month}/${year}`, from: at(year, month), to: at(year, month + 1) }
}

/** Các kỳ cho ô chọn: 12 tháng gần nhất, năm nay, năm trước, khoản chưa trả */
export function periodOptions(now: Date): Period[] {
  const vn = new Date(now.getTime() + 7 * 3600e3)
  const y = vn.getUTCFullYear()
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(y, vn.getUTCMonth() - i, 1)).toISOString().slice(0, 7))
  return [...months, String(y), String(y - 1), 'chua-tra'].map((k) => readPeriod(k)!)
}

export type LedgerRow = {
  order_id: number | null; base_vnd: number; pct: number; amount_vnd: number; created_at: string; paid_at: string | null; available_at: string
  who_id: string | null; who: string; payout: string | null; state: string; note: string | null
}

const day = (ts: string | null) => (ts ? new Date(ts).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }) : '')

/** Mã giao dịch toàn số thì thêm chữ phía trước, để bảng tính không làm tròn hay bỏ số 0 đầu */
const noteText = (note: string | null) => (note && /^\d+$/.test(note) ? `GD ${note}` : note)

/** Bảng của sổ. Cửa hàng thấy thêm nơi nhận tiền của từng người. */
export function ledgerTable(rows: LedgerRow[], role: 'cua-hang' | 'tiep-thi', period: Period): CsvRow[] {
  const shop = role === 'cua-hang'
  const unpaid = period.key === 'chua-tra'
  const head = [unpaid ? 'Hạn trả' : 'Ngày chuyển', shop ? 'Người nhận' : 'Cửa hàng', ...(shop ? ['Nhận tiền qua'] : []), 'Đơn', 'Ngày ghi sổ', 'Tiền hàng (đ)', 'Hoa hồng (%)', 'Hoa hồng (đ)', 'Trạng thái', 'Mã giao dịch, ghi chú']
  // Gom theo tài khoản, vì hai người có thể trùng tên
  const totals = new Map<string | null, { who: string; payout: string | null; sum: number }>()
  for (const r of rows) {
    const t = totals.get(r.who_id)
    if (t) t.sum += r.amount_vnd
    else totals.set(r.who_id, { who: r.who, payout: r.payout, sum: r.amount_vnd })
  }
  return [
    ['Sổ hoa hồng tiếp thị', period.label],
    [],
    head,
    ...rows.map((r) => [day(unpaid ? r.available_at : r.paid_at), r.who, ...(shop ? [r.payout] : []), r.order_id && `#${r.order_id}`, day(r.created_at), r.base_vnd, r.pct, r.amount_vnd, r.state, noteText(r.note)]),
    [],
    [shop ? 'Tổng theo người nhận' : 'Tổng theo cửa hàng', 'Hoa hồng (đ)', ...(shop ? ['Nhận tiền qua'] : [])],
    ...[...totals.values()].sort((a, b) => b.sum - a.sum).map((t) => [t.who, t.sum, ...(shop ? [t.payout] : [])]),
    ['Tổng cộng', rows.reduce((n, r) => n + r.amount_vnd, 0)],
    [],
    ['Sổ ghi theo thông báo của hai bên trên OpenCosmetic, không phải hoá đơn hay chứng từ ngân hàng.'],
  ]
}
