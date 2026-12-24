'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/** Hàng tab cuộn ngang trên màn hẹp: khi mở trang thì cuộn tới tab đang chọn. Chỉ cuộn trong hàng, trang đứng yên. */
export default function TabStrip({ current, className, label, children }: { /** đổi giá trị này là đổi tab */ current: string; className: string; label: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const on = nav.current?.querySelector<HTMLElement>('[aria-current]')
    if (nav.current && on) nav.current.scrollLeft = on.offsetLeft - nav.current.offsetLeft - (nav.current.clientWidth - on.offsetWidth) / 2
  }, [current])
  return <nav ref={nav} className={className} aria-label={label}>{children}</nav>
}
