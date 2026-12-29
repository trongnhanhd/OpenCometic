import Link from '@/components/Link'
import { buyerUpdateOrder, packOrder, sellerUpdateOrder, shipOrder } from '@/app/kits/actions'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import FeedbackForm from '@/components/FeedbackForm'
import Icon from '@/components/Icon'
import KitDispute from '@/components/KitDispute'
import OrderFrame, { sizeText } from '@/components/orders/OrderFrame'
import TrustBadge from '@/components/TrustBadge'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { KIT_REQUEST_STATUS, ORDER_STEPS, PAY_SHORT, SELLER_CLOSE_DAYS, orderTotal, shipText, type KitRequest } from '@/lib/kits'
import { daysSince, formatVnd } from '@/lib/labels'
import { CARRIERS, SELF_SHIP, commissionOf, memberGroup } from '@/lib/my-orders'
import type { Feedback, Trust } from '@/lib/trust'

export type OrderKit = {
  id: number; title: string; seller_id: string; price_vnd: number; batch_g: number
  seller?: { display_name: string } | null
  recipe?: { slug: string; title_vi: string } | null
}

const Carrier = ({ o, button }: { o: KitRequest; button: string }) => (
  <div className="order-ship">
    <label className="field"><span>Đơn vị vận chuyển</span>
      <select name="carrier" required defaultValue={o.carrier ?? ''}>
        <option value="" disabled>Chọn</option>
        {CARRIERS.map((c) => <option key={c}>{c}</option>)}
        {o.carrier && !CARRIERS.includes(o.carrier) && <option>{o.carrier}</option>}
      </select>
    </label>
    <label className="field"><span>Mã vận đơn</span><input name="tracking_code" maxLength={80} autoComplete="off" defaultValue={o.tracking_code ?? ''} placeholder={`Bỏ trống nếu ${SELF_SHIP.toLowerCase()}`} /></label>
    <button className="btn pill small-btn" type="submit"><Icon name="local_shipping" /> {button}</button>
  </div>
)

/** Các bước xử lý của người bán: nhận đơn, đóng gói, giao cho đơn vị vận chuyển */
function SellerSteps({ o, back }: { o: KitRequest; back: string }) {
  const key = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>
  const slip = <Link className="btn secondary pill small-btn" href={`/cua-toi/don-hang/phieu?don=${o.id}`} target="_blank"><Icon name="print" /> In phiếu cân nguyên liệu</Link>
  const decline = (
    <ConfirmForm action={sellerUpdateOrder} ask={{ title: `Từ chối đơn #${o.id}?`, text: o.payment === 'transfer' ? 'Người mua được báo ngay. Nếu khách đã chuyển khoản, bạn cần tự hoàn tiền.' : 'Người mua được báo ngay.', yes: 'Từ chối đơn', danger: true }}>
      {key}<button className="btn secondary pill small-btn danger-btn" type="submit" name="status" value="declined">Từ chối</button>
    </ConfirmForm>
  )
  if (o.status === 'pending')
    return (
      <>
        <form action={sellerUpdateOrder} id={`nhan-${o.id}`}>
          {key}
          <label className="field"><span className="small">Lời nhắn cho người mua</span>
            <input name="seller_reply" maxLength={500} defaultValue={o.seller_reply ?? ''} placeholder={o.payment === 'transfer' ? 'Số tài khoản, nội dung chuyển khoản, ngày gửi' : 'Ngày gửi dự kiến'} />
          </label>
        </form>
        <div className="row-actions"><button className="btn pill small-btn" type="submit" form={`nhan-${o.id}`} name="status" value="accepted"><Icon name="check_circle" /> Nhận đơn</button>{slip}{decline}</div>
      </>
    )
  if (o.status === 'accepted')
    return (
      <>
        {o.packed_at && (
          <form action={shipOrder} className="stack">{key}<p className="small m-0"><Icon name="inventory_2" /> Đã đóng gói lúc {fmtTime(o.packed_at)}</p><Carrier o={o} button="Chuyển sang Đang giao hàng" /></form>
        )}
        <div className="row-actions">
          {!o.packed_at && <form action={packOrder}>{key}<button className="btn pill small-btn" type="submit"><Icon name="inventory_2" /> Xác nhận đã đóng gói</button></form>}
          {slip}{decline}
        </div>
      </>
    )
  if (o.status !== 'shipped') return null
  return (
    <>
      <div className="row-actions">
        {o.shipped_at && daysSince(o.shipped_at) >= SELLER_CLOSE_DAYS && (
          <form action={sellerUpdateOrder}>{key}<button className="btn pill small-btn" type="submit" name="status" value="received"><Icon name="check_circle" /> Đã giao xong</button></form>
        )}
        <ConfirmForm action={sellerUpdateOrder} ask={{ title: `Ghi hoàn hàng đơn #${o.id}?`, text: 'Dùng khi khách không nhận hàng. Hoa hồng tiếp thị chưa trả của đơn này sẽ bị huỷ.', yes: 'Ghi hoàn hàng', danger: true }}>
          {key}<button className="btn secondary pill small-btn" type="submit" name="status" value="returned">Khách không nhận, hoàn hàng</button>
        </ConfirmForm>
      </div>
      <details className="order-more"><summary className="small">Sửa mã vận đơn</summary><form action={shipOrder} className="stack">{key}<Carrier o={o} button="Lưu vận đơn" /></form></details>
      <p className="small muted m-0">Khách quên bấm nhận thì sau {SELLER_CLOSE_DAYS} ngày bạn đánh dấu giao xong được.</p>
    </>
  )
}

