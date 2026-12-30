/**
 * Phần chạy trên trình duyệt của việc đo hành vi (components/UxRecorder.tsx gọi). Mỗi sự kiện chỉ thành một số đếm theo trang,
 * dồn lại rồi gửi khi người dùng rời thẻ, nên không làm chậm trang. Danh sách sự kiện: lib/ux-events.ts
 *
 * Trình duyệt tự nhớ vài điều để đếm cho đúng, và không gửi chúng đi:
 *   sessionStorage ux-view: trang đang xem và những gì đã đếm ở trang đó (tải lại trang thì không đếm lần nữa)
 *   localStorage  ux-visit: lượt ghé đang mở và các bước đã tới, tự hết hạn sau 30 phút không dùng
 *   localStorage  ux-src: kênh gần nhất đã đưa người xem tới, 30 ngày, để ai xem video hôm nay mà tuần sau mới đăng ký thì vẫn tính đúng kênh
 *   localStorage  ux-join: đã đếm việc tạo tài khoản trên trình duyệt này
 *   localStorage  ux-off: người dùng đã tắt đo hành vi ở trang Quyền riêng tư
 */
import {
  DEAD_MS, DIRECT, headingName, IDLE_MS, NOT_FOUND, pagePattern, QUICK_BACK_S, RAGE, scrub, SCROLL_MARKS, SLOW_MS, sourceOf, TIME_MARKS, tracked, VISIT_MS,
  type Metric,
} from './ux-events.ts'
import { goalHits } from './ux-goals.ts'
import { clickable, fieldLabel, formLabel, isField, labelOf, looksClickable } from './ux-label.ts'

type View = {
  path: string
  page: string
  /** số giây đã xem thật sự */
  sec: number
  /** những gì đã đếm ở lượt xem này */
  done: string[]
  /** trang ngay trước, để nhận ra việc mở nhầm rồi quay lại */
  prev?: { path: string; page: string }
  at: number
}
type Visit = { t: number; land: string; views: number; goals: Record<string, number>; trouble?: boolean; /** lượt ghé này tới từ đâu */ src?: string }

const OFF = 'ux-off'
const read = <T>(store: () => Storage, key: string): T | null => { try { return JSON.parse(store().getItem(key) ?? 'null') as T | null } catch { return null } }
const write = (store: () => Storage, key: string, v: unknown) => { try { store().setItem(key, JSON.stringify(v)) } catch { /* trình duyệt chặn bộ nhớ: chỉ mất phần nhớ */ } }
const tab = () => sessionStorage
const site = () => localStorage

type AskingNavigator = Navigator & { globalPrivacyControl?: boolean }
/** Trình duyệt đã bật Không theo dõi (DNT) hoặc Global Privacy Control */
export const browserSaysNo = () => navigator.doNotTrack === '1' || (navigator as AskingNavigator).globalPrivacyControl === true
export const uxOff = () => { try { return localStorage.getItem(OFF) === '1' } catch { return false } }
export function setUxOff(off: boolean) {
  try {
    if (!off) return localStorage.removeItem(OFF)
    localStorage.setItem(OFF, '1')
    localStorage.removeItem('ux-visit')
    localStorage.removeItem('ux-src')
    sessionStorage.removeItem('ux-view')
  } catch { /* trình duyệt chặn bộ nhớ */ }
  queue.clear()
}

let view: View | null = null
let listening = false
const queue = new Map<string, { p: string; m: Metric; d: string; n: number }>()
const allowed = () => !uxOff() && !browserSaysNo()
const phone = () => matchMedia('(max-width: 760px)').matches

function put(p: string, m: Metric, d = '', n = 1) {
  if (!allowed()) return
  const key = `${p}|${m}|${d}`
  const old = queue.get(key)
  if (old) old.n += n
  else queue.set(key, { p, m, d, n })
  // Số đo tốc độ chỉ có lúc trang bị ẩn, sau lượt gửi chính
  if (document.visibilityState === 'hidden' || queue.size >= 60) queueMicrotask(flush)
}
function flush() {
  if (!queue.size) return
  const items = [...queue.values()]
  queue.clear()
  for (let i = 0; i < items.length; i += 80) {
    const body = JSON.stringify({ v: phone() ? 'm' : 'd', i: items.slice(i, i + 80).map((x) => [x.p, x.m, x.d, x.n]) })
    try {
      if (navigator.sendBeacon?.('/api/ux', new Blob([body], { type: 'application/json' }))) continue
      void fetch('/api/ux', { method: 'POST', headers: { 'content-type': 'application/json' }, keepalive: true, body }).catch(() => {})
    } catch { /* mất vài số đếm thì thôi */ }
  }
}

