'use client'

import Link from '@/components/Link'
import { usePathname, useSearchParams } from 'next/navigation'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import { useMarketOpen } from '@/components/MarketContext'
import TabStrip from '@/components/TabStrip'
import { requiresLogin } from '@/lib/login-gate'
import { barTabOf, barTabs, sectionOf } from '@/lib/sections'

/** Luống hoa mọc ở cuối hàng tab, mỗi khu một luống để nhận ra mình đang ở khu nào */
const BED: Record<string, string[]> = {
  'cong-thuc': ['hoa-hong', 'la-thom', 'tra-hoa', 'hoa-hong'], tao: ['oai-huong', 'cam', 'oai-huong', 'sa'], 'tra-cuu': ['nha-dam', 'rau-ma', 'tra-xanh', 'nha-dam'],
  'lan-da': ['hoa-mo', 'cuc-la-ma', 'hoa-mo', 'rau-ma'], mua: ['cam', 'qua-bo', 'xoai', 'o-liu'], hoc: ['lua', 'cuc-kim-tien', 'lua', 'canh-hat'],
  'cong-dong': ['huong-duong', 'cuc-la-ma', 'cuc-kim-tien', 'huong-duong'], xuong: ['oai-huong', 'la-thom', 'oai-huong', 'ca-cao'], 'ban-hang': ['ca-phe', 'cuc-kim-tien', 'ca-phe', 'dua'],
  'tai-khoan': ['nu-sen', 'hoa-sen', 'nu-sen', 'rau-ma'], 'du-an': ['hoa-sen', 'rau-ma', 'nu-sen', 'hoa-sen'],
}

/** Hàng tab của khu đang xem (lib/sections.ts), nằm trên tiêu đề ở mọi trang thuộc khu đó. Trang chi tiết không có: ở đó dùng đường dẫn. */
export default function SectionTabs({ loggedIn }: { loggedIn: boolean }) {
  const here = sectionOf(usePathname() ?? '/', useSearchParams())
  const open = useMarketOpen()
  if (!here) return null
  const { section, tab } = here
  const shown = barTabOf(section, tab)
  const tabs = barTabs(section).filter((t) => t === shown || !t.needs || open[t.needs])
  if (tabs.length < 2 && !section.mine) return null
  return (
    <TabStrip className="section-tabs no-print" label={section.label} current={shown.href}>
      {section.mine && <Link prefetch={false} href="/my" className="section-back"><Icon name="arrow_back" /> Của tôi</Link>}
      {tabs.map((t) => {
        const body = <><Icon name={t.icon} /> {t.label}{t.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</>
        return !loggedIn && t !== shown && (t.member || requiresLogin(t.href))
          ? <LoginLink key={t.href} why="tab" next={t.href}>{body}</LoginLink>
          : <Link key={t.href} prefetch={false} href={t.href} aria-current={t === shown ? 'page' : undefined}>{body}</Link>
      })}
      {BED[section.key] && <span className="section-bed" aria-hidden="true">{BED[section.key].map((id, i) => <Plant key={i} id={id} />)}</span>}
    </TabStrip>
  )
}
