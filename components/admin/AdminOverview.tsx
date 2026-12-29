import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { fmtG, orderSize, orderTitle, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import QuickRestock from './QuickRestock'

/** Kết quả của get_admin_dashboard_stats() */
export type AdminStats = {
  month_start: string
  recipes: { approved: number; pending: number; taken_down: number }
  orders_month: { kit: number; kit_cancelled: number; plan: number; plan_paid: number; plan_cancelled: number }
  revenue: { month_vnd: number; total_vnd: number; month_kit_vnd: number; month_plan_vnd: number; month_custom_vnd: number }
  low_stock: { priced: number; count: number; items: { id: string; name_vi: string; stock_gram: number; min_pack_gram: number | null }[] }
  clicks: { month: number; total: number }
  top_clicks: { id: string; name_vi: string; clicks: number; clicks_month: number }[]
}
export type OrderToPack = Pick<KitOrder, 'id' | 'payment_code' | 'recipe_title' | 'note' | 'batch_size_gram' | 'payment_method' | 'created_at' | 'kind' | 'quantity' | 'maker_name'>
const nf = (n: number) => n.toLocaleString('vi-VN')

function Kpi({ label, value, hint, href }: { label: string; value: string; hint: string; href: string }) {
  return <Link className="stat-box" href={href}><span className="small muted">{label}</span><strong>{value}</strong><span className="small muted">{hint}</span></Link>
}

function Kpis({ stats: s }: { stats: AdminStats }) {
  const [year, month] = s.month_start.split('-').map(Number)
  return (
    <section className="admin-section mt-0" aria-labelledby="so-lieu">
      <div className="section-head"><h2 id="so-lieu">Tháng {month}/{year}</h2></div>
      <div className="admin-stats">
        <Kpi label="Doanh thu gói Pro, Business" value={formatVnd(s.revenue.month_plan_vnd)} hint={`${nf(s.orders_month.plan_paid)} trong ${nf(s.orders_month.plan)} đơn đã trả tiền`} href="/admin/don-hang?loai=goi&tt=PAID" />
        <Kpi label="Doanh thu bộ kit, đặt làm" value={formatVnd(s.revenue.month_kit_vnd)} hint={`${nf(s.orders_month.kit)} đơn${s.orders_month.kit_cancelled ? `, không tính ${nf(s.orders_month.kit_cancelled)} đã huỷ` : ''}`} href="/admin/don-hang" />
        <Kpi label="Công thức chờ duyệt" value={nf(s.recipes.pending)} hint={`${nf(s.recipes.approved)} đang đăng${s.recipes.taken_down ? `, ${nf(s.recipes.taken_down)} đã gỡ` : ''}`} href="/admin/recipes" />
        <Kpi label="Lượt bấm link mua" value={nf(s.clicks.month)} hint={`Từ trước tới nay ${nf(s.clicks.total)}`} href="/admin/kho?xem=link" />
      </div>
      <p className="small muted">Tổng thực nhận tháng này {formatVnd(s.revenue.month_vnd)}{s.revenue.month_custom_vnd > 0 && `, trong đó đặt riêng ${formatVnd(s.revenue.month_custom_vnd)}`}. Từ trước tới nay {formatVnd(s.revenue.total_vnd)}.</p>
    </section>
  )
}

function LowStock({ low }: { low: AdminStats['low_stock'] }) {
  const alert = low.items.length > 0
  return (
    <div className={`card panel${alert ? ' ops-alert' : ''}`}>
      <h3>{alert && <Icon name="error" />} Nguyên liệu sắp hết{alert && ` (${nf(low.count)})`}</h3>
      {alert ? (
        <>
          <ul className="admin-top">
            {low.items.map((i) => (
              <li key={i.id}>
                <span><Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link><span className="row-sub">Còn {fmtG(i.stock_gram)}{i.stock_gram < (i.min_pack_gram ?? 1) && ', không đủ một gói'}</span></span>
                <QuickRestock id={i.id} name={i.name_vi} stock={i.stock_gram} />
              </li>
            ))}
          </ul>
          <Link className="small" href="/admin/kho?loc=sap-het">Xem tất cả món dưới 200 g</Link>
        </>
      ) : low.priced > 0 ? <p className="muted m-0">Mọi món đang bán đều còn từ 200 g.</p>
        : <p className="muted m-0">Chưa nguyên liệu nào có giá bán. <Link href="/admin/kho?nhap=1">Nhập giá và tồn kho từ tệp</Link></p>}
    </div>
  )
}

function ToPack({ orders, count }: { orders: OrderToPack[]; count: number }) {
  return (
    <div className={`card panel${count ? ' ops-alert' : ''}`}>
      <h3>{count > 0 && <Icon name="error" />} Đơn cần làm, đóng gói{count > 0 && ` (${nf(count)})`}</h3>
      {orders.length > 0 ? (
        <>
          <ul className="admin-top">
            {orders.map((o) => (
              <li key={o.id}>
                <span><Link href={`/admin/don-hang${o.kind === 'made' ? '?loai=dat-lam' : ''}#don-${o.id}`}>{o.payment_code}</Link><span className="row-sub">{o.kind === 'made' && 'Đặt làm: '}{orderTitle(o)}, {orderSize(o).toLowerCase()}{o.payment_method === 'COD' && ', COD'}{o.maker_name && `, ${o.maker_name} làm`}, {new Date(o.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</span></span>
                <Link className="btn secondary pill small-btn" href={`/admin/don-hang/phieu?id=${o.id}`} target="_blank">In phiếu</Link>
              </li>
            ))}
          </ul>
          <Link className="small" href="/admin/don-hang">Mở trang đơn hàng</Link>
        </>
      ) : <p className="muted m-0">Không có đơn nào đang chờ.</p>}
    </div>
  )
}

/** Tab Tổng quan: số liệu trong tháng và những việc phải làm ngay */
export default function AdminOverview({ stats, orders, toPack }: { stats: AdminStats | null; orders: OrderToPack[]; toPack: number }) {
  return (
    <>
      {stats ? <Kpis stats={stats} /> : <p className="error">Chưa đọc được số liệu tổng quan. Tải lại trang để thử lại.</p>}
      <section aria-label="Cảnh báo vận hành" className="admin-tops">
        {stats && <LowStock low={stats.low_stock} />}
        <ToPack orders={orders} count={toPack} />
        {stats && stats.top_clicks.length > 0 && (
          <div className="card panel">
            <h3>Được bấm mua nhiều nhất</h3>
            <ol className="admin-top">
              {stats.top_clicks.map((i) => <li key={i.id}><Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link><span className="mono">{nf(i.clicks)} lượt{i.clicks_month < i.clicks && <span className="muted">, tháng này {nf(i.clicks_month)}</span>}</span></li>)}
            </ol>
          </div>
        )}
      </section>
    </>
  )
}
