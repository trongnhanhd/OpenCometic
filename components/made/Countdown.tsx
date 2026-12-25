'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

const tick = (on: () => void) => { const id = window.setInterval(on, 1000); return () => window.clearInterval(id) }
const now = () => Math.floor(Date.now() / 1000)
const two = (n: number) => String(n).padStart(2, '0')

/** Đồng hồ đếm ngược tới một mốc giờ. Máy chủ vẽ ra giờ khoá, trình duyệt thay bằng số giây còn lại. */
export default function Countdown({ until, onEnd }: { until: string; onEnd?: () => void }) {
  const end = Math.ceil(Date.parse(until) / 1000)
  const at = useSyncExternalStore<number | null>(tick, now, () => null)
  const left = at == null ? null : Math.max(0, end - at)
  // Đồng hồ máy khách có thể chạy nhanh hơn máy chủ vài giây: gọi lại sau mỗi 5 giây, nhiều nhất 6 lần
  const calls = useRef({ times: 0, at: 0 })
  useEffect(() => {
    const c = calls.current
    if (at == null || at < end || c.times >= 6 || at - c.at < 5) return
    calls.current = { times: c.times + 1, at }
    onEnd?.()
  }, [at, end, onEnd])
  if (left == null) return <time className="countdown" dateTime={until}>{new Date(until).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' })}</time>
  const days = Math.floor(left / 86400)
  return <time className="countdown" dateTime={until} role="timer">{left === 0 ? 'Đang khoá đơn…' : `${days ? `${days} ngày ` : ''}${two(Math.floor(left / 3600) % 24)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`}</time>
}
