'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PayState } from '@/lib/payment'

const POLL = 4_000
/** Thời gian trang tự kiểm tra mỗi lượt. Hết giờ thì ngừng hỏi, đơn và mã QR vẫn dùng được. */
export const WATCH_MS = 15 * 60_000

/** Hỏi máy chủ mỗi 4 giây xem tiền của một đơn đã về chưa, trong 15 phút */
export function usePayment(code: string, onPaid: () => void) {
  const [info, setInfo] = useState<PayState | null>(null)
  const [until, setUntil] = useState(() => Date.now() + WATCH_MS)
  const [now, setNow] = useState(() => Date.now())
  const [offline, setOffline] = useState(false)
  const busy = useRef(false)
  const over = now >= until
  const done = info != null && info.state !== 'waiting'

  const check = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    try {
      const r = await fetch(`/api/payments/status?ma=${encodeURIComponent(code)}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
      if (r.ok) setInfo((await r.json()) as PayState)
      setOffline(!r.ok)
    } catch {
      setOffline(true)
    }
    busy.current = false
  }, [code])

  useEffect(() => {
    if (done || over) return
    const first = setTimeout(check, 0)
    const poll = setInterval(() => { if (document.visibilityState === 'visible') void check() }, POLL)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    // Vừa từ ứng dụng ngân hàng quay lại: hỏi ngay, đồng hồ cũng chạy đúng lại
    const back = () => { if (document.visibilityState === 'visible') { setNow(Date.now()); void check() } }
    document.addEventListener('visibilitychange', back)
    return () => { clearTimeout(first); clearInterval(poll); clearInterval(tick); document.removeEventListener('visibilitychange', back) }
  }, [check, done, over])

  const paid = info?.state === 'paid'
  useEffect(() => { if (paid) onPaid() }, [paid, onPaid])

  const again = () => { const t = Date.now(); setNow(t); setUntil(t + WATCH_MS) }
  return { info, left: Math.max(0, until - now), over, offline, check, again }
}
