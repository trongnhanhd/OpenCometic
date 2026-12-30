'use client'

import Link from '@/components/Link'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import Icon, { type IconName } from '@/components/Icon'
import NavPending from '@/components/NavPending'
import { campaignHref } from '@/lib/campaign'
import { fileRecipeAction } from '@/app/recipes/file-actions'
import { useMarketOpen } from '@/components/MarketContext'
import { PART_EVENT } from '@/components/recipes/RecipeTabs'
import { board, sameTask, type Row } from '@/lib/board'
import { EDITOR_AT, EDITOR_STOPS, STOPS, type Act, type Journey, type StopKey, type Task } from '@/lib/journey'
import { placeOf, subsOf } from '@/lib/site-map'
import { loginHref } from '@/lib/login-prompt'
import { restart, seenKey, visit, type Trips } from '@/lib/trip'
import MakeLink from '@/components/recipes/MakeLink'
import FinishForm from './FinishForm'
import { renewMap, updateTrips, useTrips } from './trip-store'

const ICONS: Record<StopKey, IconName> = {
  brief: 'assignment', formula: 'science', steps: 'blender', cost: 'payments', check: 'visibility',
  review: 'verified', make: 'handyman', watch: 'monitoring', dossier: 'menu_book',
}
/** Ba nhóm của bảng việc, mỗi nhóm ba bước */
const GROUPS = ['Soạn công thức', 'Kiểm tra và gửi duyệt', 'Làm thử và theo dõi']
const READ_GROUPS = ['Đọc công thức', 'Chuẩn bị', 'Làm thử và theo dõi']

const listenPart = (cb: () => void) => { window.addEventListener(PART_EVENT, cb); return () => window.removeEventListener(PART_EVENT, cb) }
const readPart = () => document.querySelector<HTMLElement>('[data-part]')?.dataset.part ?? ''
/** Trang của một mẻ, một hồ sơ có bản đồ riêng bám đúng công thức của nó, nên bản đồ chung không ghi thay */
const OWN_MAP = /^\/my\/(batches|pif)\/./

/** Đang ở đúng trang của việc này: nút sẽ không dẫn đi đâu */
const onPage = (task: Task, path: string) => {
  const [target, hash] = (task.href ?? '').split('#')
  return !task.act && !task.form && !!task.href && !hash && target === path
}

/** Nút làm một việc của bản đồ: gửi biểu mẫu trong trang, làm ngay trong trình soạn, hoặc mở trang cần tới. */
function TaskButton({ task, path, className = 'btn pill small', onAct, onDone }: { task: Task; path: string; className?: string; onAct?: (a: Act) => void; onDone: () => void }) {
  if (!task.cta || onPage(task, path)) return null
  if (task.form) return <button type="submit" form={task.form} className={className} onClick={onDone}>{task.cta}</button>
  if (task.act) return onAct ? <button type="button" className={className} onClick={() => { onDone(); onAct(task.act!) }}>{task.cta}</button> : null
  return task.href ? <MakeLink prefetch={false} className={className} href={task.href} onClick={onDone}>{task.cta}<NavPending /></MakeLink> : null
}

/**
 * Bản đồ công thức: một thanh luôn hiện ở cuối màn hình, trả lời ngay ba câu bằng chữ: đang làm bước nào, làm tiếp việc gì, còn mấy việc chưa làm (lib/board.ts).
 * Bấm “Chưa làm” thì mở bảng việc: 9 bước xếp ba nhóm, mỗi bước ghi rõ từng việc còn lại kèm nút làm ngay.
 * Đỏ: đang làm. Viền vàng: làm tiếp. Vàng: còn thiếu. Xanh: xong (nhạt: xong từ trước, lần này chưa mở lại). Xám: chưa làm.
 * Bước chưa có nơi để mở (chưa lưu công thức, đang soạn ở thẻ khác) thì bấm vào mở bảng việc, chỉ ngay bước đó và nói cần làm gì trước.
 * Sang trang ngoài luồng (lib/site-map.ts) thì thanh vẫn giữ nơi vừa dừng, bấm vào là quay lại.
 */
