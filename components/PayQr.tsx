'use client'

import { useEffect, useState } from 'react'
import CopyText from './CopyText'
import { formatVnd } from '@/lib/labels'
import { PAYMENT, autoConfirm, transferMemo, vietQrUrl } from '@/lib/payment'

const POLL = 5_000
const POLL_FOR = 20 * 60_000

/** Hỏi định kỳ xem tiền đã về chưa. ask phải giữ nguyên giữa các lần vẽ. */
export function usePaid(waiting: boolean, ask: () => Promise<boolean>, onPaid: () => void) {
  useEffect(() => {
    if (!waiting || !autoConfirm()) return
    let live = true
    const started = Date.now()
    const check = () => { if (document.visibilityState === 'visible') ask().then((paid) => { if (paid && live) { live = false; onPaid() } }, () => {}) }
    const timer = setInterval(() => { if (!live || Date.now() - started > POLL_FOR) clearInterval(timer); else check() }, POLL)
    // Vừa từ ứng dụng ngân hàng quay lại: hỏi ngay
    document.addEventListener('visibilitychange', check)
    return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', check) }
  }, [waiting, ask, onPaid])
}

/** Mã VietQR điền sẵn số tiền và nội dung, kèm thông tin để chuyển tay */
export default function PayQr({ amount, code, holdUntil }: { amount: number; code: string; holdUntil?: string | null }) {
  const [noQr, setNoQr] = useState(false)
  return (
    <>
      {!noQr
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className="pay-qr" src={vietQrUrl(amount, code)} alt={`Mã QR chuyển khoản ${formatVnd(amount)}`} width={240} height={240} onError={() => setNoQr(true)} />
        : <p className="notice m-0">Không tải được mã QR. Bạn chuyển khoản theo thông tin bên dưới.</p>}
      <strong className="pay-sum">{formatVnd(amount)}</strong>
      <dl className="kv pay-kv">
        <dt>Số tài khoản</dt><dd><CopyText text={PAYMENT.accountNo} /></dd>
        {PAYMENT.accountName && <><dt>Chủ tài khoản</dt><dd>{PAYMENT.accountName}</dd></>}
        <dt>Nội dung</dt><dd><CopyText text={transferMemo(code)} /></dd>
        {holdUntil && <><dt>Giữ hàng tới</dt><dd>{new Date(holdUntil).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</dd></>}
      </dl>
      {!noQr && <p className="small muted m-0 kit-phone-tip">Đang dùng điện thoại? Chạm giữ mã QR để lưu ảnh, rồi mở ứng dụng ngân hàng và chọn ảnh đó.</p>}
      {autoConfirm()
        ? <p className="pay-wait small"><span className="pay-dot" aria-hidden="true" /> Đang chờ tiền về, trang tự cập nhật.</p>
        : <p className="small muted m-0">Ban quản trị xác nhận khi nhận được tiền.</p>}
    </>
  )
}