/** Đếm một lần cho lượt xem trang này */
function once(m: Metric, d = '') {
  if (!view || !allowed()) return
  const key = `${m}|${d}`
  if (view.done.includes(key)) return
  view.done.push(key)
  put(view.page, m, d)
  if (HARD.has(m)) trouble()
}
/** Những thứ cho thấy người dùng đang vướng */
const HARD = new Set<Metric>(['dead', 'rage', 'off', 'quit', 'invalid', 'err', 'zoom'])
function trouble() {
  const v = visit()
  if (v.trouble || !view) return
  put(view.page, 'trouble')
  write(site, 'ux-visit', { ...v, trouble: true })
}
export const uxAdd = (m: Metric, d = '') => once(m, d)

function visit(): Visit {
  const v = read<Visit>(site, 'ux-visit')
  return v && Date.now() - v.t < VISIT_MS ? v : { t: Date.now(), land: '', views: 0, goals: {} }
}

/** Mở một trang: gọi mỗi khi đường dẫn đổi */
export function startUx(path: string) {
  if (navigator.webdriver || /bot|crawl|spider|lighthouse|headless/i.test(navigator.userAgent) || !allowed()) return
  if (!listening) listen()
  if (view) leave()
  const old = view ?? read<View>(tab, 'ux-view')
  view = null
  if (!tracked(path)) return
  const fresh = !!old && Date.now() - old.at < VISIT_MS
  // Tải lại, hoặc gửi biểu mẫu tìm kiếm về đúng trang này: vẫn là lượt xem cũ
  if (fresh && old.path === path) { view = old; if (path === '/login') askedLogin(null); return }
  const page = document.querySelector('main [data-not-found]') ? NOT_FOUND : pagePattern(path)
  let prev = fresh ? { path: old.path, page: old.page } : undefined
  // Mở ở thẻ mới: thẻ này chưa nhớ gì nên xem trang giới thiệu
  if (!prev && document.referrer.startsWith(`${location.origin}/`)) { const p = new URL(document.referrer).pathname; if (tracked(p) && p !== path) prev = { path: p, page: pagePattern(p) } }
  if (prev) put(prev.page, 'next', page)
  // Về đúng trang trước đó sau vài giây: trang vừa rời không phải thứ người dùng tìm
  if (fresh && old.prev?.path === path && old.sec < QUICK_BACK_S) put(old.page, 'back', page)
  view = { path, page, sec: 0, done: [], prev, at: Date.now() }
  put(page, 'view')
  const v = visit()
  const src = v.src ?? sourceOf(document.referrer, location.hostname, location.search, navigator.userAgent)
  if (!v.views) { put(page, 'enter', src); if (src !== DIRECT) write(site, 'ux-src', { src, at: Date.now() }) }
  if (v.views === 1 && v.land) put(v.land, 'stay')
  write(site, 'ux-visit', { ...v, t: Date.now(), land: v.land || page, views: v.views + 1, src })
  if (path === '/login') askedLogin(fresh ? old : null)
  lastY = -1
  save()
}
const SOURCE_MS = 30 * 86_400_000
/** Kênh đã đưa người xem tới: của lượt ghé này, không có thì kênh gần nhất trong 30 ngày. Đã tắt đo thì không cho biết. */
export function visitSource(): string {
  if (!allowed()) return 'Không ghi'
  const now = visit().src ?? sourceOf(document.referrer, location.hostname, location.search, navigator.userAgent)
  if (now !== DIRECT) return now
  const old = read<{ src: string; at: number }>(site, 'ux-src')
  return old && typeof old.src === 'string' && Date.now() - old.at < SOURCE_MS ? old.src : DIRECT
}
/** Tài khoản vừa được tạo: đếm một lần, theo kênh đã đưa lượt ghé này tới */
export function joinedUx() {
  if (!view || !allowed() || read<number>(site, 'ux-join')) return
  put(view.page, 'join', visitSource())
  write(site, 'ux-join', 1)
}
/** Bị đưa tới trang đăng nhập: tính cho trang người dùng định mở. Bấm từ lời mời đăng nhập trong trang thì lời mời đó đã được đếm rồi */
function askedLogin(from: View | null) {
  const next = new URLSearchParams(location.search).get('next')
  if (!view || !next?.startsWith('/')) return
  const wanted = pagePattern(next)
  const key = `wall|${wanted}`
  if (view.done.includes(key) || (from?.page === wanted && from.done.includes('wall|'))) return
  view.done.push(key)
  put(wanted, 'wall')
}
const save = () => { if (view) write(tab, 'ux-view', { ...view, at: Date.now() }) }

