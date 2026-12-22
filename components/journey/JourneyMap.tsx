'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useId, useState, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import { EDITOR_STOPS, STOPS, type Act, type Stop, type Task } from '@/lib/journey'

const stateText = (s: Stop, optional?: boolean) => (s.now ? 'chặng đang làm' : s.wait ? s.wait.toLowerCase() : s.left ? `còn ${s.left} việc` : s.done ? 'xong' : optional ? 'không bắt buộc' : 'chưa làm')

/** Nút làm một việc của bản đồ: gửi biểu mẫu trong trang, làm ngay trong trình soạn, hoặc mở trang cần tới. Đang ở đúng trang đó thì không có nút. */
export function TaskButton({ task, onAct, onDone }: { task: Task; onAct?: (a: Act) => void; onDone?: () => void }) {
  const path = usePathname()
  if (!task.cta) return null
  if (task.form) return <button type="submit" form={task.form} className="btn pill small" onClick={onDone}>{task.cta}</button>
  if (task.act) return onAct ? <button type="button" className="btn pill small" onClick={() => { onDone?.(); onAct(task.act!) }}>{task.cta}</button> : null
  const [target, hash] = (task.href ?? '').split('#')
  if (!task.href || (!hash && target === path)) return null
  return <Link className="btn pill small" href={task.href} onClick={onDone}>{task.cta}</Link>
}

/**
 * Bản đồ 9 chặng. line: một hàng ngang ở đầu trang; list: cột dọc trong trình soạn và khung mở ra.
 * Bấm một chặng thì hiện việc cần làm ở chặng đó kèm nút đi tới.
 * onGo: trong trình soạn, bấm một chặng đầu để mở bước đó mà không rời trang.
 */
export default function JourneyMap({ stops, layout = 'list', openNow = false, onGo, onAct, onDone, children }: {
  stops: Stop[]
  layout?: 'line' | 'list'
  /** mở sẵn hướng dẫn của chặng đang làm */
  openNow?: boolean
  onGo?: (step: number) => void
  onAct?: (a: Act) => void
  /** gọi sau khi bấm một nút trong bản đồ, để khung chứa tự đóng */
  onDone?: () => void
  children?: ReactNode
}) {
  const [sel, setSel] = useState(() => (openNow ? stops.findIndex((s) => s.now) : -1))
  const id = useId()
  const guide = (i: number) => {
    const g = stops[i]?.guide
    return g && (
      <div className="jmap-guide" id={id} role="status">
        <strong>{layout === 'line' && `${i + 1}. ${STOPS[i].title}: `}{g.text}</strong>
        <span className="small muted">{g.why}</span>
        <TaskButton task={g} onAct={onAct} onDone={onDone} />
      </div>
    )
  }
  return (
    <>
      <ol className={`jmap ${layout}`} aria-label="Bản đồ tạo công thức">
        {stops.map((s, i) => {
          const meta = STOPS[i]
          const step = !!onGo && i < EDITOR_STOPS
          const open = !step && sel === i && !!s.guide
          return (
            <li key={s.key} className={[s.now ? 'now' : '', s.done ? 'done' : '', s.left && !s.now ? 'left' : '', s.wait ? 'wait' : '', open ? 'open' : ''].filter(Boolean).join(' ')} aria-current={s.now ? 'step' : undefined}>
              <button type="button" aria-expanded={step ? undefined : open} aria-controls={open ? id : undefined} onClick={() => (step ? onGo!(i) : setSel(open ? -1 : i))}>
                <span className="jmap-dot" aria-hidden="true">{s.done && !s.now ? <Icon name="check_circle" fill /> : s.wait ? <Icon name="history" /> : i + 1}</span>
                <span className="jmap-text">
                  <strong>{meta.title}</strong>
                  <span className="jmap-hint">{s.wait ? s.wait : layout === 'list' && !s.now ? (s.left ? `Còn ${s.left} việc` : meta.optional && !s.done ? `${meta.hint}. Không bắt buộc` : meta.hint) : meta.hint}</span>
                </span>
                <span className="sr-only">, {stateText(s, meta.optional)}</span>
              </button>
              {layout === 'list' && open && guide(i)}
              {s.now && children}
            </li>
          )
        })}
      </ol>
      {layout === 'line' && guide(sel)}
    </>
  )
}
