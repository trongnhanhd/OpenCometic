'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type PointerEvent } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import { useMarketOpen } from '@/components/MarketContext'
import { PART_EVENT } from '@/components/recipes/RecipeTabs'
import { placeOf, subsOf } from '@/lib/site-map'
import FinishForm from './FinishForm'
import { EDITOR_STOPS, STOPS, toneOf, toneText, type Act, type Journey, type StopKey, type Task } from '@/lib/journey'

const ICONS: Record<StopKey, IconName> = {
  brief: 'assignment', formula: 'science', steps: 'blender', cost: 'payments', check: 'visibility',
  review: 'verified', make: 'handyman', watch: 'monitoring', dossier: 'menu_book',
}

const listenPart = (cb: () => void) => { window.addEventListener(PART_EVENT, cb); return () => window.removeEventListener(PART_EVENT, cb) }
const readPart = () => document.querySelector<HTMLElement>('[data-part]')?.dataset.part ?? ''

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
 * Xanh: đã xong. Đỏ: đang dừng ở đây, việc bắt buộc tiếp theo; hết việc bắt buộc thì không có đỏ. Vàng: còn thiếu, viền đứt là bỏ qua được. Xám: chưa theo công thức nào, hoặc đã bấm kết thúc.
 * Vòng ngoài là chặng của trang đang mở; trang không thuộc luồng tạo công thức (lib/site-map.ts) thì không có.
 * Trỏ chuột (hoặc dùng phím Tab) tới một chặng thì hiện tên, các bước nhỏ, việc cần làm và nút làm ngay; bấm thì tới đúng chỗ của chặng đó.
 * Màn hình chạm không có trỏ chuột: chạm lần đầu để xem, chạm lần nữa để đi tới. Chặng chưa có nơi để tới thì giữ khung mở.
 */
export default function JourneyBar({ journey, name, slug, step, onAct, onGo, onSkip, className }: {
  journey: Journey
  /** tên công thức, ở trang không thuộc công thức đó */
  name?: string
  /** công thức của người xem mà bản đồ đang bám theo */
  slug?: string
  onAct?: (a: Act) => void
  /** trong trình soạn: bước đang mở, chính là nơi đang đứng */
  step?: number
  /** trong trình soạn: bấm một chặng đầu thì mở bước đó mà không rời trang */
  onGo?: (step: number) => void
  /** bỏ qua việc không bắt buộc */
  onSkip?: () => void
  className?: string
}) {
  const { task, alt, stops, rest } = journey
  const path = usePathname()
  const market = useMarketOpen()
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

  const part = useSyncExternalStore(listenPart, readPart, () => '')
  const open = path.match(/^\/recipes\/(?!new$)([^/]+)/)?.[1]
  const found = placeOf(path, part)
  const here = step ?? found?.stop ?? -1
  // Đang soạn dở thì mở bước nhỏ ở thẻ mới, để không mất phần chưa lưu
  const unsaved = !!onGo && !stops[EDITOR_STOPS].href

  const stop = stops[at]
  const main = stop?.key === task.stop && (stop.now || rest || !!onGo)
  const guide = main ? task : stop?.guide
  const subs = stop ? subsOf(at, market, open && decodeURIComponent(open), slug) : []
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
              <span className="jbar-head"><strong>{at + 1}. {STOPS[at].title}</strong> <span className={`jbar-tone ${toneOf(stop, journey)}`}>{toneText(stop, journey)}</span></span>
              {text !== STOPS[at].title && <span>{text}</span>}
              {main && guide && <span className="small muted">{guide.why}</span>}
            </div>
            <div className="jbar-act">
              {main && (task.soft && onSkip
                ? <button type="button" className="link-btn small" onClick={onSkip}>Bỏ qua</button>
                : alt?.end ? <FinishForm slug={alt.end} text={alt.text} className="link-btn small" />
                : alt && alt.href !== path && <Link prefetch={false} className="small" href={alt.href} onClick={close}>{alt.text}</Link>)}
              {guide && <TaskButton task={guide} onAct={onAct} onDone={close} />}
            </div>
            {subs.length > 0 && (
              <ul className="jbar-subs" aria-label="Các bước nhỏ">
                {subs.map(({ sub, href }) => {
                  const on = !onGo && sub === found?.sub
                  return <li key={sub.title}><Link prefetch={false} href={href} className={on ? 'on' : undefined} aria-current={on ? 'location' : undefined} target={unsaved ? '_blank' : undefined} onClick={close}>{sub.title}</Link></li>
                })}
              </ul>
            )}
          </div>
        </div>
      )}
      <ol>
        {stops.map((s, i) => {
          const inPage = !!onGo && i < EDITOR_STOPS
          const icon = <Icon name={ICONS[s.key]} fill={here === i} />
          const common = {
            'aria-label': `${i + 1}. ${STOPS[i].title}, ${here === i ? 'trang đang mở, ' : ''}${toneText(s, journey).toLowerCase()}`,
            'aria-controls': at === i ? id : undefined,
            onPointerDown: (e: PointerEvent) => { touch.current = e.pointerType === 'touch' },
            onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHover(i) },
            onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) setHover(i) },
          }
          return (
            <li key={s.key} className={[toneOf(s, journey), STOPS[i].optional ? 'optional' : '', here === i ? 'here' : '', at === i ? 'on' : ''].filter(Boolean).join(' ')} aria-current={here === i ? 'location' : undefined}>
              {!inPage && s.href
                ? <Link prefetch={false} {...common} href={s.href} onClick={(e) => { if (touch.current && pin !== i) { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); setPin(i) } else close() }}>{icon}</Link>
                : <button {...common} type="button" aria-expanded={at === i} onClick={() => { if (inPage) onGo!(i); setPin(!inPage && pin === i ? -1 : i) }}>{icon}</button>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
