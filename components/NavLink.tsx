'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import { menuKeyOf } from '@/lib/features'
import { onPath } from '@/lib/nav-path'

/** Liên kết menu tự đánh dấu trang đang xem (nền viên thuốc xanh như màn hình mẫu). Trang riêng đã nằm trong một nhóm menu (/my/skin, /my/collections) thì nhóm đó sáng, không phải Của tôi. */
export default function NavLink({ href, exact, also = [], className, children }: { href: string; exact?: boolean; /** các trang khác cũng thuộc mục này */ also?: string[]; className?: string; children: React.ReactNode }) {
  const path = usePathname() ?? '/'
  const active = exact ? path === href : [href, ...also].some((h) => onPath(path, h)) && (href !== '/my' || !menuKeyOf(path))
  return (
    <Link href={href} className={[className, active ? 'active' : ''].filter(Boolean).join(' ') || undefined} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  )
}
