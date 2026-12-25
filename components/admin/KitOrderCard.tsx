import Link from 'next/link'
import { moveOrder, saveTracking } from '@/app/admin/don-hang/actions'
import Icon from '@/components/Icon'
import ShopKitItems from '@/components/ShopKitItems'
import { PAY_LABEL, holdExpired, orderSize, orderStatus, type KitOrder } from '@/lib/kit-orders'
import { DIFFICULTY, formatVnd, label } from '@/lib/labels'
import { madeGrams, type MadeLine } from '@/lib/made'
import { CARRIERS } from '@/lib/my-orders'
import { showCode } from '@/lib/payment'
import { ConfirmForm } from './ConfirmDialog'

/** lines: công thức chốt lúc đặt của đơn đặt làm, chỉ quản trị viên đọc được */
export type AdminKitOrder = KitOrder & { lines?: MadeLine[] }

const pct = (n: number) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 })

const Tracking = ({ carrier, value }: { carrier?: string | null; value?: string | null }) => (
  <>
    <label className="field"><span>Đơn vị vận chuyển</span>
      <select name="carrier" defaultValue={carrier ?? ''}><option value="">Chọn</option>{CARRIERS.map((c) => <option key={c}>{c}</option>)}</select>
    </label>
    <label className="field"><span>Mã vận đơn</span><input name="tracking_code" maxLength={80} autoComplete="off" defaultValue={value ?? ''} placeholder="Có thể điền sau" /></label>
  </>
)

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
          <Tracking />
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
          <form action={saveTracking} className="promo-form m-0">{key}<Tracking carrier={o.carrier} value={o.tracking_code} /><button className="btn secondary pill" type="submit">Lưu vận đơn</button></form>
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

function MadeFormula({ order: o, lines, open }: { order: KitOrder; lines: MadeLine[]; open: boolean }) {
  return (
    <details open={open}>
      <summary className="small">Công thức cần cân ({lines.length} nguyên liệu, độ khó {label(DIFFICULTY, o.difficulty).toLowerCase()})</summary>
      <div className="table-wrap data-table"><table className="kit-table">
        <thead><tr><th>Nguyên liệu</th><th className="num">Tỷ lệ</th><th className="num">Cân cho cả đơn</th></tr></thead>
        <tbody>
          {[...lines].sort((a, b) => a.position - b.position).map((l) => (
            <tr key={l.position}><td>{l.name_vi}</td><td className="num" data-label="Tỷ lệ">{pct(l.percentage)}%</td><td className="num" data-label="Cân cho cả đơn">{pct(madeGrams(Number(l.percentage), o))} g</td></tr>
          ))}
        </tbody>
      </table></div>
    </details>
  )
}

export default function KitOrderCard({ order: o, province, back, open }: { order: AdminKitOrder; province: string | null; back: string; open: boolean }) {
  return (
    <li id={`don-${o.id}`} className="card order-card">
      <div className="post-head">
        <div>
          <strong>{showCode(o.payment_code)}</strong> · {o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : o.recipe_title}, {orderSize(o).toLowerCase()}
          <div className="small muted">{new Date(o.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {PAY_LABEL[o.payment_method]}</div>
        </div>
        <span className={`chip${o.status === 'COMPLETED' ? ' mint' : o.status === 'CANCELLED' || holdExpired(o) ? ' danger' : ''}`}>{holdExpired(o) ? 'Quá hạn giữ hàng' : orderStatus(o)}</span>
      </div>
      <dl className="kv small">
        <dt>{o.payment_method === 'COD' ? 'Thu khi giao' : 'Tổng tiền'}</dt><dd><strong>{formatVnd(o.total_vnd)}</strong></dd>
        {o.recipient ? <><dt>Giao tới</dt><dd>{o.recipient}, <a href={`tel:${o.phone}`}>{o.phone}</a><br />{o.address}, {province}</dd></> : <><dt>Người mua</dt><dd>Đã xoá tài khoản</dd></>}
        {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
        {(o.carrier || o.tracking_code) && <><dt>Vận chuyển</dt><dd>{[o.carrier, o.tracking_code].filter(Boolean).join(', ')}</dd></>}
        {o.rating && <><dt>Đánh giá</dt><dd>{o.rating}/5 sao{o.review && <>, “{o.review}”</>}</dd></>}
      </dl>
      {o.lines ? <MadeFormula order={o} lines={o.lines} open={open} /> : <details open={open}><summary className="small">{o.items.length} món trong đơn</summary><ShopKitItems order={o} /></details>}
      <Actions order={o} back={back} />
    </li>
  )
}
