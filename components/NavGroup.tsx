'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, type MouseEvent, type KeyboardEvent } from 'react'
import Icon from '@/components/Icon'
import { menuKeyOf, type Menu } from '@/lib/features'
import { menuEn } from '@/lib/en-nav'
import { useEn } from '@/components/T'
import { onPath } from '@/lib/nav-path'

/** Máy tính có chuột: bấm icon là vào thẳng trang đầu của nhóm, rê chuột để xem danh sách. Màn hình cảm ứng: bấm để mở danh sách. */
const DESKTOP = '(hover: hover) and (min-width: 901px)'

/** Một nhóm tính năng trên menu chính: icon + tên ngắn, mở ra danh sách tính năng của nhóm */
export default function NavGroup({ group }: { group: Menu }) {
  const en = useEn()
  const { key, label, icon, items } = en ? menuEn(group) : group
  const path = usePathname() ?? '/'
  const hit = (href: string) => onPath(path, href)
  const active = menuKeyOf(path) === key
  const ref = useRef<HTMLDetailsElement>(null)
  const desktop = () => typeof window !== 'undefined' && window.matchMedia(DESKTOP).matches
  const setOpen = (open: boolean) => { if (ref.current) ref.current.open = open }
  // Icon là một liên kết thật tới trang đầu của nhóm, nên bấm là chuyển trang ngay cả khi JavaScript chưa tải xong.
  // Màn hình cảm ứng không rê chuột được nên bấm là mở danh sách.
  const onClick = (e: MouseEvent) => {
    if (desktop()) { setOpen(false); return }
    e.preventDefault()
    setOpen(!ref.current?.open)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    // Bàn phím: Enter vào trang đầu (như bấm chuột), mũi tên xuống mở danh sách
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); ref.current?.querySelector<HTMLAnchorElement>('.nav-panel a')?.focus() }
  }
  return (
    <details
      ref={ref}
      className={`nav-drop nav-group${active ? ' active' : ''}`}
      data-menu
      onMouseEnter={() => desktop() && setOpen(true)}
      onMouseLeave={() => desktop() && setOpen(false)}
    >
      <summary onKeyDown={onKeyDown}>
        <Link href={items[0]?.href ?? '/'} onClick={onClick} aria-label={en ? `${label}: go to ${items[0]?.label ?? ''}` : `${label}: vào ${items[0]?.label ?? ''}`} title={en ? `${label}: click for ${items[0]?.label ?? ''}, hover to see the whole group` : `${label}: bấm để vào ${items[0]?.label ?? ''}, rê chuột để xem cả nhóm`}>
          <Icon name={icon} /><span className="nav-group-label">{label}</span>
        </Link>
      </summary>
      <div className="nav-panel group-panel">
        {items.map((f) => (
          <Link key={f.key} href={f.href} onClick={() => setOpen(false)} className={hit(f.href) ? 'active' : undefined} aria-current={hit(f.href) ? 'page' : undefined}>
            <span className="group-item-title">{f.label}{f.pro && <span className="mega-pro" title={en ? 'Pro plan' : 'Gói Pro'}> ✦</span>}</span>
            <span className="group-item-desc">{f.desc}</span>
          </Link>
        ))}
      </div>
    </details>
  )
}
