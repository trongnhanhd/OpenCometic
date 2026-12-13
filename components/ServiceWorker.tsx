'use client'

import { useEffect } from 'react'

/** Đăng ký service worker ở bản production để xem lại trang đã mở khi mất mạng. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])
  return null
}
