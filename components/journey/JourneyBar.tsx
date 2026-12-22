'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import { EDITOR_STOPS, STOPS, type Act, type Journey, type Stop, type StopKey, type Task } from '@/lib/journey'

const ICONS: Record<StopKey, IconName> = {
  brief: 'assignment', formula: 'science', steps: 'blender', cost: 'payments', check: 'visibility',
  review: 'verified', make: 'handyman', watch: 'monitoring', dossier: 'menu_book',
}
const stateText = (s: Stop, optional?: boolean) => (s.now ? 'chặng đang làm' : s.wait ? s.wait.toLowerCase() : s.left ? `còn ${s.left} việc` : s.done ? 'xong' : optional ? 'không bắt buộc' : 'chưa làm')

/** Nút làm một việc của bản đồ: gửi biểu mẫu trong trang, làm ngay trong trình soạn, hoặc mở trang cần tới. Đang ở đúng trang đó thì không có nút. */
function TaskButton({ task, onAct, onDone }: { task: Task; onAct?: (a: Act) => void; onDone: () => void }) {
  const path = usePathname()
  if (!task.cta) return null
  if (task.form) return <button type="submit" form={task.form} className="btn pill small" onClick={onDone}>{task.cta}</button>
  if (task.act) return onAct ? <button type="button" className="btn pill small" onClick={() => { onDone(); onAct(task.act!) }}>{task.cta}</button> : null
  const [target, hash] = (task.href ?? '').split('#')
  if (!task.href || (!hash && target === path)) return null
  return <Link className="btn pill small" href={task.href} onClick={onDone}>{task.cta}</Link>
}

/**
 * Bản đồ 9 chặng: cột biểu tượng luôn nằm ở mép trái trang; trên màn hình nhỏ là một hàng ngang ở dưới.
 * Trỏ chuột (hoặc dùng phím Tab) tới một chặng thì hiện tên, việc cần làm và nút làm ngay; bấm thì tới đúng chỗ của chặng đó.
 * Màn hình chạm không có trỏ chuột: chạm lần đầu để xem, chạm lần nữa để đi tới. Chặng chưa có nơi để tới thì giữ khung mở.
 */
export default function JourneyBar({ journey, name, onAct, onGo, onSkip, className }: {
  journey: Journey
  /** tên công thức, ở trang không thuộc công thức đó */
  name?: string
  onAct?: (a: Act) => void
  /** trong trình soạn: bấm một chặng đầu thì mở bước đó mà không rời trang */
  onGo?: (step: number) => void
  /** bỏ qua việc không bắt buộc */
  onSkip?: () => void
  className?: string
}) {
  const { task, alt, stops, finished } = journey
  const path = usePathname()
  const id = useId()
  const box = useRef<HTMLElement>(null)
  const [hover, setHover] = useState(-1)
  const [pin, setPin] = useState(-1)
  const touch = useRef(false)
  const at = hover >= 0 ? hover : pin
  const close = () => { setHover(-1); setPin(-1) }
  useEffect(() => {
    if (at < 0) return
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) { setHover(-1); setPin(-1) }
    }
    document.addEventListener('keydown', away)
    document.addEventListener('pointerdown', away)
    return () => { document.removeEventListener('keydown', away); document.removeEventListener('pointerdown', away) }
  }, [at])

  const stop = stops[at]
  const main = stop?.key === task.stop && (stop.now || finished)
  const guide = main ? task : stop?.guide
  const text = stop && (guide?.text ?? (stop.left ? `Còn ${stop.left} việc` : STOPS[at].hint))
  return (
    <nav
      ref={box}
      className={`jbar no-print ${className ?? ''}`}
      aria-label="Bản đồ tạo công thức"
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(-1) }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(-1) }}
    >
      {stop && (
        <div className="jbar-tip" id={id} style={{ '--at': at } as CSSProperties}>
          <div className="jbar-card">
            <div className="jbar-text" role="status">
              {name && <span className="jbar-name">{name}</span>}
              <strong>{at + 1}. {STOPS[at].title}</strong>
              {text !== STOPS[at].title && <span>{text}</span>}
            </div>
            <div className="jbar-act">
              {main && (task.soft && onSkip
                ? <button type="button" className="link-btn small" onClick={onSkip}>Bỏ qua</button>
                : alt && alt.href !== path && <Link className="small" href={alt.href} onClick={close}>{alt.text}</Link>)}
              {guide && <TaskButton task={guide} onAct={onAct} onDone={close} />}
            </div>
          </div>
        </div>
      )}
      <ol>
        {stops.map((s, i) => {
          const step = !!onGo && i < EDITOR_STOPS
          const icon = <Icon name={ICONS[s.key]} fill={s.now} />
          const common = {
            'aria-label': `${i + 1}. ${STOPS[i].title}, ${stateText(s, STOPS[i].optional)}`,
            'aria-controls': at === i ? id : undefined,
            onPointerDown: (e: PointerEvent) => { touch.current = e.pointerType === 'touch' },
            onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHover(i) },
            onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) setHover(i) },
          }
          return (
            <li key={s.key} className={[s.now ? 'now' : '', s.done ? 'done' : '', (s.left && !s.now) || s.wait ? 'todo' : '', at === i ? 'on' : ''].filter(Boolean).join(' ')} aria-current={s.now ? 'step' : undefined}>
              {!step && s.href
                ? <Link {...common} href={s.href} onClick={(e) => { if (touch.current && pin !== i) { e.preventDefault(); setPin(i) } else close() }}>{icon}</Link>
                : <button {...common} type="button" aria-expanded={at === i} onClick={() => { if (step) onGo!(i); setPin(!step && pin === i ? -1 : i) }}>{icon}</button>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
