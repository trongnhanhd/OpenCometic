'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { startJourney, type Journey } from '@/lib/journey'
import JourneyBar from './JourneyBar'
import { LAST_KEY } from './OwnMap'

type Current = { slug: string; title: string; journey: Journey } | null
/** Trang quản trị, đăng nhập, bản in và bản tiếng Anh không có bản đồ */
const HIDDEN = /^\/(admin|login|offline|en)(\/|$)|\/print$/
const FRESH_MS = 20_000
const START = startJourney()

/**
 * Bản đồ ở mọi trang chưa có bản đồ riêng: bám theo công thức đang xem, hoặc công thức làm dở gần nhất.
 * Chưa có công thức nào thì là bản đồ giới thiệu chín chặng.
 */
export default function SiteJourney({ signedIn }: { signedIn: boolean }) {
  const path = usePathname()
  const hidden = HIDDEN.test(path)
  const slug = path.match(/^\/recipes\/([^/]+)/)?.[1] ?? ''
  const [current, setCurrent] = useState<Current | undefined>(undefined)
  const loaded = useRef({ at: 0, slug: '' })
  useEffect(() => {
    if (!signedIn || hidden) return
    // Trang có bản đồ riêng: việc làm ở đó có thể đổi tiến độ, nên trang sau phải đọc lại
    if (document.querySelector('[data-own-map]')) { loaded.current.at = 0; return }
    if (Date.now() - loaded.current.at < FRESH_MS && loaded.current.slug === slug) return
    let last = ''
    try { last = localStorage.getItem(LAST_KEY) ?? '' } catch { /* chế độ riêng tư: lấy công thức sửa gần nhất */ }
    const ctl = new AbortController()
    fetch(`/my/ban-do?${new URLSearchParams({ slug: decodeURIComponent(slug), last })}`, { signal: ctl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Current>) : null))
      .then((c) => { loaded.current = { at: Date.now(), slug }; setCurrent(c) })
      .catch(() => { /* mất mạng: giữ bản đồ đang có */ })
    return () => ctl.abort()
  }, [path, slug, signedIn, hidden])
  if (hidden) return null
  // Đang đọc lần đầu thì chưa hiện gì, chỉ giữ chỗ để nội dung không nhảy khi bản đồ hiện ra
  if (signedIn && current === undefined) return <span className="jbar site" hidden />
  return current
    ? <JourneyBar key={path} journey={current.journey} name={current.title} className="site" />
    : <JourneyBar key={path} journey={START} className="site" />
}
