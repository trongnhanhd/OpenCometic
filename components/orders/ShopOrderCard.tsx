import Link from '@/components/Link'
import { cancelKitOrder, receiveKitOrder } from '@/app/cua-toi/don-hang/shop-actions'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Icon from '@/components/Icon'
import RefundBox from '@/components/refund/RefundBox'
import PayButton from '@/components/pay/PayButton'
import { fmtTime } from '@/lib/forum'
import { holdExpired, orderSize, orderStatus, orderTitle, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { shopGroup } from '@/lib/my-orders'
import { showCode } from '@/lib/payment'
import type { Refund } from '@/lib/refunds'
import OrderFrame from './OrderFrame'
import RateKit from './RateKit'

/** Việc người mua làm được với đơn, dùng cho thẻ đơn và trang chi tiết */
export function ShopOrderActions({ order: o, back, refund }: { order: KitOrder; back: string; refund?: Refund }) {
  const group = shopGroup(o)
  const key = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>
  const cancel = o.status === 'PENDING_PAYMENT' && (
    <ConfirmForm action={cancelKitOrder} ask={{ title: `Huỷ đơn ${showCode(o.payment_code)}?`, text: group === 'cho-tra' ? 'Nếu bạn đã chuyển khoản, đừng huỷ. Hãy gửi ảnh biên lai trong hộp thanh toán.' : o.kind === 'made' ? 'OpenCosmetic sẽ không làm sản phẩm này nữa.' : 'Hàng sẽ được trả về kho.', yes: 'Huỷ đơn', danger: true }}>
      {key}<button className="btn secondary danger small" type="submit">Huỷ đơn</button>
    </ConfirmForm>
  )
  if (group === 'huy') return <>{o.cancel_reason && <p className="small m-0"><strong>Lý do huỷ:</strong> {o.cancel_reason}</p>}<RefundBox refund={refund} /></>
  return (
    <>
      {group === 'cho-tra' && holdExpired(o) && <p className="notice small m-0">{o.kind === 'made' ? 'Đơn đã quá hạn trả tiền và sắp tự huỷ. Chưa chuyển khoản thì đừng chuyển nữa; đã chuyển thì mở hộp thanh toán để gửi biên lai.' : 'Đơn đã quá hạn giữ hàng nên có thể hết món. Chưa chuyển khoản thì bạn hãy huỷ và đặt lại; đã chuyển thì mở hộp thanh toán để gửi biên lai.'}</p>}
      {group === 'cho-tra' && o.group && o.hold_until && !holdExpired(o) && <p className="small m-0">{o.group.people > 1 ? `Đợt đặt chung đã khoá với ${o.group.people} người.` : 'Đợt đã khoá mà chưa có ai đặt cùng, nên giá như đặt riêng. Bạn huỷ được nếu không muốn nữa.'} Trả trước {fmtTime(o.hold_until)}, quá hạn thì đơn tự huỷ.</p>}
      <div className="row-actions">
        {group === 'cho-tra' && (
          <PayButton small code={o.payment_code} amount={o.total_vnd} holdUntil={holdExpired(o) ? null : o.hold_until} title={`Thanh toán đơn ${showCode(o.payment_code)}`}
            success={{ title: 'Đã nhận tiền, cảm ơn bạn!', text: `${o.maker_name ?? 'OpenCosmetic'} sẽ ${o.kind === 'made' ? 'làm sản phẩm' : 'đóng gói'} và bạn được báo khi gửi hàng.`, href: `/cua-toi/don-hang/${o.id}`, action: 'Xem chi tiết đơn' }} />
        )}
        {group === 'dang-giao' && (
          <ConfirmForm action={receiveKitOrder} ask={{ title: 'Bạn đã nhận được hàng?', text: 'Đơn sẽ chuyển sang Hoàn thành. Chưa nhận được hoặc thiếu món thì đừng bấm, hãy báo ban quản trị kèm mã đơn.', yes: 'Đã nhận được hàng' }}>
            {key}<button className="btn small" type="submit"><Icon name="check_circle" /> Đã nhận được hàng</button>
          </ConfirmForm>
        )}
        {group === 'xong' && o.kind === 'kit' && o.recipe && <Link className="btn small" href={`/recipes/${o.recipe.slug}/make?batch=${Number(o.batch_size_gram)}`}><Icon name="science" /> Vào chế độ pha chế từng bước</Link>}
        {cancel}
      </div>
      {group === 'xong' && <RateKit id={o.id} rating={o.rating} review={o.review} back={back} />}
    </>
  )
}

/** Đơn bộ kit hoặc đặt làm của OpenCosmetic, trong danh sách của người mua */
export default function ShopOrderCard({ order: o, back, refund }: { order: KitOrder; back: string; refund?: Refund }) {
  return (
    <OrderFrame id={`don-${o.id}`} code={showCode(o.payment_code)} sub={<>{fmtTime(o.created_at)} · <Link href={`/cua-toi/don-hang/${o.id}`}>Chi tiết đơn</Link></>}
      title={o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : orderTitle(o)} size={o.kind === 'made' ? `${o.group && o.group.people > 1 ? 'Đặt chung' : 'Đặt làm'} ${orderSize(o)}${o.maker_name ? `, ${o.maker_name} làm` : ''}` : orderSize(o)} total={formatVnd(o.total_vnd)}
      totalNote={o.payment_method === 'COD' && shopGroup(o) !== 'xong' ? 'trả khi nhận' : undefined} group={shopGroup(o)} status={orderStatus(o)} carrier={o.carrier} tracking={o.tracking_code}>
      <ShopOrderActions order={o} back={`${back}#don-${o.id}`} refund={refund} />
    </OrderFrame>
  )
}
