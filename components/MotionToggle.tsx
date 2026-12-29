'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useEn } from './T'

const CHANGED = 'oc:motion'
const subscribe = (fn: () => void) => {
  window.addEventListener(CHANGED, fn)
  return () => window.removeEventListener(CHANGED, fn)
}
const read = () => document.documentElement.dataset.motion === 'on'

/**
 * Nút dừng hoặc chạy hình động. Đoạn mã đầu trang (app/layout.tsx) đặt data-motion trên <html> theo lựa chọn đã lưu,
 * chưa chọn thì theo cài đặt "giảm chuyển động" của máy. `corner`: nút tròn ở góc hình lớn; còn lại là dòng chữ ở chân trang.
 */
export default function MotionToggle({ corner }: { corner?: boolean }) {
  const on = useSyncExternalStore<boolean | null>(subscribe, read, () => null)
  const ref = useRef<HTMLButtonElement>(null)
  const en = useEn()
  const ready = on !== null
  // Trên điện thoại hình lớn nằm dưới màn hình đầu: giữ lại cho tới khi người xem cuộn tới, để họ thấy cảnh rót từ đầu
  useEffect(() => {
    const figure = corner ? ref.current?.parentElement : null
    if (!figure) return
    const seen = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < 0.35) { figure.dataset.cho = ''; return }
      delete figure.dataset.cho
      seen.disconnect()
    }, { threshold: 0.35 })
    seen.observe(figure)
    return () => { seen.disconnect(); delete figure.dataset.cho }
  }, [corner, ready])
  if (!ready) return null
  const label = on ? (en ? 'Pause animation' : 'Dừng hình động') : (en ? 'Play animation' : 'Chạy hình động')
  return (
    <button
      ref={ref}
      type="button"
      className={corner ? 'motion-btn no-print' : 'linkish theme-toggle'}
      aria-label={corner ? label : undefined}
      title={corner ? label : undefined}
      onClick={() => {
        const next = on ? 'off' : 'on'
        document.documentElement.dataset.motion = next
        try { localStorage.setItem('motion', next) } catch { /* trình duyệt chặn lưu thì chỉ áp dụng cho lần xem này */ }
        window.dispatchEvent(new Event(CHANGED))
      }}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">{on ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.6v10.8L13 8z" />}</svg>
      {!corner && <> {label}</>}
    </button>
  )
}
