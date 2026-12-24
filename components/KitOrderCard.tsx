import Link from 'next/link'
import Icon from '@/components/Icon'
import UserLink from '@/components/UserLink'
import TrustBadge from '@/components/TrustBadge'
import KitDispute from '@/components/KitDispute'
import FeedbackForm from '@/components/FeedbackForm'
import { buyerUpdateOrder, sellerUpdateOrder } from '@/app/kits/actions'
import { fmtTime } from '@/lib/forum'
import { daysSince, formatVnd } from '@/lib/labels'
import type { Trust, Feedback } from '@/lib/trust'
import { KIT_REQUEST_STATUS, ORDER_STEPS, PAY_SHORT, SELLER_CLOSE_DAYS, orderTotal, shipText, type KitRequest } from '@/lib/kits'

/** Một đơn mua bộ kit, nhìn từ phía người mua hoặc người bán */
export default function KitOrderCard({ o, role, kit, provName, back, trust, feedback, highlight }: {
  o: KitRequest
  role: 'buyer' | 'seller'
  kit: { id: number; title: string; seller_id: string; price_vnd: number; seller?: { display_name: string } | null }
  provName: Map<string, string>
  back: string
  trust?: Trust
  feedback?: Feedback | null
  highlight?: boolean
}) {
  const t = orderTotal(o, kit.price_vnd)
  const stepAt = ORDER_STEPS.indexOf(o.status as (typeof ORDER_STEPS)[number])
  const closed = o.status === 'declined' || o.status === 'withdrawn' || o.status === 'returned'
  const other = role === 'buyer'
    ? { id: kit.seller_id, name: kit.seller?.display_name ?? 'người bán' }
    : { id: o.user_id, name: o.buyer?.display_name ?? 'người mua' }
  return (
    <li className={`card order-card${highlight ? ' highlight' : ''}`} id={`don-${o.id}`}>
      <div className="post-head">
        <div>
          <strong>Đơn #{o.id}</strong> · <Link href={`/kits/${kit.id}`}>{kit.title}</Link>
          <div className="small muted">
            {role === 'seller' ? <>Người mua <UserLink id={o.user_id} name={o.buyer?.display_name} /><TrustBadge t={trust} /></> : <>Người bán <UserLink id={kit.seller_id} name={kit.seller?.display_name} /><TrustBadge t={trust} /></>} · {fmtTime(o.created_at)}
          </div>
        </div>
        <span className={`chip${o.status === 'received' && o.dispute?.status !== 'open' ? ' mint' : closed || o.dispute?.status === 'open' ? ' danger' : ''}`}>{o.dispute?.status === 'open' ? 'Đang khiếu nại' : KIT_REQUEST_STATUS[o.status]}</span>
      </div>

      {!closed && (
        <ol className="order-steps" aria-label="Tiến trình đơn">
          {ORDER_STEPS.map((s, i) => <li key={s} className={i <= stepAt ? 'done' : ''}>{KIT_REQUEST_STATUS[s]}</li>)}
        </ol>
      )}

      <dl className="kv small">
        <dt>Số bộ</dt><dd>{o.quantity} × {formatVnd(Number(o.unit_price_vnd ?? kit.price_vnd))}</dd>
        {o.discount_vnd > 0 && <><dt>Giảm giá</dt><dd>−{formatVnd(o.discount_vnd)} <span className="muted">({o.discount_label})</span></dd></>}
        <dt>Phí gửi</dt><dd>{shipText(t.ship)}</dd>
        <dt>Tổng</dt><dd><strong className="mono">{formatVnd(t.total)}</strong>{t.ship == null && <span className="muted"> + phí gửi</span>}</dd>
        {role === 'seller' && o.affiliate_id && <><dt>Tiếp thị</dt><dd>Hoa hồng {o.commission_pct}%, <Link href="/my/cua-hang#hoa-hong">xem sổ</Link></dd></>}
        {o.payment && <><dt>Thanh toán</dt><dd>{PAY_SHORT[o.payment]}</dd></>}
        {o.address && <><dt>Giao tới</dt><dd>{o.recipient} · {o.phone}<br />{o.address}{o.province && `, ${provName.get(o.province) ?? o.province}`}</dd></>}
        {!o.address && o.contact && <><dt>Liên hệ</dt><dd>{o.contact}</dd></>}
        {o.tracking_code && <><dt>Mã vận đơn</dt><dd className="mono">{o.tracking_code}</dd></>}
      </dl>
      {o.message && <p className="small prewrap m-0"><strong>Ghi chú:</strong> {o.message}</p>}
      {o.seller_reply && <p className="status-card on small m-0 mt-s"><Icon name="chat_bubble_outline" /> <span><strong>Người bán:</strong> {o.seller_reply}</span></p>}

      {role === 'buyer' && (o.status === 'pending' || o.status === 'accepted' || o.status === 'shipped') && (
        <form action={buyerUpdateOrder} className="row-actions mt-s">
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="back" value={back} />
          {o.status === 'pending' && <button className="btn secondary pill small-btn" type="submit" name="status" value="withdrawn">Huỷ đơn</button>}
          {(o.status === 'accepted' || o.status === 'shipped') && <button className="btn pill small-btn" type="submit" name="status" value="received"><Icon name="check_circle" /> Đã nhận hàng</button>}
        </form>
      )}

      {role === 'seller' && (o.status === 'pending' || o.status === 'accepted') && (
        <form action={sellerUpdateOrder} className="stack mt-s">
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="back" value={back} />
          <label className="field"><span className="sr-only">Lời nhắn cho người mua</span>
            <input name="seller_reply" maxLength={500} defaultValue={o.seller_reply ?? ''}
              placeholder={o.payment === 'transfer' ? 'Số tài khoản, nội dung chuyển khoản, ngày gửi…' : 'Ngày gửi, đơn vị vận chuyển…'} />
          </label>
          {o.status === 'accepted' && (
            <label className="field"><span className="sr-only">Mã vận đơn</span><input name="tracking_code" maxLength={80} placeholder="Mã vận đơn (khi đã gửi)" /></label>
          )}
          <div className="row-actions">
            {o.status === 'pending' && <button className="btn pill small-btn" type="submit" name="status" value="accepted">Xác nhận đơn</button>}
            {o.status === 'accepted' && <button className="btn pill small-btn" type="submit" name="status" value="shipped"><Icon name="local_shipping" /> Đã gửi hàng</button>}
            <button className="btn secondary pill small-btn" type="submit" name="status" value="declined">Từ chối</button>
          </div>
        </form>
      )}

      {role === 'seller' && o.status === 'shipped' && (
        <form action={sellerUpdateOrder} className="stack mt-s">
          <input type="hidden" name="id" value={o.id} />
          <input type="hidden" name="back" value={back} />
          <div className="row-actions">
            {o.shipped_at && daysSince(o.shipped_at) >= SELLER_CLOSE_DAYS && <button className="btn pill small-btn" type="submit" name="status" value="received"><Icon name="check_circle" /> Đã giao xong</button>}
            <button className="btn secondary pill small-btn" type="submit" name="status" value="returned">Khách không nhận, hoàn hàng</button>
          </div>
          <p className="small muted m-0">Khách quên bấm nhận thì sau {SELLER_CLOSE_DAYS} ngày bạn đánh dấu giao xong được. Hoàn hàng sẽ huỷ hoa hồng tiếp thị chưa trả của đơn.</p>
        </form>
      )}

      <KitDispute o={o} role={role} back={back} />

      {(stepAt >= 1 || o.status === 'returned') && (
        <FeedbackForm kind="kit" refId={kit.id} toUser={other.id} toName={other.name} back={back} existing={feedback} />
      )}
    </li>
  )
}
