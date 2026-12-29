import Form from 'next/form'
import Link from '@/components/Link'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import Icon from '@/components/Icon'
import KitOrderCard, { type AdminKitOrder, type MakerName } from './KitOrderCard'
import ReceiptOrders from './ReceiptOrders'
import type { Receipt } from '@/lib/receipts'
import PlanOrders, { type PlanOrder } from './PlanOrders'

export type OrderFilter = { key: string; label: string; count: number | null }
export type OrderList =
  | { kind: 'kit' | 'made'; orders: AdminKitOrder[]; provinces: Map<string, string>; /** nơi làm giao đơn được */ makers: MakerName[] }
  | { kind: 'plan'; orders: PlanOrder[]; planName: Map<string, string> }
  | { kind: 'receipt'; orders: Receipt[]; photos: Map<string, string> }

/** Đơn bộ kit, đơn đặt làm và đơn mua gói, lọc theo trạng thái */
export default function OrdersManager({ list, filters, active, q, failed, receipts }: { list: OrderList; filters: OrderFilter[]; active: string; q: string; failed: boolean; /** Số biên lai chờ duyệt */ receipts: number }) {
  const query = (loai: string, tt?: string, find = '') => new URLSearchParams(Object.entries({ loai, tt: tt ?? '', q: find }).filter(([, v]) => v)).toString()
  const loai = { kit: 'kit', made: 'dat-lam', plan: 'goi', receipt: 'bien-lai' }[list.kind]
  const tab = (key: string) => ({ className: `chip big${loai === key ? ' active' : ''}`, 'aria-current': loai === key ? ('page' as const) : undefined })
  const back = query(loai, active, q)
  return (
    <>
      <nav className="chips mb-m" aria-label="Loại đơn">
        <Link {...tab('kit')} href="/admin/don-hang"><Icon name="inventory_2" /> Bộ kit</Link>
        <Link {...tab('dat-lam')} href="/admin/don-hang?loai=dat-lam"><Icon name="blender" /> Đặt làm</Link>
        <Link {...tab('goi')} href="/admin/don-hang?loai=goi"><Icon name="workspace_premium" /> Gói Pro, Business</Link>
        <Link {...tab('bien-lai')} href="/admin/don-hang?loai=bien-lai"><Icon name="image" /> Biên lai{receipts > 0 && ` (${receipts})`}</Link>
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
          <label className="field"><span>Tìm mã đơn</span><AutoSubmitSearch name="q" value={q} maxLength={40} /></label>
          <button className="btn secondary pill" type="submit">Tìm</button>
        </Form>
      </div>
      {failed ? <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
        : list.orders.length === 0 ? <p className="muted">Không có đơn nào ở mục này.</p>
        : list.kind === 'receipt' ? <ReceiptOrders orders={list.orders} photos={list.photos} back={back} />
        : list.kind === 'plan' ? <PlanOrders orders={list.orders} planName={list.planName} back={back} />
        : (
          <>
            {active === 'can-dong' && list.orders.length > 1 && <p><Link className="btn secondary pill" href={`/admin/don-hang/phieu?loai=${loai}`} target="_blank"><Icon name="assignment" /> In phiếu của {list.orders.length} đơn này</Link></p>}
            <ul className="forum-list">
              {list.orders.map((o) => <KitOrderCard key={o.id} order={o} province={list.provinces.get(o.province ?? '') ?? o.province} back={back} open={active === 'can-dong'} makers={list.makers} />)}
            </ul>
          </>
        )}
    </>
  )
}
