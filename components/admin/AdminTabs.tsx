'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import Icon from '@/components/Icon'
import TabStrip from '@/components/TabStrip'
import type { Role } from '@/lib/admin-gate'
import { adminNav, adminPage, adminPlace } from '@/lib/admin-nav'

/** Số việc đang chờ, đứng cạnh tên mục */
const Waiting = ({ n }: { n: number }) => (n > 0 ? <span className="count-badge">{n > 99 ? '99+' : n}<span className="sr-only"> việc đang chờ</span></span> : null)

/** Bốn mục của khu quản trị, bên dưới là các trang trong mục đang mở */
export default function AdminTabs({ role, work }: { role: Role; /** số việc theo trang */ work: Record<string, number> }) {
  const groups = adminNav(role)
  const here = adminPlace(usePathname() ?? '/admin', groups)
  const waiting = (href: string) => work[adminPage(href)] ?? 0
  // Đếm lượt mở từng trang để sau này xếp lại thứ tự theo số liệu thật; chỉ có tên trang, không ghi ai mở
  const open = here && adminPage(here.item.href)
  useEffect(() => {
    if (open) navigator.sendBeacon('/api/admin-open', open)
  }, [open])
  return (
    <>
      <nav className="admin-tabs" aria-label="Khu quản trị">
        {groups.map((g) => (
          <Link key={g.key} prefetch={false} href={g.items[0].href} className={g === here?.group ? 'active' : undefined} aria-current={g === here?.group ? 'true' : undefined}>
            <Icon name={g.icon} /> <span>{g.label}</span><Waiting n={g.items.reduce((n, i) => n + waiting(i.href), 0)} />
          </Link>
        ))}
      </nav>
      {here && here.group.items.length > 1 && (
        <TabStrip className="section-tabs" label={here.group.label} current={here.item.href}>
          {here.group.items.map((i) => (
            <Link key={i.href} prefetch={false} href={i.href} aria-current={i === here.item ? 'page' : undefined}><Icon name={i.icon} /> {i.label}<Waiting n={waiting(i.href)} /></Link>
          ))}
        </TabStrip>
      )}
    </>
  )
}
