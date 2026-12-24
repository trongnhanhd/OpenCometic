import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import KitOrderCard from '@/components/KitOrderCard'
import { loadMarketOpen } from '@/lib/market-open'
import { getViewer } from '@/lib/supabase/server'
import { loadProvinces } from '@/lib/sharing'
import { FEEDBACK_SELECT, loadTrust, type Feedback } from '@/lib/trust'
import { KIT_ORDER_SELECT, fmtG, orderStatus, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { KIT_REQUEST_SELECT, type KitRequest } from '@/lib/kits'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đơn mua bộ kit', robots: { index: false } }

type KitLite = { id: number; title: string; seller_id: string; price_vnd: number; seller: { display_name: string } | null }
type Order = KitRequest & { kit: KitLite | null }

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ ban?: string; don?: string }> }) {
  const sp = await searchParams
  const selling = sp.ban === '1'
  const [{ supabase, user }, market] = await Promise.all([getViewer(), loadMarketOpen()])
  const back = selling ? '/my/orders?ban=1' : '/my/orders'
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`)

  const kitSel = 'kit:recipe_kits!inner(id, title, seller_id, price_vnd, seller:profiles!recipe_kits_seller_id_fkey(display_name))'
  let q = supabase.from('kit_requests').select(`${KIT_REQUEST_SELECT}, ${kitSel}`).order('created_at', { ascending: false }).limit(100)
  q = selling ? q.eq('kit.seller_id', user.id) : q.eq('user_id', user.id)
  const [{ data }, provinces, { data: fbData }, { count: waiting }, { data: shopData }] = await Promise.all([
    q,
    loadProvinces(supabase),
    supabase.from('exchange_feedback').select(FEEDBACK_SELECT).eq('kind', 'kit').eq('from_user', user.id),
    // Số đơn đang chờ người bán xử lý (hiện trên thẻ "Đơn bán")
    supabase.from('kit_requests').select('id, kit:recipe_kits!inner(seller_id)', { count: 'exact', head: true }).eq('kit.seller_id', user.id).in('status', ['pending', 'accepted']),
    // Bộ kit OpenCosmetic tự đóng: chỉ có ở phía người mua
    selling ? Promise.resolve({ data: [] }) : supabase.from('kit_orders').select(KIT_ORDER_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
  ])
  const orders = ((data ?? []) as unknown as Order[]).filter((o) => o.kit)
  const shopOrders = (shopData ?? []) as unknown as KitOrder[]
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const fb = new Map(((fbData ?? []) as unknown as Feedback[]).map((f) => [`${f.ref_id}:${f.to_user}`, f]))
  const trust = await loadTrust(supabase, orders.map((o) => (selling ? o.user_id : o.kit!.seller_id)))
  const isActive = (o: Order) => o.dispute?.status === 'open' || ['pending', 'accepted', 'shipped'].includes(o.status)
  const active = orders.filter(isActive)
  const done = orders.filter((o) => !isActive(o))
  const highlight = Number(sp.don)

  const list = (xs: Order[]) => (
    <ul className="forum-list">
      {xs.map((o) => {
        const otherId = selling ? o.user_id : o.kit!.seller_id
        return (
          <KitOrderCard key={o.id} o={o} role={selling ? 'seller' : 'buyer'} kit={o.kit!} provName={provName} back={`${back}#don-${o.id}`}
            trust={trust.get(otherId)} feedback={fb.get(`${o.kit_id}:${otherId}`) ?? null} highlight={o.id === highlight} />
        )
      })}
    </ul>
  )

  return (
    <article>
      <header className="page-head">
        <h1>Đơn bộ kit</h1>
        <p className="lead">{selling ? 'Đơn khách đặt bộ kit của bạn: xác nhận, gửi hàng, ghi mã vận đơn.' : 'Theo dõi bộ kit bạn đã đặt, từ thanh toán tới lúc nhận hàng.'}</p>
      </header>
      <Flash />
      <div className="tabs-row mb-m">
        <Link className={`btn pill small-btn${selling ? ' secondary' : ''}`} href="/my/orders" aria-current={selling ? undefined : 'page'}>Đơn mua</Link>
        <Link className={`btn pill small-btn${selling ? '' : ' secondary'}`} href="/my/orders?ban=1" aria-current={selling ? 'page' : undefined}>Đơn bán{waiting ? ` (${waiting} cần xử lý)` : ''}</Link>
      </div>

      {shopOrders.length > 0 && (
        <section className="detail-section">
          <h2>Bộ kit của OpenCosmetic ({shopOrders.length})</h2>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Đơn</th><th>Bộ kit</th><th className="num">Tổng tiền</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {shopOrders.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/my/orders/${o.id}`}><strong>{o.payment_code}</strong></Link><div className="row-sub">{new Date(o.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</div></td>
                  <td>{o.recipe_title}, mẻ {fmtG(o.batch_size_gram)}</td>
                  <td className="num">{formatVnd(o.total_vnd)}</td>
                  <td><span className={`chip${o.status === 'COMPLETED' ? ' mint' : o.status === 'CANCELLED' ? ' danger' : ''}`}>{orderStatus(o)}</span></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      )}

      {orders.length === 0 ? shopOrders.length === 0 && (
        <div className="empty-state">
          <Icon name="shopping_cart" />
          <p>{selling ? 'Chưa có ai đặt bộ kit của bạn.' : 'Bạn chưa đặt bộ kit nào.'}</p>
          <p className="small">{selling ? <Link href="/kits?cua-toi=1#cua-toi">Xem bộ kit bạn đang bán</Link> : market.kits ? <Link href="/kits">Tìm bộ kit cho công thức bạn muốn làm</Link> : <Link href="/shopping">Tự gom nguyên liệu trong giỏ đi chợ</Link>}</p>
        </div>
      ) : (
        <>
          {active.length > 0 && <section className="detail-section"><h2>Đang xử lý ({active.length})</h2>{list(active)}</section>}
          {done.length > 0 && <section className="detail-section"><h2>Đã xong ({done.length})</h2>{list(done)}</section>}
        </>
      )}
    </article>
  )
}
