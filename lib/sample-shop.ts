import type { ReportRow } from './shop-report.ts'

/** Cửa hàng mẫu ở /nang-cap/cua-hang-mau: số liệu tự đặt để minh hoạ gói Business, không phải cửa hàng có thật. */
export const SAMPLE = { kit: 'Bộ kit serum cấp ẩm', batch: 100, price: 320000, promoPct: 15, code: 'KHAITRUONG', commissionPct: 10, holdDays: 7 } as const

/** Một đơn một bộ kit, tính như cửa hàng thật: hoa hồng tính trên số tiền khách trả cho hàng */
export function sampleOrder({ price, promoPct, commissionPct }: { price: number; promoPct: number; commissionPct: number } = SAMPLE) {
  const discount = Math.floor((price * promoPct) / 100)
  const paid = price - discount
  const commission = Math.floor((paid * commissionPct) / 100)
  return { discount, paid, commission, kept: paid - commission }
}

/** Báo cáo bốn tuần của cửa hàng mẫu, đúng dạng hàm shop_report trả về. Chỉ đơn tới từ người tiếp thị mới có hoa hồng. */
export function sampleReport(): ReportRow[] {
  const { paid, commission } = sampleOrder()
  const row = (channel: string, visits: number, orders: number): ReportRow =>
    ({ week: '', channel, affiliate_id: null, name: null, visits, orders, revenue_vnd: orders * paid, commission_vnd: 0, returned: 0 })
  const seller = (affiliate_id: number, name: string, visits: number, orders: number): ReportRow =>
    ({ ...row('tiep-thi', visits, orders), affiliate_id, name, commission_vnd: orders * commission })
  return [seller(1, 'Người tiếp thị A', 180, 9), seller(2, 'Người tiếp thị B', 95, 4), row('facebook', 240, 6), row('tiktok', 410, 5), row('tu-tim', 0, 3)]
}
