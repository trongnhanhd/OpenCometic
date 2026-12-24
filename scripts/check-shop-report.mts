// Kiểm tra cách gộp báo cáo cửa hàng theo tuần và kênh: node scripts/check-shop-report.mts
import assert from 'node:assert/strict'
import { byChannel, byWeek, total, type ReportRow } from '../lib/shop-report.ts'

const row = (week: string, channel: string, x: Partial<ReportRow> = {}): ReportRow =>
  ({ week, channel, affiliate_id: null, name: null, visits: 0, orders: 0, revenue_vnd: 0, commission_vnd: 0, returned: 0, ...x })
const rows = [
  row('2026-12-21', 'facebook', { visits: 10, orders: 1, revenue_vnd: 100000 }),
  row('2026-12-14', 'facebook', { visits: 5 }),
  row('2026-12-21', 'tiep-thi', { affiliate_id: 1, name: 'Lan', visits: 3, orders: 2, revenue_vnd: 300000, commission_vnd: 30000 }),
  row('2026-12-21', 'tiep-thi', { affiliate_id: 2, name: 'Mai', visits: 4 }),
  row('2026-12-14', 'tu-tim', { orders: 1, revenue_vnd: 50000, returned: 1 }),
]
assert.deepEqual(total(rows), { visits: 22, orders: 4, revenue_vnd: 450000, commission_vnd: 30000, returned: 1 })
const channels = byChannel(rows)
assert.deepEqual(channels.map((c) => c.name), ['Lan', 'Facebook', 'Khách tự tìm', 'Mai'])
assert.equal(channels[1].visits, 15)
assert.equal(channels[2].tracked, false)
// 17:30 Chủ nhật giờ UTC là 0:30 thứ Hai ở Việt Nam: đã sang tuần mới
assert.equal(byWeek(rows, 3, new Date('2026-12-20T17:30:00Z'))[0].week, '2026-12-21')
const weeks = byWeek(rows, 3, new Date('2026-12-20T16:30:00Z'))
assert.deepEqual(weeks.map((w) => w.week), ['2026-12-14', '2026-12-07', '2026-11-30'])
assert.equal(weeks[1].orders, 0)
console.log('Báo cáo cửa hàng: đạt')
