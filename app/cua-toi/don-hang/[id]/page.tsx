import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound, redirect } from 'next/navigation'
import CopyText from '@/components/CopyText'
import Flash from '@/components/Flash'
import { ShopOrderActions } from '@/components/orders/ShopOrderCard'
import ShopKitItems from '@/components/ShopKitItems'
import { fmtTime } from '@/lib/forum'
import { KIT_ORDER_SELECT, PAY_LABEL, fmtG, orderSize, orderStatus, orderSteps, orderTitle, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { shopGroup } from '@/lib/my-orders'
import { showCode } from '@/lib/payment'
import { loadRefunds } from '@/lib/refunds'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Chi tiết đơn hàng', robots: { index: false } }

export default async function KitOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect(`/login?next=/cua-toi/don-hang/${id}`)
  const [{ data }, provinces, refunds] = await Promise.all([supabase.from('kit_orders').select(KIT_ORDER_SELECT).eq('id', id).maybeSingle(), loadProvinces(supabase), loadRefunds(supabase)])
  const o = data as unknown as KitOrder | null
  if (!o) notFound()
  const steps = orderSteps(o)
  const at = steps.indexOf(o.status)
  const mine = o.user_id === user.id
  // Trang này là của người mua; nơi làm xem đơn ở trang của mình
  if (!mine && !isAdmin) redirect(`/my/nhan-dat-lam#don-${o.id}`)
  const group = shopGroup(o)

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/cua-toi/don-hang">Đơn hàng</Link><span aria-hidden="true">/</span><span>{showCode(o.payment_code)}</span></nav>
      <header className="page-head">
        <h1>Đơn {showCode(o.payment_code)}</h1>
        <p className="lead">{o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : orderTitle(o)}, {orderSize(o).toLowerCase()}, {formatVnd(o.total_vnd)}. <span className={`chip${group === 'xong' ? ' mint' : group === 'huy' ? ' danger' : ''}`}>{orderStatus(o)}</span></p>
      </header>
      <Flash />
      {at >= 0 && <ol className="order-steps" aria-label="Tiến trình đơn">{steps.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}>{orderStatus({ status: s, payment_method: o.payment_method, kind: o.kind })}</li>)}</ol>}
      {mine && <div className="order-acts"><ShopOrderActions order={o} back={`/cua-toi/don-hang/${o.id}`} refund={refunds.get(o.payment_code)} /></div>}

      <div className="layout-side">
        <section><h2>{o.kind === 'made' ? 'Sản phẩm đặt làm' : 'Trong bộ kit'}</h2><ShopKitItems order={o} /></section>
        <aside>
          <div className="card side-panel">
            <h2 className="aside-title">Giao hàng</h2>
            <dl className="kv small">
              {o.maker_name && <><dt>Nơi làm</dt><dd>{o.maker_name}</dd></>}
              {o.group && <><dt>Đặt chung</dt><dd>{o.group.people} người, {fmtG(o.group.total_gram)}</dd></>}
              {o.recipient && <><dt>Giao tới</dt><dd>{o.recipient}, {o.phone}<br />{o.address}, {provinces.find((p) => p.code === o.province)?.name_vi ?? o.province}</dd></>}
              {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
              <dt>Thanh toán</dt><dd>{PAY_LABEL[o.payment_method]}</dd>
              {o.carrier && <><dt>Vận chuyển</dt><dd>{o.carrier}</dd></>}
              {o.tracking_code && <><dt>Mã vận đơn</dt><dd><CopyText text={o.tracking_code} /></dd></>}
              <dt>Đặt lúc</dt><dd>{fmtTime(o.created_at)}</dd>
            </dl>
            {(o.status === 'PAID' || o.status === 'SHIPPING') && mine && <p className="small muted m-0">Cần đổi địa chỉ hoặc huỷ đơn? Hãy liên hệ ban quản trị kèm mã đơn {showCode(o.payment_code)}.</p>}
          </div>
        </aside>
      </div>
    </article>
  )
}
