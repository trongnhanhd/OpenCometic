'use client'

import { useEffect } from 'react'

export const LAST_KEY = 'oc-cong-thuc'

/** Đánh dấu trang đã có bản đồ riêng (bản đồ chung tự ẩn) và nhớ công thức đang làm để các trang khác bám theo */
export default function OwnMap({ slug }: { slug?: string }) {
  useEffect(() => {
    if (!slug) return
    try { localStorage.setItem(LAST_KEY, slug) } catch { /* chế độ riêng tư */ }
  }, [slug])
  return <span data-own-map hidden />
}
