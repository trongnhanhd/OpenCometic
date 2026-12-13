'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Hành vi cho các menu <details data-menu> ở đầu trang: đóng khi bấm ra ngoài, khi nhấn Esc, khi mở menu khác
 * và khi chuyển trang. Menu điện thoại (.nav-mobile) bật / tắt lớp nav-open trên <body>.
 */
export default function NavMenus() {
  const pathname = usePathname()

  useEffect(() => {
    const menus = () => [...document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')]
    menus().forEach((d) => (d.open = false))
    document.body.classList.remove('nav-open')
  }, [pathname])

  useEffect(() => {
    const menus = () => [...document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')]
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement
      if (d.classList.contains('nav-mobile')) document.body.classList.toggle('nav-open', d.open)
      else if (d.open) menus().forEach((o) => { if (o !== d && !o.classList.contains('nav-mobile')) o.open = false })
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node
      menus().forEach((d) => {
        if (d.open && !d.contains(t) && !(d.classList.contains('nav-mobile') && document.querySelector('.site-nav')?.contains(t))) d.open = false
      })
      if (!document.querySelector<HTMLDetailsElement>('details.nav-mobile')?.open) document.body.classList.remove('nav-open')
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        menus().forEach((d) => (d.open = false))
        document.body.classList.remove('nav-open')
      }
    }
    document.addEventListener('toggle', onToggle, true)
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('toggle', onToggle, true)
      document.removeEventListener('click', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])
  return null
}
