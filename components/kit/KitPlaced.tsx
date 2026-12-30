'use client'

import Link from '@/components/Link'
import { useCallback, useState } from 'react'
import type { PlacedOrder } from '@/app/kits/shop-actions'
import CopyText from '@/components/CopyText'
import Icon from '@/components/Icon'
import PayGate from '@/components/pay/PayGate'
import PaySuccess from '@/components/pay/PaySuccess'
import { formatVnd } from '@/lib/labels'
import { showCode } from '@/lib/payment'

/** Đơn vừa đặt: mã đơn, cổng VietQR và màn hình đã nhận tiền */
export default function KitPlaced({ order: o, made = false }: { order: PlacedOrder; /** đơn đặt làm */ made?: boolean }) {
  const [paid, setPaid] = useState(false)
  const onPaid = useCallback(() => setPaid(true), [])
  const qr = o.payment_method === 'VIETQR'
  const open = <Link className="btn block" href={`/cua-toi/don-hang/${o.id}`}>{made ? 'Xem đơn đặt làm' : 'Xem chi tiết đơn Bộ Kit'}</Link>
  if (paid)
    return <div className="kit-builder-body kit-done"><PaySuccess title="Đã nhận tiền, cảm ơn bạn!" text={`OpenCosmetic đã nhận ${formatVnd(o.total_vnd)} cho đơn ${showCode(o.payment_code)}, ${made ? 'sẽ làm sản phẩm' : 'sẽ đóng gói'} và báo khi gửi hàng.`}>{open}</PaySuccess></div>
  return (
    <>
      <div className="kit-builder-body kit-done">
        <p className="m-0" role="status"><Icon name="check_circle" /> <strong>{!qr ? 'Đã đặt hàng' : made ? 'Đã tạo đơn, chuyển khoản xong là bắt đầu làm' : 'Đã giữ hàng cho bạn'}</strong></p>
        {qr ? <PayGate code={o.payment_code} amount={o.total_vnd} holdUntil={o.hold_until} onPaid={onPaid} /> : (
          <>
            <div><span className="small muted">Mã đơn hàng</span><div className="kit-code"><CopyText text={showCode(o.payment_code)} /></div></div>
            <p className="m-0">Bạn trả <strong>{formatVnd(o.total_vnd)}</strong> khi nhận hàng. OpenCosmetic sẽ báo khi gửi hàng.</p>
          </>
        )}
      </div>
      <footer className="kit-foot">{open}</footer>
    </>
  )
}
