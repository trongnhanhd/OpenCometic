/**
 * Lựa chọn của khách về việc báo kết quả quảng cáo cho TikTok, chỉ dùng trên trang đích. Chưa đồng ý thì không tải gì và không gửi gì.
 * Trình duyệt nhớ lựa chọn (localStorage oc-ads-2); đổi lại được ở trang Quyền riêng tư (components/campaign/AdsChoice.tsx).
 */
import { e164, type AdProps } from './campaign.ts'
import { browserSaysNo } from './ux-record.ts'

// Đổi nội dung câu hỏi thì đổi khoá, để ai đã trả lời câu cũ được hỏi lại
const KEY = 'oc-ads-2'
export type AdsChoice = 'yes' | 'no' | null
export const adsChoice = (): AdsChoice => {
  if (browserSaysNo()) return 'no'
  try { const v = localStorage.getItem(KEY); return v === 'yes' || v === 'no' ? v : null } catch { return 'no' }
}
export function setAdsChoice(v: AdsChoice) {
  try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY) } catch { /* trình duyệt chặn bộ nhớ: coi như chưa đồng ý */ }
  // Rút lại đồng ý thì bỏ luôn mã TikTok đã đặt trên trình duyệt này
  if (v === 'no') for (const domain of ['', `; domain=.${location.hostname.replace(/^www\./, '')}`]) document.cookie = `_ttp=; path=/; max-age=0${domain}`
  window.dispatchEvent(new Event(KEY))
}
export const listenAds = (cb: () => void) => { window.addEventListener(KEY, cb); return () => window.removeEventListener(KEY, cb) }

type Queue = unknown[] & Record<string, unknown>
type Ttq = Queue & { track: (event: string, data: object, options: { event_id: string }) => void; identify: (who: object) => void; page: () => void }
type PixelWindow = Window & { ttq?: Ttq; TiktokAnalyticsObject?: string }
const METHODS = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
let clickId: string | undefined

/** Tải Pixel theo đoạn mã TikTok đưa ra: lệnh gọi trước khi tệp về tới nơi được xếp hàng chờ */
export function loadPixel(id: string) {
  const w = window as PixelWindow
  clickId ??= new URLSearchParams(location.search).get('ttclid') ?? undefined
  if (w.ttq) return
  const src = 'https://analytics.tiktok.com/i18n/pixel/events.js'
  const own: Record<string, Queue> = { [id]: Object.assign([] as unknown as Queue, { _u: src }) }
  const setAndDefer = (q: Queue, m: string) => { q[m] = (...args: unknown[]) => { q.push([m, ...args]) } }
  const fill = (q: Queue) => { for (const m of METHODS) setAndDefer(q, m); return q }
  const ttq = fill([] as unknown as Queue) as Ttq
  Object.assign(ttq, { methods: METHODS, setAndDefer, instance: (x: string) => fill(own[x] ?? ([] as unknown as Queue)), _i: own, _t: { [id]: Date.now() }, _o: { [id]: {} } })
  w.TiktokAnalyticsObject = 'ttq'
  w.ttq = ttq
  const s = document.createElement('script')
  s.async = true
  s.src = `${src}?sdkid=${encodeURIComponent(id)}&lib=ttq`
  document.head.append(s)
  ttq.page()
  // Chỉ trang đích được đo: rời trang bằng một lần tải mới, để Pixel không theo sang trang khác
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]')
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.dataset.pro != null || a.dataset.login != null) return
    if (a.origin !== location.origin || (a.pathname === location.pathname && a.search === location.search)) return
    e.preventDefault()
    e.stopPropagation()
    location.assign(a.href)
  }, true)
}

/** Kèm vào Server Action để máy chủ gửi cùng sự kiện; null khi khách chưa đồng ý */
export function adsContext() {
  if (adsChoice() !== 'yes' || !(window as PixelWindow).ttq) return null
  const ttp = document.cookie.match(/(?:^|; )_ttp=([^;]+)/)?.[1]
  return { ttclid: clickId, ttp, url: location.href }
}
export function adsTrack(event: string, event_id: string, props: AdProps) {
  if (adsChoice() === 'yes') (window as PixelWindow).ttq?.track(event, props, { event_id })
}

const sha256 = async (v: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))].map((b) => b.toString(16).padStart(2, '0')).join('')
/** Email và số Zalo được mã hoá ngay trên máy khách rồi mới đưa cho Pixel; gọi trước adsTrack. Cùng cách mã hoá với hashWho ở lib/tiktok-events.ts */
export async function adsIdentify(email: string, phone?: string | null) {
  const { ttq } = window as PixelWindow
  if (adsChoice() !== 'yes' || !ttq) return
  try {
    ttq.identify({ email: await sha256(email.trim().toLowerCase()), ...(phone && { phone_number: await sha256(e164(phone)) }) })
  } catch { /* trang không chạy qua https thì trình duyệt không cho mã hoá: bỏ qua phần đối chiếu */ }
}
