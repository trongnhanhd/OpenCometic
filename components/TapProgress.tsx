'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

/** Trang mở nhanh hơn mức này thì không hiện vạch, để khỏi nháy */
const WAIT_MS = 120
/** Quá lâu mà địa chỉ vẫn không đổi (mất mạng, hoặc được đưa về đúng trang cũ) thì cất vạch */
const GIVE_UP_MS = 15_000

/**
 * Vạch chạy ở mép trên màn hình trong lúc trang kế tiếp đang tải: trang mở chậm thì người dùng vẫn biết cú bấm đã nhận.
 * Nghe chung mọi liên kết trong trang nên không phải gắn vào từng nút.
 */
export default function TapProgress() {
  const url = `${usePathname()}?${useSearchParams()}`
  // Địa chỉ lúc bấm: trang mới hiện ra thì địa chỉ đổi và vạch tự mất
  const [from, setFrom] = useState<string | null>(null)
  const now = useRef(url)
  useEffect(() => { now.current = url }, [url])

  useEffect(() => {
    let wait = 0
    let giveUp = 0
    const stop = () => { window.clearTimeout(wait); window.clearTimeout(giveUp); setFrom(null) }
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      // Mở thẻ mới, tải tệp, hộp đăng nhập ngay trong trang: trang này đứng yên nên không báo
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.login) return
      if (a.origin !== window.location.origin || a.pathname.startsWith('/api/')) return
      if (a.pathname === window.location.pathname && a.search === window.location.search) return
      stop()
      const start = now.current
      wait = window.setTimeout(() => { if (now.current === start) setFrom(start) }, WAIT_MS)
      giveUp = window.setTimeout(stop, GIVE_UP_MS)
    }
    document.addEventListener('click', onClick, true)
    // Bấm Quay lại: trình duyệt có thể đưa về nguyên trang cũ, kèm cả vạch đang chạy
    window.addEventListener('pageshow', stop)
    return () => {
      stop()
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('pageshow', stop)
    }
  }, [])

  return from === url ? <div className="tap-progress" role="status"><span className="sr-only">Đang mở trang</span></div> : null
}
