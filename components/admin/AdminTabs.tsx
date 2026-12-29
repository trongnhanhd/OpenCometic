'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import Icon from '@/components/Icon'
import TabStrip from '@/components/TabStrip'
import type { Role } from '@/lib/admin-gate'
import { adminNav, adminPlace } from '@/lib/admin-nav'

/** Bốn mục của khu quản trị, bên dưới là các trang trong mục đang mở */
export default function AdminTabs({ role }: { role: Role }) {
  const groups = adminNav(role)
  const here = adminPlace(usePathname() ?? '/admin', groups)
  return (
    <>
      <nav className="admin-tabs" aria-label="Khu quản trị">
        {groups.map((g) => (
          <Link key={g.key} prefetch={false} href={g.items[0].href} className={g === here?.group ? 'active' : undefined} aria-current={g === here?.group ? 'true' : undefined}>
            <Icon name={g.icon} /> <span>{g.label}</span>
          </Link>
        ))}
      </nav>
      {here && here.group.items.length > 1 && (
        <TabStrip className="section-tabs" label={here.group.label} current={here.item.href}>
          {here.group.items.map((i) => (
            <Link key={i.href} prefetch={false} href={i.href} aria-current={i === here.item ? 'page' : undefined}><Icon name={i.icon} /> {i.label}</Link>
          ))}
        </TabStrip>
      )}
    </>
  )
}
