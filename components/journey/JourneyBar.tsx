'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Icon from '@/components/Icon'
import { STOPS, type Act, type Journey } from '@/lib/journey'
import JourneyMap from './JourneyMap'

const KEY = 'oc-ban-do'
const EVENT = 'oc-ban-do'
const readMin = () => { try { return localStorage.getItem(KEY) === 'min' } catch { return false } }
const listen = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb) }

/** Thanh đi theo người dùng ở cuối màn hình: đang ở chặng nào, việc tiếp theo là gì, một nút để làm; mở ra là cả bản đồ */
export default function JourneyBar({ journey, onAct, onGo, onSkip, className }: {
  journey: Journey
  onAct?: (a: Act) => void
  onGo?: (step: number) => void
  /** bỏ qua việc không bắt buộc */
  onSkip?: () => void
  className?: string
}) {
  const { task, alt, stops } = journey
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const min = useSyncExternalStore(listen, readMin, () => false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', close)
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('pointerdown', close) }
  }, [open])
  function shrink(v: boolean) {
    try { localStorage.setItem(KEY, v ? 'min' : 'max') } catch { /* chế độ riêng tư: chỉ không nhớ được lựa chọn */ }
    window.dispatchEvent(new Event(EVENT))
    setOpen(false)
  }
  const no = stops.findIndex((s) => s.now) + 1 || STOPS.length
  // Đã ở đúng trang cần làm thì không mời mở lại chính trang đó
  const [target, hash] = (task.href ?? '').split('#')
  const here = !!task.href && !hash && target === path

  if (min) {
    return (
      <div className={`jbar min no-print ${className ?? ''}`}>
        <button type="button" className="btn pill small" onClick={() => shrink(false)}><Icon name="explore" /> Việc tiếp theo</button>
      </div>
    )
  }
  return (
    <div ref={box} className={`jbar no-print ${className ?? ''}`} role="region" aria-label="Việc tiếp theo">
      {open && (
        <div className="jbar-map" id="ban-do">
          <div className="jbar-map-head">
            <strong>Bản đồ tạo công thức</strong>
            <button type="button" className="link-btn small" onClick={() => shrink(true)}>Thu nhỏ thanh này</button>
          </div>
          <JourneyMap stops={stops} onGo={onGo && ((i) => { setOpen(false); onGo(i) })} />
        </div>
      )}
      <button type="button" className="jbar-no" aria-expanded={open} aria-controls="ban-do" onClick={() => setOpen(!open)}>
        <Icon name="explore" /> <span className="mono">{no}/{STOPS.length}</span><span className="sr-only"> Mở bản đồ</span>
      </button>
      <div className="jbar-text" aria-live="polite">
        <strong>{task.text}</strong>
        <span className="jbar-why">{task.why}</span>
      </div>
      <div className="jbar-act">
        {task.soft && onSkip ? <button type="button" className="link-btn small" onClick={onSkip}>Bỏ qua</button> : alt && alt.href !== path && <Link className="small jbar-alt" href={alt.href}>{alt.text}</Link>}
        {task.cta && !here && (task.form
          ? <button type="submit" form={task.form} className="btn pill small">{task.cta}</button>
          : task.act && onAct
          ? <button type="button" className="btn pill small" onClick={() => onAct(task.act!)}>{task.cta}</button>
          : task.href && <Link className="btn pill small" href={task.href}>{task.cta}</Link>)}
      </div>
    </div>
  )
}
