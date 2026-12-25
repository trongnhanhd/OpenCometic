'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type PointerEvent } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import { useMarketOpen } from '@/components/MarketContext'
import { PART_EVENT } from '@/components/recipes/RecipeTabs'
import { placeOf, subsOf } from '@/lib/site-map'
import FinishForm from './FinishForm'
import { EDITOR_AT, EDITOR_STOPS, STOPS, type Act, type Journey, type StopKey, type Task } from '@/lib/journey'
import { marks, restart, seenKey, visit, type Trips } from '@/lib/trip'
import { updateTrips, useTrips } from './trip-store'

const ICONS: Record<StopKey, IconName> = {
  brief: 'assignment', formula: 'science', steps: 'blender', cost: 'payments', check: 'visibility',
  review: 'verified', make: 'handyman', watch: 'monitoring', dossier: 'menu_book',
}

const listenPart = (cb: () => void) => { window.addEventListener(PART_EVENT, cb); return () => window.removeEventListener(PART_EVENT, cb) }
const readPart = () => document.querySelector<HTMLElement>('[data-part]')?.dataset.part ?? ''
/** Trang của một mẻ, một hồ sơ có bản đồ riêng bám đúng công thức của nó, nên bản đồ chung không ghi thay */
const OWN_MAP = /^\/my\/(batches|pif)\/./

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
 * Vẽ lại đường đi của lần làm việc này (lib/trip.ts). Đỏ: đang ở đây; sang trang ngoài luồng (lib/site-map.ts) thì vẫn là nơi vừa dừng, bấm để quay lại.
 * Xanh: đã qua và xong. Vàng: đã qua, còn thiếu. Xám: chưa tới, viền xanh là bước nên tới tiếp theo.
 * Trỏ chuột (hoặc dùng phím Tab) tới một chặng thì hiện tên, các bước nhỏ, việc cần làm và nút làm ngay; bấm thì tới đúng chỗ của chặng đó.
 * Màn hình chạm không có trỏ chuột: chạm lần đầu để xem, chạm lần nữa để đi tới. Chặng chưa có nơi để tới thì giữ khung mở.
 */
export default function JourneyBar({ journey, name, slug, trip: key = slug ?? '', foreign = false, track = true, step, onAct, onGo, onSkip, className }: {
  journey: Journey
  name?: string
  /** công thức mà bản đồ đang bám theo */
  slug?: string
  /** đường đi cần ghi, khi công thức chưa có đường dẫn (NEW_TRIP) */
  trip?: string
  /** công thức của người khác: không có mục chỉ dành cho người soạn */
  foreign?: boolean
  /** ghi trang đang mở vào đường đi; tắt khi chưa biết chắc đang theo công thức nào */
  track?: boolean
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
  const trips = useTrips()
  const trip = trips.by[key] ?? null
  const way = marks(journey, trip, here)
  const sub = found && found.stop === here ? found.sub : undefined
  const over = !!journey.finished && path.endsWith('/hoan-thanh')
  const site = className === 'site'
  const record = useCallback((t: Trips) => {
    const { pathname, search, hash } = window.location
    // Trang công thức chia thẻ: nhớ đúng thẻ đang xem; trình soạn: nhớ đúng bước
    const url = step != null ? `${pathname}${search}#${EDITOR_AT[step]}`
      : part && typeof sub?.href === 'function' ? sub.href(pathname) : pathname + search + hash
    // Khách thì máy chủ không gửi tên: lấy ở tiêu đề trang công thức, để các trang sau nói rõ đang theo công thức nào
    const title = name ?? (slug && pathname === `/recipes/${encodeURIComponent(slug)}` ? document.querySelector('main h1')?.textContent?.trim().slice(0, 80) : undefined)
    return visit(t, key, here < 0 ? null : { stop: here, sub: sub?.title, url, name: title, over })
  }, [key, slug, here, sub, part, step, name, over])
  useEffect(() => {
    if (!track || site && (OWN_MAP.test(path) || document.querySelector('[data-own-map]'))) return
    updateTrips(record)
  }, [record, path, site, track])
  // Đang soạn dở thì mở bước nhỏ ở thẻ mới, để không mất phần chưa lưu
  const unsaved = !!onGo && !stops[EDITOR_STOPS].href

  const stop = stops[at]
  const main = stop?.key === task.stop && (stop.now || rest || !!onGo)
  const guide = main ? task : stop?.guide
  const subs = stop ? subsOf(at, market, (open && decodeURIComponent(open)) ?? slug, foreign ? undefined : slug) : []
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
              <span className="jbar-name">Đã qua {way.passed}/{STOPS.length} · {name ?? trip?.name ?? (key ? 'Công thức này' : 'Chưa chọn công thức')}</span>
              <span className="jbar-head"><strong>{at + 1}. {STOPS[at].title}</strong> <span className={`jbar-tone ${way.marks[at].tone}${way.marks[at].next ? ' next' : ''}`}>{way.marks[at].text}</span></span>
              {text !== STOPS[at].title && <span>{text}</span>}
              {main && guide && <span className="small muted">{guide.why}</span>}
            </div>
            <div className="jbar-act">
              {at === way.at && trip && way.passed > 1 && <button type="button" className="link-btn small" onClick={() => { updateTrips((t) => record(restart(t, key))); close() }}>Đi lại từ đầu</button>}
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
                  const been = !on && trip?.seen.includes(seenKey(at, sub.title))
                  return <li key={sub.title}><Link prefetch={false} href={href} className={on ? 'on' : been ? 'been' : undefined} aria-current={on ? 'location' : undefined} target={unsaved ? '_blank' : undefined} onClick={close}>{been && <Icon name="check_circle" />}{sub.title}{been && <span className="sr-only"> (đã qua)</span>}</Link></li>
                })}
              </ul>
            )}
          </div>
        </div>
      )}
      <ol>
        {stops.map((s, i) => {
          const inPage = !!onGo && i < EDITOR_STOPS
          const { tone, text: state, next } = way.marks[i]
          // Đang ở trang ngoài luồng: bấm chấm đỏ là về đúng trang vừa dừng
          const href = here < 0 && i === way.at && trip ? trip.url : s.href
          const icon = <Icon name={ICONS[s.key]} fill={here === i} />
          const common = {
            'aria-label': `${i + 1}. ${STOPS[i].title}, ${state.toLowerCase()}`,
            'aria-controls': at === i ? id : undefined,
            onPointerDown: (e: PointerEvent) => { touch.current = e.pointerType === 'touch' },
            onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHover(i) },
            onFocus: (e: FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) setHover(i) },
          }
          return (
            <li key={s.key} className={[tone, next ? 'next' : '', at === i ? 'on' : ''].filter(Boolean).join(' ')} aria-current={here === i ? 'location' : undefined}>
              {!inPage && href
                ? <Link prefetch={false} {...common} href={href} onClick={(e) => { if (touch.current && pin !== i) { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); setPin(i) } else close() }}>{icon}</Link>
                : <button {...common} type="button" aria-expanded={at === i} onClick={() => { if (inPage) onGo!(i); setPin(!inPage && pin === i ? -1 : i) }}>{icon}</button>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