/** Một đơn bộ kit do thành viên bán, nhìn từ phía người mua hoặc người bán */
export default function KitOrderCard({ o, role, kit, provName, back, trust, feedback, highlight }: {
  o: KitRequest
  role: 'buyer' | 'seller'
  kit: OrderKit
  provName: Map<string, string>
  back: string
  trust?: Trust
  feedback?: Feedback | null
  highlight?: boolean
}) {
  const t = orderTotal(o, kit.price_vnd)
  const stepAt = ORDER_STEPS.indexOf(o.status as (typeof ORDER_STEPS)[number])
  const group = memberGroup(o.status)
  const disputed = o.dispute?.status === 'open'
  const other = role === 'buyer' ? { id: kit.seller_id, name: kit.seller?.display_name ?? 'người bán' } : { id: o.user_id, name: o.buyer?.display_name ?? 'người mua' }
  const key = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>
  const place = [o.address, o.province && (provName.get(o.province) ?? o.province)].filter(Boolean).join(', ')
  // Khoản đã ghi sổ thì lấy đúng số trong sổ; chưa giao thì tính trước theo phần trăm của đơn
  const paid = o.commission
  const earn = paid ? paid.amount_vnd : commissionOf(t.goods, o.discount_vnd, o.commission_pct)
  return (
    <OrderFrame id={`don-${o.id}`} code={`Đơn #${o.id}`} highlight={highlight}
      sub={<>{fmtTime(o.created_at)} · {role === 'seller' ? 'Khách' : 'Người bán'} <UserLink id={other.id} name={other.name} /><TrustBadge t={trust} /></>}
      title={<Link href={`/kits/${kit.id}`}>{kit.title}</Link>} size={`${sizeText(kit.batch_g)}${o.quantity > 1 ? ` × ${o.quantity} bộ` : ''}${kit.recipe ? ` · ${kit.recipe.title_vi}` : ''}`}
      total={formatVnd(t.total)} totalNote={[t.ship == null ? 'chưa gồm phí gửi' : '', o.payment ? PAY_SHORT[o.payment] : ''].filter(Boolean).join(' · ') || undefined}
      group={group} alert={disputed} status={disputed ? 'Đang khiếu nại' : o.status === 'accepted' && o.packed_at ? 'Đã đóng gói' : KIT_REQUEST_STATUS[o.status]} carrier={o.carrier} tracking={o.tracking_code}>
      {role === 'seller' && o.affiliate_id && (
        <p className="order-aff small"><Icon name="share" /> <span>Tiếp thị liên kết: <strong>{o.affiliate?.member?.display_name ?? 'tài khoản đã xoá'}</strong> giới thiệu, hoa hồng {o.commission_pct}% là <strong>{formatVnd(earn)}</strong>{paid?.status === 'void' ? ' (đã huỷ)' : paid?.status === 'paid' || paid?.status === 'confirmed' ? ' (đã trả)' : paid ? '' : ' (tạm tính)'}. <Link href="/my/cua-hang#hoa-hong">Xem sổ</Link></span></p>
      )}
      {role === 'seller' && (o.address || o.contact) && (
        <p className="order-to small m-0"><Icon name="person" /> <span>{o.address ? <><strong>{o.recipient}</strong>, <a href={`tel:${o.phone}`}>{o.phone}</a><br />{place}</> : o.contact}</span></p>
      )}
      {o.message && <p className="small prewrap m-0"><strong>Khách ghi chú:</strong> {o.message}</p>}
      {o.seller_reply && <p className="status-card on small m-0"><Icon name="chat_bubble_outline" /> <span><strong>Người bán:</strong> {o.seller_reply}</span></p>}

      {role === 'seller' ? <SellerSteps o={o} back={back} /> : (
        <div className="row-actions">
          {o.status === 'pending' && (
            <ConfirmForm action={buyerUpdateOrder} ask={{ title: `Huỷ đơn #${o.id}?`, text: 'Người bán chưa nhận đơn nên bạn huỷ được ngay.', yes: 'Huỷ đơn', danger: true }}>
              {key}<button className="btn secondary pill small-btn danger-btn" type="submit" name="status" value="withdrawn">Huỷ đơn</button>
            </ConfirmForm>
          )}
          {o.status === 'shipped' && (
            <ConfirmForm action={buyerUpdateOrder} ask={{ title: 'Bạn đã nhận được hàng?', text: 'Đơn sẽ chuyển sang Hoàn thành. Có vấn đề thì bạn vẫn khiếu nại được trong 14 ngày.', yes: 'Đã nhận được hàng' }}>
              {key}<button className="btn pill small-btn" type="submit" name="status" value="received"><Icon name="check_circle" /> Đã nhận được hàng</button>
            </ConfirmForm>
          )}
          {o.status === 'received' && kit.recipe && <Link className="btn pill small-btn" href={`/recipes/${kit.recipe.slug}/make?batch=${Number(kit.batch_g)}`}><Icon name="science" /> Vào chế độ pha chế từng bước</Link>}
        </div>
      )}

      {(stepAt >= 2 || o.status === 'returned') && (
        <details className="order-more"><summary className="btn secondary pill small-btn">{feedback ? 'Sửa đánh giá' : role === 'buyer' ? 'Đánh giá Bộ Kit' : 'Đánh giá người mua'}</summary>
          <FeedbackForm kind="kit" refId={kit.id} toUser={other.id} toName={other.name} back={back} existing={feedback} />
        </details>
      )}
      <details className="order-more"><summary className="small">Chi tiết tiền{role === 'buyer' ? ' và nơi giao' : ''}</summary>
        <dl className="kv small">
          <dt>Số bộ</dt><dd>{o.quantity} × {formatVnd(Number(o.unit_price_vnd ?? kit.price_vnd))}</dd>
          {o.discount_vnd > 0 && <><dt>Giảm giá</dt><dd>−{formatVnd(o.discount_vnd)} <span className="muted">({o.discount_label})</span></dd></>}
          <dt>Phí gửi</dt><dd>{shipText(t.ship)}</dd>
          {role === 'buyer' && o.address && <><dt>Giao tới</dt><dd>{o.recipient}, {o.phone}<br />{place}</dd></>}
        </dl>
      </details>
      <KitDispute o={o} role={role} back={back} />
    </OrderFrame>
  )
}
