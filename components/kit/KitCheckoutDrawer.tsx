'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { kitOrderStatus, loadCheckout, placeKitOrder, type CheckoutInfo, type KitOrderInput, type PlacedOrder, type Result } from '@/app/kits/shop-actions'
import CopyText from '@/components/CopyText'
import Icon from '@/components/Icon'
import { PAY_LABEL, type KitOrder, type KitSums } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { PAYMENT, autoConfirm, paymentConfigured, transferMemo, vietQrUrl } from '@/lib/payment'

type Pay = KitOrder['payment_method']
/** Chưa cấu hình tài khoản nhận tiền thì chỉ nhận COD */
export const PAYS: Pay[] = paymentConfigured() ? ['VIETQR', 'COD'] : ['COD']
const POLL = 5_000
const POLL_FOR = 20 * 60_000

/** Form giao hàng và thanh toán, trượt từ dưới lên trên điện thoại. Đặt xong thì hiện mã đơn và mã QR ngay tại đây. */
export default function KitCheckoutDrawer({ title, items, sums: totals, order, loading, onStale, onClose }: {
  title: string
  /** tên các món đang chọn */
  items: string[]
  /** tổng tiền theo từng cách trả: trả trước bằng VietQR được giảm phí gửi */
  sums: Record<Pay, KitSums>
  order: Pick<KitOrderInput, 'source' | 'grams' | 'equipment' | 'exclude'>
  /** đang tính lại giá */
  loading: boolean
  /** đặt lỗi, có thể vì hết hàng hoặc đổi giá: tính lại báo giá */
  onStale: () => void
  /** done: đã đặt được đơn */
  onClose: (done: boolean) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [info, setInfo] = useState<Result<CheckoutInfo> | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<{ text: string; lost?: boolean } | null>(null)
  const [placed, setPlaced] = useState<PlacedOrder | null>(null)
  const [chosen, setChosen] = useState<Pay | null>(null)
  const last = info?.ok ? info.data.last.payment : null
  const pay = chosen ?? PAYS.find((p) => p === last) ?? PAYS[0]
  const sums = totals[pay]
  const saved = totals.COD.total - totals.VIETQR.total
  // Báo giá có thể đổi khi form đang mở (hết hàng, đổi giá). Người mua phải thấy và đồng ý trước, không lặng lẽ đặt hộp thiếu món.
  const [agreed, setAgreed] = useState({ items, totals })
  const gone = agreed.items.filter((n) => !items.includes(n))
  const changed = gone.length > 0 || PAYS.some((p) => agreed.totals[p].total !== totals[p].total)

  const load = useCallback(() => loadCheckout().catch((): Result<CheckoutInfo> => ({ ok: false, error: 'Mất kết nối. Hãy kiểm tra mạng rồi thử lại' })).then(setInfo), [])
  useEffect(() => { dialog.current?.showModal(); void load() }, [load])
  const close = () => { if (!sending) dialog.current?.close() }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    // Gửi bằng tay thay vì <form action> để khi lỗi, mọi ô vẫn giữ nguyên chữ vừa gõ
    e.preventDefault()
    if (sending || changed) return
    const form = new FormData(e.currentTarget)
    const text = (k: string) => String(form.get(k) ?? '').trim()
    setSending(true)
    setError(null)
    try {
      const r = await placeKitOrder({ ...order, total: sums.total, payment: pay, recipient: text('recipient'), phone: text('phone'), province: text('province'), address: text('address'), note: text('note') })
      if (r.ok) setPlaced(r.data)
      else { setError({ text: r.error }); onStale() }
    } catch {
      setError({ text: 'Mất kết nối khi đang gửi, nên chưa rõ đơn đã được tạo chưa', lost: true })
    }
    setSending(false)
  }

  return (
    <dialog ref={dialog} className="lib-drawer kit-drawer" aria-labelledby="kit-dat" onCancel={(e) => { if (sending) e.preventDefault() }}
      onClose={(e) => { e.stopPropagation(); onClose(placed != null) }} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget && !placed) close() }}>
      {placed ? <Confirmation order={placed} onClose={close} /> : (
        <form className="lib-drawer-in" onSubmit={submit}>
          <header><h2 id="kit-dat">Đặt bộ kit</h2><button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button></header>
          <div className="lib-drawer-body">
            {!info ? <div className="kit-skeleton" role="status"><span className="sr-only">Đang tải</span>{[0, 1, 2, 3].map((n) => <span key={n} aria-hidden="true" />)}</div>
              : !info.ok ? <div className="notice" role="alert"><p className="m-0">{info.error}.</p><button type="button" className="btn secondary pill small-btn mt-s" onClick={() => { setInfo(null); void load() }}>Thử lại</button></div>
                : <Fields info={info.data} pay={pay} onPay={setChosen} saved={saved} />}
            <dl className="kv small">
              <dt>{title}, {items.length} món</dt><dd>{formatVnd(sums.goods)}</dd>
              <dt>Phí gửi</dt><dd>{sums.ship ? formatVnd(sums.ship) : 'Miễn phí'}</dd>
              <dt><strong>Tổng cộng</strong></dt><dd><strong>{formatVnd(sums.total)}</strong></dd>
            </dl>
          </div>
          <footer className="kit-drawer-foot">
            {/* Nằm ngay trên nút để luôn thấy, dù form đang cuộn ở đâu */}
            {changed && !loading && (
              <p className="notice small m-0" role="alert">{gone.length > 0 ? `Vừa hết hàng: ${gone.join(', ')}. ` : 'Giá vừa thay đổi. '}{items.length > 0 ? `Tổng tiền mới là ${formatVnd(sums.total)}.` : 'Không còn món nào để đặt.'}</p>
            )}
            {error && !changed && <p className="error m-0" role="alert">{error.text}.{error.lost && <> Hãy xem <Link href="/my/orders">Đơn bộ kit</Link> trước khi đặt lại.</>}</p>}
            {changed && !loading ? (
              <button key="xem" type="button" className="btn pill" disabled={!items.length} onClick={() => { setError(null); setAgreed({ items, totals }) }}>{items.length ? 'Đồng ý với thay đổi' : 'Đã hết hàng'}</button>
            ) : <button key="dat" type="submit" className="btn pill" disabled={sending || loading || !info?.ok || !items.length}>{sending ? 'Đang đặt…' : loading ? 'Đang tính lại giá…' : `Đặt hàng, ${formatVnd(sums.total)}`}</button>}
          </footer>
        </form>
      )}
    </dialog>
  )
}

