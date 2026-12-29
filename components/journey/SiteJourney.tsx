'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { draftJourney, openJourney, startJourney, type Journey } from '@/lib/journey'
import { mapHidden, recipeOf } from '@/lib/site-map'
import { NEW_TRIP } from '@/lib/trip'
import JourneyBar from './JourneyBar'
import type { OpenDraft } from './OwnMap'
import { DRAFT_KEY, LAST_KEY, useFiled, useTrips } from './trip-store'

/** slug, title: công thức đang theo; bỏ trống khi không có gì đang làm dở */
type Current = { slug?: string; title?: string; /** công thức của người khác */ foreign?: boolean; /** công thức đã hỏi máy chủ để có bản đồ này */ asked?: string; journey: Journey } | null
const FRESH_MS = 20_000
const DRAFT_MS = 12 * 3600_000
const START = startJourney()
/** Vừa lưu hồ sơ: bản đồ trống, mời làm công thức mới */
const RENEWED = startJourney({ rest: true })
/** Trang có bản đồ riêng: việc làm ở đó có thể đổi tiến độ, nên trang sau phải đọc lại */
const OWN = /^\/(recipes\/|my\/(batches|pif)(\/|$))/

const read = (key: string) => { try { return localStorage.getItem(key) ?? '' } catch { return '' } }
/** Bản đang soạn ở thẻ khác; để quá lâu thì coi như đã bỏ */
const readDraft = () => {
  const raw = read(DRAFT_KEY)
  try { return raw && Date.now() - (JSON.parse(raw) as { at: number }).at < DRAFT_MS ? raw : '' } catch { return '' }
}
const still = () => () => {}
const listen = (cb: () => void) => { window.addEventListener('storage', cb); return () => window.removeEventListener('storage', cb) }

/**
 * Bản đồ ở các trang chưa có bản đồ riêng (trừ trang quản lý, tài khoản, bán hàng, xem mapHidden): bám theo công thức đang xem, của mình hay của người khác,
 * rồi công thức mới đang soạn ở thẻ khác, rồi công thức của lần làm việc này, rồi công thức mình soạn gần nhất. Chưa có công thức nào, hoặc vừa làm xong, thì là bản đồ mời tạo công thức mới. Vừa lưu hồ sơ cũng vậy, cho tới khi mở một công thức khác.
 */
export default function SiteJourney({ signedIn }: { signedIn: boolean }) {
  const path = usePathname()
  const slug = recipeOf(path)
  const { cur } = useTrips()
  /** Công thức của lần làm việc này; đang mở trang công thức nào thì theo công thức đó */
  const trip = cur === NEW_TRIP ? '' : cur
  const follow = slug || trip
  const renewed = useFiled() && !follow
  // Lượt vẽ đầu chưa đọc được đường đi trên máy này, ghi ngay thì mất công thức đang theo
  const ready = useSyncExternalStore(still, () => true, () => false)
  const [current, setCurrent] = useState<Current | undefined>(undefined)
  const loaded = useRef({ at: 0, slug: '', last: '' })
  const raw = useSyncExternalStore(listen, readDraft, () => '')
  const draft = useMemo(() => {
    if (!raw) return null
    const d = JSON.parse(raw) as OpenDraft
    return { title: d.title, journey: draftJourney(d.stops) }
  }, [raw])
  const hidden = mapHidden(path)
  useEffect(() => {
    if (!signedIn || hidden || renewed) return
    const own = OWN.test(path)
    if (own) loaded.current.at = 0
    const ctl = new AbortController()
    const load = () => {
      if (own && document.querySelector('[data-own-map]')) return
      const last = trip || read(LAST_KEY)
      if (Date.now() - loaded.current.at < FRESH_MS && loaded.current.slug === slug && loaded.current.last === last) return
      fetch(`/my/ban-do?${new URLSearchParams({ slug, last })}`, { signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Current>) : null))
        .then((c) => { loaded.current = { at: own ? 0 : Date.now(), slug, last }; setCurrent(c && { ...c, asked: slug || last }) })
        .catch(() => { /* mất mạng: giữ bản đồ đang có, chưa có thì hiện bản đồ giới thiệu */ if (!ctl.signal.aborted) setCurrent((c) => c ?? null) })
    }
    // Vừa chuyển trang thì dấu bản đồ riêng của trang cũ có thể còn nằm lại, nên chờ một nhịp rồi mới xem
    const timer = setTimeout(load, own ? 400 : 0)
    return () => { clearTimeout(timer); ctl.abort() }
  }, [path, slug, trip, signedIn, hidden, renewed])
  if (hidden) return null
  if (signedIn && draft && !slug) return <JourneyBar key={path} journey={draft.journey} name={draft.title || 'Công thức mới'} trip={NEW_TRIP} className="site" />
  if (signedIn && renewed) return <JourneyBar key={path} journey={RENEWED} className="site" />
  // Khách, hoặc tiến độ của công thức này chưa tải xong: đường đi vẫn hiện ngay, không đợi máy chủ
  // Máy chủ đã trả lời mà không theo công thức này nữa (đã kết thúc, đã xoá) thì theo câu trả lời, không mời đọc lại từ đầu
  const dropped = !slug && !!current && current.asked === follow
  if (follow && (!signedIn || (current?.slug !== follow && !dropped))) return <JourneyBar key={path} journey={openJourney(follow)} slug={follow} foreign guest={!signedIn} className="site" />
  // Đang đọc lần đầu thì chưa hiện gì, chỉ giữ chỗ để nội dung không nhảy khi bản đồ hiện ra
  if (signedIn && current === undefined) return <span className="jbar site" hidden />
  return <JourneyBar key={path} track={ready} journey={current?.journey ?? START} name={current?.title} slug={current?.slug} foreign={current?.foreign} guest={!signedIn} className="site" />
}
