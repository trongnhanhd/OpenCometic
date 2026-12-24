import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import CopyText from '@/components/CopyText'
import Flash from '@/components/Flash'
import PaymentWatcher from '@/components/PaymentWatcher'
import ShopKitItems from '@/components/ShopKitItems'
import { KIT_ORDER_SELECT, PAY_LABEL, fmtG, holdExpired, orderStatus, orderSteps, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { PAYMENT, autoConfirm, paymentConfigured, transferMemo, vietQrUrl } from '@/lib/payment'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'
import { cancelKitOrder } from '../shop-actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đơn bộ kit', robots: { index: false } }

const when = (d: string) => new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })

export default async function KitOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=/my/orders/${id}`)
  const [{ data }, provinces] = await Promise.all([supabase.from('kit_orders').select(KIT_ORDER_SELECT).eq('id', id).maybeSingle(), loadProvinces(supabase)])
  const o = data as unknown as KitOrder | null
  if (!o) notFound()
  const steps = orderSteps(o)
  const at = steps.indexOf(o.status)
  const expired = holdExpired(o)
  const mine = o.user_id === user.id
  const toPay = o.status === 'PENDING_PAYMENT' && o.payment_method === 'VIETQR'

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my/orders">Đơn bộ kit</Link><span aria-hidden="true">/</span><span>{o.payment_code}</span></nav>
      <header className="page-head">
        <h1>Đơn {o.payment_code}</h1>
        <p className="lead">Bộ kit {fmtG(o.batch_size_gram)} cho {o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : o.recipe_title}. <span className={`chip${o.status === 'COMPLETED' ? ' mint' : o.status === 'CANCELLED' ? ' danger' : ''}`}>{orderStatus(o)}</span></p>
      </header>
      <Flash />
      {mine && o.payment_method === 'VIETQR' && autoConfirm() && (
        <PaymentWatcher table="kit_orders" done="Đã nhận tiền. Chúng tôi sẽ đóng gói và báo khi gửi hàng."
          orders={[{ id: o.id, state: toPay ? 'pending' : o.status === 'PAID' ? 'paid' : 'other' }]} />
      )}
      {at >= 0 && (
        <ol className="order-steps" aria-label="Tiến trình đơn">{steps.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}>{orderStatus({ status: s, payment_method: o.payment_method })}</li>)}</ol>
      )}

      {toPay && mine && (expired ? (
        <p className="notice">Đơn đã quá hạn giữ hàng. Nếu chưa chuyển khoản, bạn hãy huỷ đơn này rồi đặt lại. Nếu đã chuyển, đơn sẽ được xác nhận khi tiền về.</p>
      ) : (
        <div className="card pay-card">
          {paymentConfigured() && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="pay-qr" src={vietQrUrl(o.total_vnd, o.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(o.total_vnd)}`} width={220} height={220} />
          )}
          <div className="pay-main">
            <h2 className="pay-title">Chuyển {formatVnd(o.total_vnd)}</h2>
            <dl className="kv pay-kv">
              {paymentConfigured() && <><dt>Số tài khoản</dt><dd><CopyText text={PAYMENT.accountNo} />{PAYMENT.accountName && <> {PAYMENT.accountName}</>}</dd></>}
              <dt>Nội dung</dt><dd><CopyText text={transferMemo(o.payment_code)} /></dd>
              {o.hold_until && <><dt>Giữ hàng tới</dt><dd>{when(o.hold_until)}</dd></>}
            </dl>
            <p className="small muted m-0">Quét mã bằng ứng dụng ngân hàng, hoặc chuyển tay với đúng số tiền và nội dung trên. {autoConfirm() ? 'Đơn tự xác nhận khoảng một phút sau khi tiền về.' : 'Ban quản trị xác nhận khi nhận được tiền.'}</p>
          </div>
        </div>
      ))}

      <div className="layout-side">
        <section><h2>Trong bộ kit</h2><ShopKitItems order={o} /></section>
        <aside>
          <div className="card side-panel">
            <h2 className="aside-title">Giao hàng</h2>
            <dl className="kv small">
              {o.recipient && <><dt>Giao tới</dt><dd>{o.recipient}, {o.phone}<br />{o.address}, {provinces.find((p) => p.code === o.province)?.name_vi ?? o.province}</dd></>}
              {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
              <dt>Thanh toán</dt><dd>{PAY_LABEL[o.payment_method]}</dd>
              {o.tracking_code && <><dt>Mã vận đơn</dt><dd><CopyText text={o.tracking_code} /></dd></>}
              <dt>Đặt lúc</dt><dd>{when(o.created_at)}</dd>
            </dl>
            {o.status === 'PENDING_PAYMENT' && mine && (
              <form action={cancelKitOrder}><input type="hidden" name="id" value={o.id} /><button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ đơn này</button></form>
            )}
            {(o.status === 'PAID' || o.status === 'SHIPPING') && mine && <p className="small muted m-0">Cần đổi địa chỉ hoặc huỷ đơn? Hãy liên hệ ban quản trị kèm mã đơn {o.payment_code}.</p>}
          </div>
        </aside>
      </div>
    </article>
  )
}