function Fields({ info: { provinces, last }, pay, onPay, saved }: { info: CheckoutInfo; pay: Pay; onPay: (p: Pay) => void; saved: number }) {
  return (
    <>
      <label className="field"><span>Họ tên người nhận</span><input name="recipient" required minLength={2} maxLength={80} autoComplete="name" defaultValue={last.recipient} /></label>
      <label className="field"><span>Số điện thoại</span><input name="phone" type="tel" required maxLength={20} autoComplete="tel" pattern="[+]?[0-9 .\-]{9,20}" title="Số điện thoại Việt Nam, ví dụ 0912 345 678" defaultValue={last.phone} /></label>
      <label className="field"><span>Tỉnh, thành phố</span>
        <select name="province" required defaultValue={last.province}>
          <option value="" disabled>Chọn</option>
          {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
        </select>
      </label>
      <label className="field"><span>Địa chỉ chi tiết</span><input name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Số nhà, đường, phường hoặc xã" defaultValue={last.address} /></label>
      <label className="field"><span>Ghi chú <span className="muted">(không bắt buộc)</span></span><input name="note" maxLength={500} placeholder="Giờ nhận hàng" /></label>
      <fieldset className="kit-pays">
        <legend>Thanh toán</legend>
        {PAYS.map((p) => <label key={p}><input type="radio" name="payment" value={p} checked={p === pay} onChange={() => onPay(p)} /><span>{PAY_LABEL[p]}{p === 'VIETQR' && saved > 0 && <span className="small kit-save">Giảm {formatVnd(saved)} phí gửi</span>}</span></label>)}
      </fieldset>
    </>
  )
}

function Confirmation({ order: o, onClose }: { order: PlacedOrder; onClose: () => void }) {
  const [paid, setPaid] = useState(false)
  const [noQr, setNoQr] = useState(false)
  const qr = o.payment_method === 'VIETQR'
  const wait = qr && !paid && autoConfirm()
  useEffect(() => {
    if (!wait) return
    const started = Date.now()
    const ask = () => { if (document.visibilityState === 'visible') kitOrderStatus(o.id).then((s) => { if (s === 'PAID' || s === 'SHIPPING' || s === 'COMPLETED') setPaid(true) }, () => {}) }
    const timer = setInterval(() => { if (Date.now() - started > POLL_FOR) clearInterval(timer); else ask() }, POLL)
    // Vừa từ ứng dụng ngân hàng quay lại: hỏi ngay
    document.addEventListener('visibilitychange', ask)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', ask) }
  }, [wait, o.id])

  return (
    <div className="lib-drawer-in">
      <header><h2 id="kit-dat">{paid ? 'Đã nhận tiền' : qr ? 'Đã giữ hàng cho bạn' : 'Đã đặt hàng'}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng"><Icon name="close" /></button></header>
      <div className="lib-drawer-body kit-done">
        <p className="m-0" role="status"><Icon name="check_circle" /> Mã đơn hàng</p>
        <div className="kit-code"><CopyText text={o.payment_code} /></div>
        {!qr ? <p className="m-0">Bạn trả <strong>{formatVnd(o.total_vnd)}</strong> khi nhận hàng. Chúng tôi sẽ báo khi gửi hàng.</p>
          : paid ? <p className="m-0">Chúng tôi đã nhận {formatVnd(o.total_vnd)}, sẽ đóng gói và báo khi gửi hàng.</p> : (
            <>
              {!noQr
                // eslint-disable-next-line @next/next/no-img-element
                ? <img className="pay-qr" src={vietQrUrl(o.total_vnd, o.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(o.total_vnd)}`} width={240} height={240} onError={() => setNoQr(true)} />
                : <p className="notice m-0">Không tải được mã QR. Bạn chuyển khoản theo thông tin bên dưới.</p>}
              <strong className="pay-sum">{formatVnd(o.total_vnd)}</strong>
              <dl className="kv pay-kv">
                <dt>Số tài khoản</dt><dd><CopyText text={PAYMENT.accountNo} /></dd>
                {PAYMENT.accountName && <><dt>Chủ tài khoản</dt><dd>{PAYMENT.accountName}</dd></>}
                <dt>Nội dung</dt><dd><CopyText text={transferMemo(o.payment_code)} /></dd>
                {o.hold_until && <><dt>Giữ hàng tới</dt><dd>{new Date(o.hold_until).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</dd></>}
              </dl>
              {!noQr && <p className="small muted m-0 kit-phone-tip">Đang dùng điện thoại? Chạm giữ mã QR để lưu ảnh, rồi mở ứng dụng ngân hàng và chọn ảnh đó.</p>}
              {wait ? <p className="pay-wait small"><span className="pay-dot" aria-hidden="true" /> Đang chờ tiền về, trang tự cập nhật.</p> : <p className="small muted m-0">Ban quản trị xác nhận khi nhận được tiền.</p>}
            </>
          )}
      </div>
      <footer><Link className="btn pill" href={`/my/orders/${o.id}`}>Xem đơn hàng</Link></footer>
    </div>
  )
}