/** Rời trang: biểu mẫu điền dở là chỗ người dùng bỏ cuộc */
function leave() {
  if (form && !form.sent) once('quit', `${form.name} · ${form.field}`)
  form = null
  save()
}

// ---- Biểu mẫu
let form: { el: HTMLFormElement; name: string; field: string; sent: boolean } | null = null
/** Ô tìm kiếm và bộ lọc không phải biểu mẫu cần điền cho xong */
const isFilter = (f: HTMLFormElement) => f.getAttribute('role') === 'search' || (f.getAttribute('method') ?? '').toLowerCase() === 'get' || !!f.querySelector('input[type="search"]')
function onInput(e: Event) {
  touch()
  const el = e.target
  if (!view || !isField(el) || !el.form || !e.isTrusted || isFilter(el.form)) return
  if (form?.el !== el.form || form.sent) form = { el: el.form, name: formLabel(el.form), field: '', sent: false }
  form.field = fieldLabel(el)
  once('form', form.name)
}
function onSubmit(e: SubmitEvent) {
  const f = e.target as HTMLFormElement
  if (!view) return
  if (form?.el === f) form.sent = true
  if (!isFilter(f)) once('sent', formLabel(f))
  steps((sel) => f.matches(sel))
}
const onInvalid = (e: Event) => { if (isField(e.target)) once('invalid', fieldLabel(e.target)) }

// ---- Bấm
type Burst = { x: number; y: number; t: number; n: number; moved: boolean }
let burst: Burst = { x: 0, y: 0, t: 0, n: 0, moved: false }
/** Nút đang khoá không sinh ra lượt bấm, nên phải nghe từ lúc đặt tay */
function onPress(e: PointerEvent) {
  touch()
  if (!view || e.button !== 0) return
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('button, input, select, a, [aria-disabled]')
  if (!el?.matches(':disabled, [aria-disabled="true"]')) return
  // Đang gửi, đang tải: nút khoá trong chốc lát và đã nói lý do
  if (/^\s*đang /i.test(el.textContent ?? '') || el.closest('[aria-busy="true"]')) return
  once('off', isField(el) ? `Ô ${fieldLabel(el)}` : labelOf(el, view.page))
}
function onClick(e: MouseEvent) {
  if (!view || !(e.target instanceof Element)) return
  const page = view.page
  const t = e.target
  // Hộp đăng nhập có thể do trang tự mở khi người dùng bấm gửi, nên tính cả lượt bấm không phải từ tay người
  if (t.closest('a[data-login]') && location.pathname !== '/login') once('wall')
  if (!e.isTrusted) return
  const pro = t.closest<HTMLElement>('a[data-pro]')
  if (pro) once('pro', scrub(pro.dataset.pro ?? '', 20))

  const active = clickable(t)
  // Ô nhập, nhãn của ô, nút đang chọn sẵn, liên kết mở ở nơi khác: không đổi gì trên trang này là chuyện thường
  if (t.closest('input, select, textarea, label, option, video, audio, canvas, [contenteditable]')) return
  if (active?.matches('[aria-pressed="true"], [aria-selected="true"], [aria-current], [download], a[target="_blank"], a[href^="mailto:"], a[href^="tel:"]')) return
  const el = active ?? looksClickable(t)
  if (active && !active.matches('a[href]')) once('tap', labelOf(active, page))
  if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

  const now = Date.now()
  const same = now - burst.t < RAGE.gapMs && Math.hypot(e.clientX - burst.x, e.clientY - burst.y) <= RAGE.px
  burst = { x: e.clientX, y: e.clientY, t: now, n: same ? burst.n + 1 : 1, moved: same && burst.moved }
  const mine = burst
  const name = labelOf(el, page)
  if (burst.n === RAGE.clicks && !burst.moved) once('rage', name)
  watch(el, name, () => { mine.moved = true; burst.moved = true })
}

