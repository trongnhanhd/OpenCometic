'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import Icon from '@/components/Icon'
import { STOPS, type Act, type Journey } from '@/lib/journey'
import JourneyMap, { TaskButton } from './JourneyMap'

const KEY = 'oc-ban-do'
const EVENT = 'oc-ban-do'
const readMin = () => { try { return localStorage.getItem(KEY) === 'min' } catch { return false } }
const listen = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb) }

/** Thanh đi theo người dùng ở cuối màn hình: đang ở chặng nào, việc tiếp theo là gì, một nút để làm; mở ra là cả bản đồ */
export default function JourneyBar({ journey, onAct, onGo, onSkip, className, name, pill = false }: {
  journey: Journey
  /** tên công thức, ở trang không thuộc công thức đó */
  name?: string
  /** chỉ một nút nhỏ mở bản đồ */
  pill?: boolean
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
  const mapId = useId()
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
  const map = open && (
    <div className="jbar-map" id={mapId}>
      <div className="jbar-map-head">
        <strong>{name ?? 'Bản đồ tạo công thức'}</strong>
        {!pill && <button type="button" className="link-btn small" onClick={() => shrink(true)}>Thu nhỏ thanh này</button>}
      </div>
      <JourneyMap stops={stops} openNow onGo={onGo && ((i) => { setOpen(false); onGo(i) })} onAct={onAct} onDone={() => setOpen(false)} />
    </div>
  )

  if (pill) {
    return (
      <div ref={box} className={`jbar min no-print ${className ?? ''}`}>
        {map}
        <button type="button" className="btn pill small" aria-expanded={open} aria-controls={mapId} onClick={() => setOpen(!open)}><Icon name="explore" /> Bản đồ</button>
      </div>
    )
  }
  if (min) {
    return (
      <div className={`jbar min no-print ${className ?? ''}`}>
        <button type="button" className="btn pill small" onClick={() => shrink(false)}><Icon name="explore" /> Việc tiếp theo</button>
      </div>
    )
  }
  return (
    <div ref={box} className={`jbar no-print ${className ?? ''}`} role="region" aria-label="Việc tiếp theo">
      {map}
      <button type="button" className="jbar-no" aria-expanded={open} aria-controls={mapId} onClick={() => setOpen(!open)}>
        <Icon name="explore" /> <span className="mono">{no}/{STOPS.length}</span><span className="sr-only"> Mở bản đồ</span>
      </button>
      <div className="jbar-text" aria-live="polite">
        {name && <span className="jbar-name">{name}</span>}
        <strong>{task.text}</strong>
        <span className="jbar-why">{task.why}</span>
      </div>
      <div className="jbar-act">
        {task.soft && onSkip ? <button type="button" className="link-btn small" onClick={onSkip}>Bỏ qua</button> : alt && alt.href !== path && <Link className="small jbar-alt" href={alt.href}>{alt.text}</Link>}
        <TaskButton task={task} onAct={onAct} />
      </div>
    </div>
  )
}
