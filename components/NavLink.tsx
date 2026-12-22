'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { onPath } from '@/lib/nav-path'

/** Liên kết menu tự đánh dấu trang đang xem (nền viên thuốc xanh như màn hình mẫu) */
export default function NavLink({ href, exact, also = [], className, children }: { href: string; exact?: boolean; /** các trang khác cũng thuộc mục này */ also?: string[]; className?: string; children: React.ReactNode }) {
  const path = usePathname() ?? '/'
  const active = exact ? path === href : [href, ...also].some((h) => onPath(path, h))
  return (
    <Link href={href} className={[className, active ? 'active' : ''].filter(Boolean).join(' ') || undefined} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  )
}
