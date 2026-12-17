'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, type MouseEvent, type KeyboardEvent } from 'react'
import Icon, { type IconName } from '@/components/Icon'

type Item = { key: string; href: string; label: string; desc: string; pro: boolean }

/** Máy tính có chuột: bấm icon là vào thẳng trang đầu của nhóm, rê chuột để xem danh sách. Điện thoại, menu thu gọn: bấm để mở danh sách. */
const DESKTOP = '(hover: hover) and (min-width: 901px)'

/** Một nhóm tính năng trên thanh đầu trang: icon + tên ngắn, mở ra danh sách tính năng của nhóm */
export default function NavGroup({ label, short, icon, desc, items, align }: { label: string; short: string; icon: IconName; desc: string; items: Item[]; align?: 'right' }) {
  const path = usePathname() ?? '/'
  const hit = (href: string) => (href === '/' ? path === '/' || path.startsWith('/recipes') : path === href || path.startsWith(href + '/'))
  const active = items.some((i) => hit(i.href))
  const ref = useRef<HTMLDetailsElement>(null)
  const desktop = () => typeof window !== 'undefined' && window.matchMedia(DESKTOP).matches
  const setOpen = (open: boolean) => { if (ref.current) ref.current.open = open }
  // Icon là một liên kết thật tới trang đầu của nhóm, nên bấm là chuyển trang ngay cả khi JavaScript chưa tải xong.
  // Riêng menu thu gọn trên điện thoại (body.nav-open): bấm để mở danh sách như cũ.
  const onClick = (e: MouseEvent) => {
    if (!document.body.classList.contains('nav-open')) { setOpen(false); return }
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
        <Link href={items[0]?.href ?? '/'} onClick={onClick} aria-label={`${label}: vào ${items[0]?.label ?? ''}`} title={`${label}: bấm để vào ${items[0]?.label ?? ''}, rê chuột để xem cả nhóm`}>
          <Icon name={icon} /><span className="nav-group-label">{short}</span>
        </Link>
      </summary>
      <div className={`nav-panel group-panel${align === 'right' ? ' right' : ''}`}>
        <div className="group-panel-head"><Icon name={icon} /><span><strong>{label}</strong><span className="tiny muted block">{desc}</span></span></div>
        {items.map((f) => (
          <Link key={f.key} href={f.href} onClick={() => setOpen(false)} className={hit(f.href) ? 'active' : undefined} aria-current={hit(f.href) ? 'page' : undefined}>
            <span className="group-item-title">{f.label}{f.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</span>
            <span className="group-item-desc">{f.desc}</span>
          </Link>
        ))}
      </div>
    </details>
  )
}
