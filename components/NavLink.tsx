'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Liên kết menu tự đánh dấu trang đang xem (nền viên thuốc xanh như màn hình mẫu) */
export default function NavLink({ href, exact, className, children }: { href: string; exact?: boolean; className?: string; children: React.ReactNode }) {
  const path = usePathname() ?? '/'
  const active = exact || href === '/' ? path === href || (href === '/' && path.startsWith('/recipes')) : path === href || path.startsWith(href + '/')
  return (
    <Link href={href} className={[className, active ? 'active' : ''].filter(Boolean).join(' ') || undefined} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  )
}
