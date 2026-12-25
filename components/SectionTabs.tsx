'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import { useMarketOpen } from '@/components/MarketContext'
import TabStrip from '@/components/TabStrip'
import { requiresLogin } from '@/lib/login-gate'
import { sectionOf } from '@/lib/sections'

/** Hàng tab của khu đang xem (lib/sections.ts), nằm trên tiêu đề ở mọi trang thuộc khu đó. Trang chi tiết không có: ở đó dùng đường dẫn. */
export default function SectionTabs({ loggedIn }: { loggedIn: boolean }) {
  const here = sectionOf(usePathname() ?? '/', useSearchParams())
  const open = useMarketOpen()
  if (!here) return null
  const { section, tab } = here
  const tabs = section.tabs.filter((t) => t === tab || !t.needs || open[t.needs])
  if (tabs.length < 2 && !section.mine) return null
  return (
    <TabStrip className="section-tabs no-print" label={section.label} current={tab.href}>
      {section.mine && <Link prefetch={false} href="/my" className="section-back"><Icon name="arrow_back" /> Của tôi</Link>}
      {tabs.map((t) => {
        const body = <><Icon name={t.icon} /> {t.label}{t.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</>
        return !loggedIn && t !== tab && (t.member || requiresLogin(t.href))
          ? <LoginLink key={t.href} why="tab" next={t.href}>{body}</LoginLink>
          : <Link key={t.href} prefetch={false} href={t.href} aria-current={t === tab ? 'page' : undefined}>{body}</Link>
      })}
    </TabStrip>
  )
}
