'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'

type Item = { key: string; href: string; label: string; desc: string; pro: boolean }

/** Một nhóm tính năng trên thanh đầu trang: icon + tên ngắn, mở ra danh sách tính năng của nhóm */
export default function NavGroup({ label, short, icon, desc, items, align }: { label: string; short: string; icon: IconName; desc: string; items: Item[]; align?: 'right' }) {
  const path = usePathname() ?? '/'
  const hit = (href: string) => (href === '/' ? path === '/' || path.startsWith('/recipes') : path === href || path.startsWith(href + '/'))
  const active = items.some((i) => hit(i.href))
  return (
    <details className={`nav-drop nav-group${active ? ' active' : ''}`} data-menu>
      <summary aria-label={label}><Icon name={icon} /><span className="nav-group-label">{short}</span></summary>
      <div className={`nav-panel group-panel${align === 'right' ? ' right' : ''}`}>
        <div className="group-panel-head"><Icon name={icon} /><span><strong>{label}</strong><span className="tiny muted block">{desc}</span></span></div>
        {items.map((f) => (
          <Link key={f.key} href={f.href} className={hit(f.href) ? 'active' : undefined} aria-current={hit(f.href) ? 'page' : undefined}>
            <span className="group-item-title">{f.label}{f.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</span>
            <span className="group-item-desc">{f.desc}</span>
          </Link>
        ))}
      </div>
    </details>
  )
}
