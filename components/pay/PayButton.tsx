'use client'

import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import PayGate from './PayGate'
import PaySuccess from './PaySuccess'

/** Nút mở cổng VietQR của một đơn đang chờ tiền. Trang phía sau chỉ tải lại khi hộp đóng, để màn hình chúc mừng không bị mất. */
export default function PayButton({ code, amount, holdUntil, title, success, openNow = false, small }: {
  code: string
  amount: number
  holdUntil?: string | null
  title: string
  success: { title: string; text: string; href: string; action: string }
  /** Vừa tạo đơn xong: mở luôn */
  openNow?: boolean
  small?: boolean
}) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [used, setUsed] = useState(false)
  const [paid, setPaid] = useState(false)
  const show = useCallback(() => { setUsed(true); if (!dialog.current?.open) dialog.current?.showModal() }, [])
  useEffect(() => {
    if (!openNow) return
    const t = setTimeout(show, 0)
    return () => clearTimeout(t)
  }, [openNow, show])
  const onPaid = useCallback(() => { setPaid(true); if (!dialog.current?.open) router.refresh() }, [router])
  const close = () => dialog.current?.close()
  return (
    <>
      <button type="button" className={`btn pill${small ? ' small-btn' : ''}`} onClick={show}><Icon name="payments" /> Thanh toán ngay (VietQR)</button>
      <dialog ref={dialog} className="login-dialog pro-dialog pay-box" aria-labelledby={heading} onClose={() => { if (paid) router.refresh() }} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        <div className="login-dialog-in">
          <header><h2 id={heading}>{paid ? 'Thanh toán thành công' : title}</h2><button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button></header>
          {paid ? <PaySuccess title={success.title} text={success.text}><Link className="btn pill" href={success.href} onClick={close}>{success.action}</Link></PaySuccess>
            : used && <PayGate code={code} amount={amount} holdUntil={holdUntil} onPaid={onPaid} />}
        </div>
      </dialog>
    </>
  )
}
