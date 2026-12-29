import Link from '@/components/Link'
import { assignMaker, moveOrder, saveTracking } from '@/app/admin/don-hang/actions'
import Icon from '@/components/Icon'
import GroupNote from '@/components/made/GroupNote'
import MadeFormula from '@/components/made/MadeFormula'
import TrackingFields from '@/components/orders/TrackingFields'
import ShopKitItems from '@/components/ShopKitItems'
import { PAY_LABEL, holdExpired, orderSize, orderStatus, orderTitle, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import type { MadeLine, MadePayout } from '@/lib/made'
import { showCode } from '@/lib/payment'
import { ConfirmForm } from './ConfirmDialog'

/** lines: công thức chốt lúc đặt của đơn đặt làm; payout: phần tiền của nơi làm. Người mua không đọc được cả hai */
export type AdminKitOrder = KitOrder & { lines?: MadeLine[]; payout?: MadePayout | null }
export type MakerName = { id: string; name: string }

/** Nơi làm và phần tiền trả nơi làm; đơn chưa gửi thì giao được cho nơi khác */
function Maker({ order: o, makers, back }: { order: AdminKitOrder; makers: MakerName[]; back: string }) {
  const waiting = o.status === 'PENDING_PAYMENT' || o.status === 'PAID'
  return (
    <>
      <p className="small m-0">Nơi làm: <strong>{o.maker_name ?? 'OpenCosmetic'}</strong>{o.payout && `. ${o.payout.paid_at ? 'Đã trả' : 'Cần trả'} nơi làm ${formatVnd(o.payout.amount_vnd)}${o.payout.paid_at ? '' : ' khi đơn giao xong'}`}</p>
      {waiting && o.payment_method === 'VIETQR' && (o.maker_id || makers.length > 0) && (
        <details><summary className="small">Đổi nơi làm</summary>
          <form action={assignMaker} className="promo-form">
            <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} />
            <label className="field"><span>Giao cho</span><select name="maker" defaultValue={o.maker_id ?? ''}><option value="">OpenCosmetic</option>{makers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <button className="btn secondary pill" type="submit">Giao đơn</button>
          </form>
        </details>
      )}
    </>
  )
}

/** Việc làm được với đơn, theo trạng thái */
function Actions({ order: o, back }: { order: KitOrder; back: string }) {
  if (o.status === 'COMPLETED' || o.status === 'CANCELLED') return null
  const key = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>
  const waitingMoney = o.status === 'PENDING_PAYMENT' && o.payment_method === 'VIETQR'
  const toPack = !waitingMoney && o.status !== 'SHIPPING'
  const refund = o.status === 'PAID' || (o.status === 'SHIPPING' && o.payment_method === 'VIETQR')
  return (
    <div className="kit-acts">
      {toPack && (
        <form action={moveOrder} className="promo-form m-0">
          {key}<input type="hidden" name="status" value="SHIPPING" />
          <TrackingFields />
          <button className="btn pill" type="submit">Đã gửi hàng</button>
          <Link className="btn secondary pill" href={`/admin/don-hang/phieu?id=${o.id}`} target="_blank"><Icon name="assignment" /> {o.kind === 'made' ? 'In phiếu làm' : 'In phiếu đóng gói'}</Link>
        </form>
      )}
      {waitingMoney && (
        <ConfirmForm action={moveOrder} ask={{ title: `Đã nhận ${formatVnd(o.total_vnd)} của đơn ${showCode(o.payment_code)}?`, text: 'Chỉ bấm khi đã thấy khoản tiền đúng nội dung chuyển khoản trong tài khoản ngân hàng. Đơn chuyển sang bước tiếp theo.', yes: 'Đã nhận tiền' }}>
          {key}<input type="hidden" name="status" value="PAID" />
          <button className="btn pill" type="submit">Đã nhận tiền</button>
        </ConfirmForm>
      )}
      {o.status === 'SHIPPING' && (
        <div className="promo-form m-0">
          <form action={saveTracking} className="promo-form m-0">{key}<TrackingFields carrier={o.carrier} value={o.tracking_code} /><button className="btn secondary pill" type="submit">Lưu vận đơn</button></form>
          <form action={moveOrder}>{key}<input type="hidden" name="status" value="COMPLETED" /><button className="btn pill" type="submit">{o.payment_method === 'COD' ? 'Đã giao, đã thu tiền' : 'Đã giao xong'}</button></form>
          <Link className="btn secondary pill" href={`/admin/don-hang/phieu?id=${o.id}`} target="_blank"><Icon name="assignment" /> In lại phiếu</Link>
        </div>
      )}
      <ConfirmForm action={moveOrder} ask={{ title: `Huỷ đơn ${showCode(o.payment_code)}?`, text: `${o.kind === 'made' ? 'Người mua được báo' : 'Hàng được trả về kho và người mua được báo'}.${refund ? ` Bạn cần tự chuyển trả khách ${formatVnd(o.total_vnd)}.` : ''}`, yes: 'Huỷ đơn', danger: true }}>
        {key}<input type="hidden" name="status" value="CANCELLED" />
        <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ đơn</button>
      </ConfirmForm>
    </div>
  )
}

export default function KitOrderCard({ order: o, province, back, open, makers }: { order: AdminKitOrder; province: string | null; back: string; open: boolean; makers: MakerName[] }) {
  return (
    <li id={`don-${o.id}`} className="card order-card">
      <div className="post-head">
        <div>
          <strong>{showCode(o.payment_code)}</strong> · {o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : orderTitle(o)}, {orderSize(o).toLowerCase()}
          <div className="small muted">{new Date(o.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {PAY_LABEL[o.payment_method]}</div>
        </div>
        <span className={`chip${o.status === 'COMPLETED' ? ' mint' : o.status === 'CANCELLED' || holdExpired(o) ? ' danger' : ''}`}>{holdExpired(o) ? (o.kind === 'made' ? 'Quá hạn trả tiền' : 'Quá hạn giữ hàng') : orderStatus(o)}</span>
      </div>
      <dl className="kv small">
        <dt>{o.payment_method === 'COD' ? 'Thu khi giao' : 'Tổng tiền'}</dt><dd><strong>{formatVnd(o.total_vnd)}</strong></dd>
        {o.recipient ? <><dt>Giao tới</dt><dd>{o.recipient}, <a href={`tel:${o.phone}`}>{o.phone}</a><br />{o.address}, {province}</dd></> : <><dt>Người mua</dt><dd>Đã xoá tài khoản</dd></>}
        {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
        {(o.carrier || o.tracking_code) && <><dt>Vận chuyển</dt><dd>{[o.carrier, o.tracking_code].filter(Boolean).join(', ')}</dd></>}
        {o.rating && <><dt>Đánh giá</dt><dd>{o.rating}/5 sao{o.review && <>, “{o.review}”</>}</dd></>}
      </dl>
      {o.kind === 'made' && <Maker order={o} makers={makers} back={back} />}
      <GroupNote group={o.group} waiting={o.status === 'PENDING_PAYMENT' || o.status === 'PAID'} slip={`/admin/don-hang/phieu?dot=${o.group?.id}`} />
      {o.lines ? <MadeFormula order={o} lines={o.lines} open={open} /> : <details open={open}><summary className="small">{o.items.length} món trong đơn</summary><ShopKitItems order={o} /></details>}
      <Actions order={o} back={back} />
    </li>
  )
}
