'use client'

import { useEffect } from 'react'
import type { Stop } from '@/lib/journey'
import { NEW_TRIP, restart } from '@/lib/trip'
import { updateTrips } from './trip-store'

export const LAST_KEY = 'oc-cong-thuc'
/** Công thức mới đang soạn, chưa lưu: để bản đồ ở các thẻ trình duyệt khác bám theo */
export const DRAFT_KEY = 'oc-dang-soan'
export type OpenDraft = { title: string; stops: Pick<Stop, 'key' | 'done' | 'now'>[] }

const write = (key: string, value: string | null) => {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* chế độ riêng tư */ }
}

/** Đánh dấu trang đã có bản đồ riêng (bản đồ chung tự ẩn). slug: công thức do chính người dùng soạn, để lần làm việc sau bản đồ mời làm tiếp. */
export default function OwnMap({ slug, draft }: { slug?: string; draft?: OpenDraft }) {
  useEffect(() => { if (slug) write(LAST_KEY, slug) }, [slug])
  // Trình soạn vừa mở với tờ trắng: đường đi của bản bỏ dở trước đó không còn đúng
  const blank = !slug && !!draft
  useEffect(() => { if (blank) updateTrips((t) => restart(t, NEW_TRIP)) }, [blank])
  const text = draft ? JSON.stringify(draft) : ''
  useEffect(() => { if (text) write(DRAFT_KEY, JSON.stringify({ at: Date.now(), ...JSON.parse(text) })) }, [text])
  // Rời trình soạn (đã lưu, sang trang khác hay đóng thẻ) thì bản đồ thôi bám theo bản chưa lưu
  const drafting = !!draft
  useEffect(() => {
    if (!drafting) return
    const clear = () => write(DRAFT_KEY, null)
    window.addEventListener('pagehide', clear)
    return () => { window.removeEventListener('pagehide', clear); clear() }
  }, [drafting])
  return <span data-own-map hidden />
}
