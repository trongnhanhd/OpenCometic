'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'

export type WatchedOrder = { id: string; state: 'pending' | 'paid' | 'other' }

/** Chưa nối được Realtime thì hỏi lại mỗi 5 giây; đã nối thì chỉ hỏi dự phòng mỗi 30 giây. Dừng hỏi sau 20 phút. */
const POLL = 5_000
const POLL_LIVE = 30_000
const POLL_FOR = 20 * 60_000

/**
 * Chờ tiền về cho các đơn đang mở. Supabase Realtime báo đơn vừa đổi thì tải lại dữ liệu trang; việc đơn đã trả hay chưa
 * luôn lấy từ dữ liệu máy chủ vừa dựng, không tin nội dung tin nhắn. Nhờ vậy Realtime lỗi thì trang chỉ chậm hơn vài giây.
 *
 * popup: hộp mã QR tự mở khi popupFor là đơn đang chờ, tự đóng khi đơn đó đã trả hoặc đã huỷ.
 */
export default function PaymentWatcher({ table, orders, done, popupFor, popup }: {
  table: 'premium_orders' | 'custom_requests' | 'kit_orders'
  orders: WatchedOrder[]
  /** Câu báo khi tiền đã về */
  done: string
  popupFor?: string
  popup?: ReactNode
}) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const waiting = orders.filter((o) => o.state === 'pending').map((o) => o.id).sort().join(',')

  // Đơn đã thấy ở trạng thái chờ trong lần mở trang này: chỉ những đơn đó khi trả xong mới báo thành công
  const [seen, setSeen] = useState(waiting)
  const added = waiting.split(',').filter((id) => id && !seen.includes(id))
  if (added.length) setSeen([seen, ...added].filter(Boolean).join(','))
  const paid = orders.some((o) => o.state === 'paid' && seen.includes(o.id))

  useEffect(() => {
    if (!waiting) return
    const started = Date.now()
    let last = started
    let live = false
    let stop = false
    let leave = () => {}
    const refresh = () => { last = Date.now(); router.refresh() }

    const timer = setInterval(() => {
      if (Date.now() - started > POLL_FOR) return clearInterval(timer)
      if (document.visibilityState === 'visible' && Date.now() - last >= (live ? POLL_LIVE : POLL)) refresh()
    }, POLL)
    // Trên điện thoại, người mua sang ứng dụng ngân hàng rồi quay lại: xem lại ngay
    const onBack = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', onBack)

    const listen = async () => {
      const { createBrowserClient } = await import('@supabase/ssr')
      const db = createBrowserClient(SUPABASE_URL, SUPABASE_KEY)
      // Nghe bằng phiên của người mua, để RLS chỉ gửi đơn của chính họ
      await db.realtime.setAuth()
      if (stop) return
      const channel = db.channel(`don-${table}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table, filter: `id=in.(${waiting})` }, refresh)
        .subscribe((status) => { live = status === 'SUBSCRIBED' })
      leave = () => { void db.removeChannel(channel) }
    }
    listen().catch((e) => console.warn('Realtime', e))

    return () => {
      stop = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onBack)
      leave()
    }
  }, [router, table, waiting])

  const open = Boolean(popup && popupFor && waiting.includes(popupFor))
  useEffect(() => {
    const d = dialog.current
    if (!open || !d) return
    if (!d.open) d.showModal()
    return () => d.close()
  }, [open, popupFor])

  // Phần mã QR vừa biến mất làm trang ngắn lại, đưa câu báo vào giữa màn hình
  useEffect(() => { if (paid) note.current?.scrollIntoView({ block: 'center' }) }, [paid])

  return (
    <>
      <div ref={note} role="status" className="pay-note">
        {paid && <p className="status-card on"><Icon name="check_circle" /><strong>{done}</strong></p>}
      </div>
      {popup && (
        <dialog ref={dialog} className="pay-dialog" aria-label="Quét mã để thanh toán" onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}>
          <div className="pay-dialog-in">
            <button type="button" className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Đóng"><Icon name="close" /></button>
            {popup}
            <p className="pay-wait small"><span className="pay-dot" aria-hidden="true" /> Đang chờ tiền về, hộp sẽ tự đóng.</p>
          </div>
        </dialog>
      )}
    </>
  )
}