let stopWatch: (() => void) | null = null
/** Sau lượt bấm, chờ xem trang có đổi gì không */
function watch(el: HTMLElement, name: string, moved: () => void) {
  stopWatch?.()
  const from = view
  const href = location.href
  const away = el.matches('a[href]') && (el as HTMLAnchorElement).origin === location.origin && (el as HTMLAnchorElement).pathname !== location.pathname
  let changed = false
  const saw = () => { if (!changed) { changed = true; moved() } }
  // Vạch báo đang tải (components/TapProgress.tsx) chỉ là lời hẹn: trang chưa đổi gì thì vẫn tính là chậm hoặc không phản hồi
  const bar = (n: Node) => n instanceof Element && n.matches('.tap-progress')
  const seen = new MutationObserver((list) => {
    if (list.some((m) => m.type !== 'childList' || [...m.addedNodes, ...m.removedNodes].some((n) => !bar(n)))) saw()
  })
  seen.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true })
  const events: [EventTarget, string][] = [[window, 'scroll'], [document, 'focusin'], [document, 'visibilitychange'], [window, 'pagehide'], [window, 'hashchange'], [window, 'blur'], [document, 'selectionchange']]
  const heard = (ev: Event) => { if (ev.type !== 'selectionchange' || !getSelection()?.isCollapsed) if (ev.type !== 'focusin' || ev.target !== el) saw() }
  for (const [on, type] of events) on.addEventListener(type, heard, { capture: true, passive: true })
  const stop = () => { seen.disconnect(); clearTimeout(t1); clearTimeout(t2); for (const [on, type] of events) on.removeEventListener(type, heard, { capture: true }); stopWatch = null }
  const gone = () => view !== from || location.href !== href
  const t1 = setTimeout(() => {
    if (changed || gone()) return stop()
    if (!away) { stop(); once('dead', name) }
  }, DEAD_MS)
  const t2 = setTimeout(() => {
    stop()
    if (view === from && !gone()) { if (!changed) once('dead', name) }
    else if (from && !changed) put(from.page, 'slow', name)
  }, SLOW_MS)
  stopWatch = stop
}

// ---- Thời gian xem, mục đang đọc, lỗi hiện ra
let lastTouch = 0
let lastY = -1
let zoomed = 0
const touch = () => { lastTouch = Date.now() }
function tick() {
  if (!view || document.visibilityState !== 'visible') return
  if (!allowed()) { view = null; return }
  const page = view.page
  const idle = Date.now() - lastTouch > IDLE_MS
  if (!idle) {
    view.sec++
    for (const t of TIME_MARKS) if (view.sec === t) once('time', String(t))
  }
  const y = scrollY
  if (y !== lastY || view.sec < 3) {
    lastY = y
    const reach = ((y + innerHeight) / Math.max(1, document.documentElement.scrollHeight)) * 100
    for (const s of SCROLL_MARKS) if (reach >= s) once('scroll', String(s))
  }
  let now = ''
  for (const h of document.querySelectorAll<HTMLElement>('main h2')) {
    const r = h.getBoundingClientRect()
    if (!r.width || r.height < 2 || r.top > innerHeight * 0.85) continue
    const name = headingName(h.innerText, page)
    if (!name) continue
    once('sec', name)
    if (r.top < innerHeight * 0.5) now = name
  }
  if (!idle) put(page, 'dwell', now || 'Đầu trang')
  for (const x of document.querySelectorAll<HTMLElement>('main .error, main .error-text, dialog[open] .error, main [role="alert"], dialog[open] [role="alert"], main .empty-state')) {
    if (!x.offsetParent && getComputedStyle(x).position !== 'fixed') continue
    const text = scrub(x.innerText, 90)
    if (text) once(x.matches('.empty-state') ? 'empty' : 'err', text)
  }
  // Kết quả bị che bằng lời mời đăng nhập ngay trong trang
  if (document.querySelector('main .paywall a:is([data-login], [href^="/login"])')) once('wall')
  if ((window.visualViewport?.scale ?? 1) > 1.15 && ++zoomed === 2) once('zoom')
  steps()
  if (view.sec % 5 === 0) save()
}
function steps(submitted?: (selector: string) => boolean) {
  if (!view) return
  const v = visit()
  const hits = goalHits(view.page, v.goals, (sel) => !!document.querySelector(sel), submitted)
  for (const h of hits) put(view.page, 'goal', h)
  if (hits.length || Date.now() - v.t > 20_000) write(site, 'ux-visit', { ...v, t: Date.now() })
}

function listen() {
  listening = true
  touch()
  const on = (type: string, fn: (e: never) => void) => document.addEventListener(type, fn as EventListener, { capture: true, passive: true })
  on('pointerdown', onPress)
  on('click', onClick)
  on('input', onInput)
  on('change', onInput)
  on('submit', onSubmit)
  on('invalid', onInvalid)
  on('keydown', touch)
  on('scroll', touch)
  on('pointermove', touch)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { save(); flush() } else touch() })
  window.addEventListener('pagehide', () => { leave(); flush() })
  // Quay lại bằng nút Back của trình duyệt khi trang còn nguyên trong bộ nhớ
  window.addEventListener('pageshow', (e) => { if (e.persisted) { view = null; touch(); startUx(location.pathname) } })
  setInterval(tick, 1000)
}