export default function JourneyBar({ journey, name, slug, trip: key = slug ?? '', foreign = false, guest = false, track = true, step, onAct, onGo, onSkip, onFile, filing = false, className }: {
  journey: Journey
  name?: string
  /** công thức mà bản đồ đang bám theo */
  slug?: string
  /** đường đi cần ghi, khi công thức chưa có đường dẫn (NEW_TRIP) */
  trip?: string
  /** công thức của người khác: không có mục chỉ dành cho người soạn */
  foreign?: boolean
  /** khách chưa đăng nhập: trang công thức không có công cụ sửa và phần pháp lý */
  guest?: boolean
  /** ghi trang đang mở vào đường đi; tắt khi chưa biết chắc đang theo công thức nào */
  track?: boolean
  onAct?: (a: Act) => void
  /** trong trình soạn: bước đang mở, chính là nơi đang đứng */
  step?: number
  /** trong trình soạn: bấm một bước đầu thì mở bước đó mà không rời trang */
  onGo?: (step: number) => void
  /** bỏ qua một việc không bắt buộc */
  onSkip?: (task: Task) => void
  /** trong trình soạn, khi còn phần chưa lưu: lưu công thức rồi mới lưu hồ sơ */
  onFile?: () => void
  /** trình soạn đang lưu */
  filing?: boolean
  className?: string
}) {
  const { alt, stops, rest, idle, finished } = journey
  const path = usePathname()
  const router = useRouter()
  const market = useMarketOpen()
  const id = useId()
  const box = useRef<HTMLElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  /** Bước vừa bấm mà chưa mở được: bảng việc cuộn tới và nói lý do */
  const [spot, setSpot] = useState(-1)
  const close = () => { setOpen(false); setSpot(-1) }
  const point = (i: number) => { setSpot(i); setOpen(true) }
  useEffect(() => { if (open && spot >= 0) document.getElementById(`${id}-${spot}`)?.scrollIntoView({ block: 'nearest' }) }, [open, spot, id])
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent) { if (e.key === 'Escape') { close(); more.current?.focus() } }
      else if (!box.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('keydown', away)
    document.addEventListener('pointerdown', away)
    return () => { document.removeEventListener('keydown', away); document.removeEventListener('pointerdown', away) }
  }, [open])

  const part = useSyncExternalStore(listenPart, readPart, () => '')
  const opened = path.match(/^\/recipes\/(?!new$)([^/]+)/)?.[1]
  const found = placeOf(path, part)
  const here = step ?? found?.stop ?? -1
  const trips = useTrips()
  const trip = trips.by[key] ?? null
  const sub = found && found.stop === here ? found.sub : undefined
  const over = !!finished && path.endsWith('/hoan-thanh')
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
    // Chưa theo công thức nào thì không có đường đi để ghi
    if (!track || (!key && here >= 0) || (site && (OWN_MAP.test(path) || document.querySelector('[data-own-map]')))) return
    updateTrips(record)
  }, [record, path, site, track, key, here])

  const { at, next, rows, done, left, extra, here: standing } = board(journey, trip, here, onPage(journey.task, path))
  // Đang soạn dở thì mở trang con ở thẻ mới, để không mất phần chưa lưu
  const unsaved = !!onGo && !stops[EDITOR_STOPS].href
  const title = name ?? trip?.name ?? (key ? 'Công thức này' : undefined)
  const doing = step == null && sub ? sub.title : (at >= 0 ? STOPS[at].title : '')
  const [busy, startFiling] = useTransition()
  const [fault, setFault] = useState('')
  /** Lưu hồ sơ của công thức đang theo, làm mới bản đồ rồi mở nơi vừa lưu */
  const file = () => {
    if (onFile) { close(); onFile(); return }
    setFault('')
    startFiling(async () => {
      const r = await fileRecipeAction(slug!).catch(() => ({ error: 'Chưa lưu được vì mất kết nối. Bạn thử lại nhé.' }))
      if (r.error !== undefined) { setFault(r.error); return }
      renewMap(key)
      close()
      router.push(r.to)
    })
  }
  const canFile = !idle && !!(slug || onFile)
  const goStop = (i: number) => { onGo!(i); close() }
  const skip = next?.soft && onSkip
  const second = skip
    ? <button type="button" className="link-btn small" onClick={() => onSkip!(next!)}>Bỏ qua</button>
    : alt?.end ? <FinishForm slug={alt.end} text={alt.text} className="link-btn small" />
    : alt && alt.href !== path && <Link prefetch={false} className="link-btn small" href={alt.href} onClick={close}>{alt.text}</Link>

  const dot = (i: number, row: Row) => (
    <span className={`jdot ${idle ? 'off' : row.tone}${row.next ? ' next' : ''}${row.seen ? ' seen' : ''}`} aria-hidden="true"><Icon name={row.tone === 'done' && !idle ? 'check_circle' : ICONS[STOPS[i].key]} /></span>
  )
  /** Trang của một bước; bước đang dừng thì quay lại đúng trang vừa rời */
  const hrefOf = (i: number) => (!standing && i === at && trip ? trip.url : stops[i].href)
  /** Đi tới một bước: trong trình soạn thì mở ngay tại chỗ, còn lại mở trang của bước đó; chưa có trang để mở thì chỉ ra trong bảng việc */
  const toStop = (i: number, inside: React.ReactNode, props: { className?: string; 'aria-label'?: string; title?: string }) => {
    const href = hrefOf(i)
    if (onGo && i < EDITOR_STOPS) return <button type="button" {...props} onClick={() => goStop(i)}>{inside}</button>
    return href ? <MakeLink prefetch={false} {...props} href={href} onClick={close}>{inside}</MakeLink> : <button type="button" {...props} onClick={() => point(i)}>{inside}</button>
  }

  return (
    <nav ref={box} className={`jbar no-print ${className ?? ''}${idle ? ' idle' : ''}`} aria-label="Bản đồ công thức">
      {open && (
        <div className="jboard" id={id}>
          <header>
            <div className="jboard-name">
              <h2>{idle ? '9 bước tạo công thức' : title}</h2>
              <p className="small muted">
                {!idle && <><span className="jtag">{journey.label}</span> {journey.mode === 'follow' ? 'Đã xem' : 'Xong'} {done}/{STOPS.length} bước</>}
                {idle && 'Mỗi bước một việc, trang dẫn bạn đi lần lượt.'}
              </p>
            </div>
            <div className="jboard-act">
              {canFile && (guest
                ? <Link prefetch={false} className="btn pill small" href={loginHref(path)}>Lưu hồ sơ</Link>
                : <button type="button" className="btn pill small" disabled={busy || filing} title="Lưu lại rồi làm mới bản đồ" onClick={file}>{busy || filing ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>)}
              {!idle && journey.mode !== 'new' && alt?.href !== '/recipes/new' && <Link prefetch={false} className="link-btn small" href="/recipes/new" target={unsaved ? '_blank' : undefined} onClick={close}>Tạo công thức mới</Link>}
              {journey.fix && !guest && !onGo && journey.fix.href !== path && <Link prefetch={false} className="link-btn small" href={journey.fix.href} onClick={close}>{journey.fix.text}</Link>}
              {second}
              {trip && trip.seen.length > 1 && journey.mode !== 'new' && !onGo && <button type="button" className="link-btn small" onClick={() => updateTrips((t) => record(restart(t, key)))}>Đi lại từ đầu</button>}
              <button type="button" className="icon-btn" aria-label="Đóng bảng việc" onClick={() => { close(); more.current?.focus() }}><Icon name="close" /></button>
            </div>
          </header>
          {fault && <p className="error small" role="alert">{fault}</p>}
          <div className="jgroups">
            {(journey.mode === 'follow' ? READ_GROUPS : GROUPS).map((g, gi) => (
              <section key={g} aria-label={g}>
                <h3>{g}</h3>
                <ol start={gi * 3 + 1}>
                  {rows.slice(gi * 3, gi * 3 + 3).map((row, k) => {
                    const i = gi * 3 + k
                    // Trang đã có nút mở ở tên bước hoặc ở việc cần làm thì không ghi lại lần nữa
                    const shown = [onGo && i < EDITOR_STOPS ? undefined : hrefOf(i), ...row.tasks.map((t) => t.cta && t.href)]
                    const subs = subsOf(i, market, (opened && decodeURIComponent(opened)) ?? slug, foreign ? undefined : slug, guest).filter((x) => x.sub.title !== STOPS[i].title && !shown.includes(x.href))
                    const soft = row.tasks.every((t) => t.soft)
                    return (
                      <li key={STOPS[i].key} id={`${id}-${i}`} className={`jstep ${idle ? 'off' : row.tone}${row.next ? ' next' : ''}${i === spot ? ' spot' : ''}`} aria-current={i === here ? 'step' : undefined}>
                        {toStop(i, <>
                          {dot(i, row)}<strong>{i + 1}. {STOPS[i].title}</strong>
                          {!idle && <span className="jstates">{stops[i].changed && <span className="jstate unsaved">Chưa lưu</span>}<span className="jstate">{row.text}</span></span>}
                        </>, { className: 'jstep-go' })}
                        {i === spot && stops[i].lock && <p className="jlock small" role="status"><Icon name="lock" /> {stops[i].lock}</p>}
                        {row.tasks.length === 0 ? <p className="jhint muted">{STOPS[i].hint}</p> : (
                          <ul className="jtasks">
                            {row.tasks.map((t) => {
                              const mark = sameTask(t, next) && !idle
                              return (
                                <li key={t.text} className={mark ? 'next' : undefined}>
                                  <span>{mark && <Icon name="flag" />}{t.text}{t.soft && !soft && <span className="muted"> (tuỳ chọn)</span>}</span>
                                  {!idle && <TaskButton task={t} path={path} className="link-btn small" onAct={onAct} onDone={close} />}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                        {subs.length > 0 && !idle && (
                          <ul className="jsubs" aria-label={`Trang của bước ${STOPS[i].title}`}>
                            {subs.map(({ sub: x, href }) => {
                              const on = !onGo && x === found?.sub
                              const been = !on && trip?.seen.includes(seenKey(i, x.title))
                              return <li key={x.title}><MakeLink prefetch={false} href={href} className={on ? 'on' : been ? 'been' : undefined} aria-current={on ? 'page' : undefined} target={unsaved ? '_blank' : undefined} onClick={close}>{x.title}{been && <span className="sr-only"> (đã xem)</span>}</MakeLink></li>
                            })}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
          {!idle && <p className="jlegend small muted" aria-hidden="true"><span className="now">Đang làm</span><span className="next">Làm tiếp</span><span className="todo">Còn thiếu</span><span className="done">Xong</span><span className="off">{journey.mode === 'follow' ? 'Chưa tới' : 'Chưa làm'}</span></p>}
        </div>
      )}
      <div className="jdock">
        {idle && guest && !alt ? (
          // Khách chưa theo công thức nào: trình soạn cần tài khoản, nên mời việc làm được ngay
          <>
            <div className="jcell"><span className="jcap"><Icon name="spa" /> Miễn phí</span><strong>Công thức hợp da</strong></div>
            <Link className="btn pill small" href={campaignHref('personal_user')} prefetch={false}>Nhận<NavPending /></Link>
          </>
        ) : idle ? (
          <>
            <div className="jcell"><span className="jcap"><Icon name="explore" /> {alt ? 'Đang làm dở' : rest ? 'Sẵn sàng làm công thức mới' : 'Chưa làm công thức nào'}</span><strong>{alt ? alt.text.replace(/^Làm tiếp /, '') : 'Tạo công thức theo 9 bước'}</strong></div>
            {alt ? <Link className="btn pill small" href={alt.href}>Làm tiếp<NavPending /></Link> : <Link className="btn pill small" href="/recipes/new">Bắt đầu<NavPending /></Link>}
          </>
        ) : (
          <>
            <ol className="jtrack" aria-label="9 bước">
              {rows.map((row, i) => <li key={STOPS[i].key} aria-current={i === here ? 'step' : undefined}>{toStop(i, <>{dot(i, row)}<span className="jtip" aria-hidden="true">{i + 1}. {STOPS[i].title}<small>{row.text}</small></span></>, { 'aria-label': `${i + 1}. ${STOPS[i].title}, ${row.text.toLowerCase()}` })}</li>)}
            </ol>
            <div className="jcell doing">
              {at < 0
                ? <><span className="jcap"><i className="done" /> {finished ? 'Đã xong hết' : 'Đã xong phần chính'}</span><strong>{title}</strong></>
                : <>
                    <span className="jcap"><i className="now" /> {standing ? rows[at].text : 'Đang dừng ở'}<span className="jstepno"> · bước {at + 1}/{STOPS.length}</span>{stops.some((s) => s.changed) && <span className="warn-text"> · chưa lưu</span>}</span>
                    {standing || !trip ? <strong>{doing}</strong> : <span className="jback"><strong>{doing}</strong><Link prefetch={false} className="link-btn small" href={trip.url}>Quay lại</Link></span>}
                  </>}
            </div>
            <div className="jcell then">
              {next
                ? <><span className="jcap"><Icon name={rest || finished ? 'explore' : 'flag'} /> {finished ? 'Xem lại' : 'Làm tiếp'}{!finished && next.stop !== STOPS[at]?.key && <span className="jstepno"> · bước {STOPS.findIndex((s) => s.key === next.stop) + 1}</span>}{!finished && next.soft && ' · tuỳ chọn'}</span><span className="jline" title={next.why || undefined}><strong>{next.text}</strong>{next.why && <span className="muted"> {next.why}</span>}</span></>
                : <><span className="jcap"><Icon name="flag" /> Làm tiếp</span><strong>Hết việc bắt buộc</strong></>}
            </div>
            <div className="jact">
              {skip && second}
              {next && <TaskButton task={next} path={path} onAct={onAct} onDone={close} />}
            </div>
          </>
        )}
        <button ref={more} type="button" className="jmore" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => (open ? close() : setOpen(true))}>
          {idle ? <span className="jcap">9 bước</span>
            : left || extra ? <><span className="jcap"><i className="off" /> {left ? 'Chưa làm' : 'Tuỳ chọn'}</span><strong>{left || extra} việc</strong></>
            : <><span className="jcap"><i className="done" /> Đã xong</span><strong>{done}/{STOPS.length} bước</strong></>}
          <Icon name="arrow_forward" />
          <span className="sr-only">{open ? 'Đóng bảng việc' : 'Mở bảng việc'}</span>
        </button>
      </div>
    </nav>
  )
}
