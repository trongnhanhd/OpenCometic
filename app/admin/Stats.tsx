import Link from 'next/link'
import { fmtG } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'

/** Kết quả của get_admin_dashboard_stats() */
export type AdminStats = {
  month_start: string
  recipes: { approved: number; pending: number; taken_down: number }
  orders_month: { kit: number; kit_cancelled: number; plan: number; plan_paid: number; plan_cancelled: number }
  revenue: { month_vnd: number; total_vnd: number; month_kit_vnd: number; month_plan_vnd: number; month_custom_vnd: number }
  low_stock: { priced: number; count: number; items: { id: string; name_vi: string; stock_gram: number; min_pack_gram: number | null }[] }
  top_clicks: { id: string; name_vi: string; clicks: number; clicks_month: number }[]
}
const nf = (n: number) => n.toLocaleString('vi-VN')

export default function Stats({ stats: s }: { stats: AdminStats | null }) {
  if (!s) return <p className="error">Chưa đọc được số liệu tổng quan. Tải lại trang để thử lại.</p>
  const [year, month] = s.month_start.split('-').map(Number)
  const parts = [['Gói Pro, Business', s.revenue.month_plan_vnd], ['bộ kit', s.revenue.month_kit_vnd], ['đặt riêng', s.revenue.month_custom_vnd]] as const
  const split = parts.filter(([, n]) => n > 0).map(([label, n]) => `${label} ${formatVnd(n)}`).join(', ')
  return (
    <section className="admin-section mt-0" aria-labelledby="so-lieu">
      <div className="section-head"><h2 id="so-lieu">Tháng {month}/{year}</h2></div>
      <div className="admin-stats">
        <div className="stat-box"><span className="small muted">Doanh thu thực nhận</span><strong>{formatVnd(s.revenue.month_vnd)}</strong><span className="small muted">{split || `Từ trước tới nay ${formatVnd(s.revenue.total_vnd)}`}</span></div>
        <div className="stat-box"><span className="small muted">Đơn bộ kit</span><strong>{nf(s.orders_month.kit)}</strong><span className="small muted">{s.orders_month.kit_cancelled ? `Không tính ${nf(s.orders_month.kit_cancelled)} đơn đã huỷ` : 'Không có đơn huỷ'}</span></div>
        <div className="stat-box"><span className="small muted">Đơn gói Pro, Business</span><strong>{nf(s.orders_month.plan)}</strong><span className="small muted">{nf(s.orders_month.plan_paid)} đã trả tiền{s.orders_month.plan_cancelled > 0 && `, không tính ${nf(s.orders_month.plan_cancelled)} đã huỷ`}</span></div>
        <div className="stat-box"><span className="small muted">Công thức đang đăng</span><strong>{nf(s.recipes.approved)}</strong><span className="small muted">{nf(s.recipes.pending)} chờ duyệt{s.recipes.taken_down > 0 && `, ${nf(s.recipes.taken_down)} đã gỡ`}</span></div>
      </div>
      <div className="admin-tops">
        <div className="card panel">
          <h3>Sắp hết hàng (dưới 200 g)</h3>
          {s.low_stock.items.length > 0 ? (
            <>
              <ol className="admin-top">
                {s.low_stock.items.map((i) => <li key={i.id}><Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link><span className={i.stock_gram < (i.min_pack_gram ?? 1) ? 'chip danger' : 'mono'}>{i.stock_gram < (i.min_pack_gram ?? 1) ? `Còn ${fmtG(i.stock_gram)}, không đủ một gói` : fmtG(i.stock_gram)}</span></li>)}
              </ol>
              {s.low_stock.count > s.low_stock.items.length && <p className="small muted">Tất cả {nf(s.low_stock.count)} món.</p>}
              <Link className="small" href="/admin/bo-kit?muc=gia&loc=dang-ban">Mở bảng giá và tồn kho</Link>
            </>
          ) : s.low_stock.priced > 0 ? <p className="muted m-0">Mọi món đang bán đều còn từ 200 g.</p>
            : <p className="muted m-0">Chưa nguyên liệu nào có giá bán. <Link href="/admin/bo-kit?muc=nhap-tep">Nhập giá và tồn kho từ tệp</Link></p>}
        </div>
        <div className="card panel">
          <h3>Được bấm mua nhiều nhất</h3>
          {s.top_clicks.length > 0 ? (
            <>
              <ol className="admin-top">
                {s.top_clicks.map((i) => <li key={i.id}><Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link><span className="mono">{nf(i.clicks)} lượt{i.clicks_month < i.clicks && <span className="muted">, tháng này {nf(i.clicks_month)}</span>}</span></li>)}
              </ol>
              <Link className="small" href="/admin/link-mua">Mở link mua</Link>
            </>
          ) : <p className="muted m-0">Chưa có lượt bấm nào. <Link href="/admin/link-mua">Thêm link mua</Link></p>}
        </div>
      </div>
    </section>
  )
}
