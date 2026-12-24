import { CHANNELS, type Channel } from './member-page.ts'

/** Một dòng của hàm shop_report: số liệu của một kênh trong một tuần */
export type ReportRow = {
  week: string; channel: string; affiliate_id: number | null; name: string | null
  visits: number; orders: number; revenue_vnd: number; commission_vnd: number; returned: number
}
type Sums = Pick<ReportRow, 'visits' | 'orders' | 'revenue_vnd' | 'commission_vnd' | 'returned'>

export const total = (rows: ReportRow[]): Sums =>
  rows.reduce((t, r) => ({
    visits: t.visits + r.visits, orders: t.orders + r.orders, revenue_vnd: t.revenue_vnd + r.revenue_vnd,
    commission_vnd: t.commission_vnd + r.commission_vnd, returned: t.returned + r.returned,
  }), { visits: 0, orders: 0, revenue_vnd: 0, commission_vnd: 0, returned: 0 })

function groupBy(rows: ReportRow[], key: (r: ReportRow) => string) {
  const m = new Map<string, ReportRow[]>()
  for (const r of rows) m.set(key(r), [...(m.get(key(r)) ?? []), r])
  return m
}

/** Thứ Hai của tuần theo giờ Việt Nam, dạng YYYY-MM-DD */
function monday(now: Date) {
  const d = new Date(now.getTime() + 7 * 3600e3)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d
}

/** Mọi tuần trong khoảng xem, mới nhất trước, kể cả tuần không có gì */
export function byWeek(rows: ReportRow[], weeks: number, now: Date) {
  const groups = groupBy(rows, (r) => r.week)
  const first = monday(now)
  return Array.from({ length: weeks }, (_, i) => {
    const week = new Date(first.getTime() - i * 7 * 864e5).toISOString().slice(0, 10)
    return { week, ...total(groups.get(week) ?? []) }
  })
}

/** Từng kênh, doanh thu cao trước. Khách tự tìm thấy bộ kit thì không đếm được lượt mở (tracked = false). */
export function byChannel(rows: ReportRow[]) {
  return [...groupBy(rows, (r) => (r.affiliate_id ? `a${r.affiliate_id}` : r.channel))].map(([key, xs]) => {
    const { channel, name } = xs[0]
    const label = channel === 'tiep-thi' ? { name: name ?? 'Thành viên', group: 'Người tiếp thị' }
      : channel === 'tu-tim' ? { name: 'Khách tự tìm', group: 'Trên OpenCosmetic' }
        : { name: CHANNELS[channel as Channel] ?? channel, group: 'Trang @ten' }
    return { key, tracked: channel !== 'tu-tim', ...label, ...total(xs) }
  }).sort((a, b) => b.revenue_vnd - a.revenue_vnd || b.orders - a.orders || b.visits - a.visits)
}
