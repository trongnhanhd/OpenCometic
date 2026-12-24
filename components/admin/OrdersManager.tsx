import Form from 'next/form'
import Link from 'next/link'
import Icon from '@/components/Icon'
import type { KitOrder } from '@/lib/kit-orders'
import KitOrderCard from './KitOrderCard'
import PlanOrders, { type PlanOrder } from './PlanOrders'

export type OrderFilter = { key: string; label: string; count: number | null }
export type OrderList =
  | { kind: 'kit'; orders: KitOrder[]; provinces: Map<string, string> }
  | { kind: 'plan'; orders: PlanOrder[]; planName: Map<string, string> }

/** Đơn bộ kit và đơn mua gói, lọc theo trạng thái */
export default function OrdersManager({ list, filters, active, q, failed }: { list: OrderList; filters: OrderFilter[]; active: string; q: string; failed: boolean }) {
  const kit = list.kind === 'kit'
  const query = (loai: string, tt?: string, find = '') => new URLSearchParams(Object.entries({ loai, tt: tt ?? '', q: find }).filter(([, v]) => v)).toString()
  const loai = kit ? 'kit' : 'goi'
  const back = query(loai, active, q)
  return (
    <>
      <nav className="chips mb-m" aria-label="Loại đơn">
        <Link className={`chip big${kit ? ' active' : ''}`} aria-current={kit ? 'page' : undefined} href="/admin/don-hang"><Icon name="inventory_2" /> Bộ kit</Link>
        <Link className={`chip big${kit ? '' : ' active'}`} aria-current={kit ? undefined : 'page'} href="/admin/don-hang?loai=goi"><Icon name="workspace_premium" /> Gói Pro, Business</Link>
      </nav>
      <div className="order-bar">
        <nav className="chips" aria-label="Lọc theo trạng thái">
          {filters.map((f) => (
            <Link key={f.key} className={`chip${f.key === active ? ' active' : ''}`} aria-current={f.key === active ? 'page' : undefined} href={`/admin/don-hang?${query(loai, f.key, q)}`}>
              {f.label}{!!f.count && ` (${f.count.toLocaleString('vi-VN')})`}
            </Link>
          ))}
        </nav>
        <Form action="/admin/don-hang" className="promo-form m-0">
          <input type="hidden" name="loai" value={loai} /><input type="hidden" name="tt" value={active} />
          <label className="field"><span>Tìm mã đơn</span><input name="q" type="search" defaultValue={q} maxLength={40} /></label>
          <button className="btn secondary pill" type="submit">Tìm</button>
        </Form>
      </div>
      {failed ? <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
        : list.orders.length === 0 ? <p className="muted">Không có đơn nào ở mục này.</p>
        : list.kind === 'plan' ? <PlanOrders orders={list.orders} planName={list.planName} back={back} />
        : (
          <>
            {active === 'can-dong' && list.orders.length > 1 && <p><Link className="btn secondary pill" href="/admin/don-hang/phieu" target="_blank"><Icon name="assignment" /> In phiếu của {list.orders.length} đơn này</Link></p>}
            <ul className="forum-list">
              {list.orders.map((o) => <KitOrderCard key={o.id} order={o} province={list.provinces.get(o.province ?? '') ?? o.province} back={back} open={active === 'can-dong'} />)}
            </ul>
          </>
        )}
    </>
  )
}
