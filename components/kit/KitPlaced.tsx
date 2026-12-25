'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import { kitOrderStatus, type PlacedOrder } from '@/app/kits/shop-actions'
import CopyText from '@/components/CopyText'
import Icon from '@/components/Icon'
import PayQr, { usePaid } from '@/components/PayQr'
import { formatVnd } from '@/lib/labels'

/** Đơn vừa đặt: mã đơn, mã VietQR và trạng thái tiền về */
export default function KitPlaced({ order: o }: { order: PlacedOrder }) {
  const [paid, setPaid] = useState(false)
  const qr = o.payment_method === 'VIETQR'
  const ask = useCallback(() => kitOrderStatus(o.id).then((s) => s === 'PAID' || s === 'SHIPPING' || s === 'COMPLETED'), [o.id])
  usePaid(qr && !paid, ask, useCallback(() => setPaid(true), []))
  return (
    <>
      <div className="kit-builder-body kit-done">
        <p className="m-0" role="status"><Icon name="check_circle" /> <strong>{paid ? 'Đã nhận tiền' : qr ? 'Đã giữ hàng cho bạn' : 'Đã đặt hàng'}</strong></p>
        <div><span className="small muted">Mã đơn hàng</span><div className="kit-code"><CopyText text={o.payment_code} /></div></div>
        {!qr ? <p className="m-0">Bạn trả <strong>{formatVnd(o.total_vnd)}</strong> khi nhận hàng. Chúng tôi sẽ báo khi gửi hàng.</p>
          : paid ? <p className="m-0">Chúng tôi đã nhận {formatVnd(o.total_vnd)}, sẽ đóng gói và báo khi gửi hàng.</p>
            : <PayQr amount={o.total_vnd} code={o.payment_code} holdUntil={o.hold_until} />}
      </div>
      <footer className="kit-foot"><Link className="btn pill block" href={`/my/orders/${o.id}`}>Xem đơn hàng</Link></footer>
    </>
  )
}
