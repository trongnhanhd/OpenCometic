'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Hành vi cho các menu <details data-menu> ở đầu trang: đóng khi bấm ra ngoài, khi nhấn Esc, khi mở menu khác
 * và khi chuyển trang.
 */
export default function NavMenus() {
  const pathname = usePathname()

  useEffect(() => {
    const menus = () => [...document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')]
    menus().forEach((d) => (d.open = false))
  }, [pathname])

  useEffect(() => {
    const menus = () => [...document.querySelectorAll<HTMLDetailsElement>('details[data-menu]')]
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement
      if (d.matches?.('[data-menu]') && d.open) menus().forEach((o) => { if (o !== d) o.open = false })
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node
      menus().forEach((d) => { if (d.open && !d.contains(t)) d.open = false })
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') menus().forEach((d) => (d.open = false))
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
