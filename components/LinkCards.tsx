import Link from '@/components/Link'
import Icon from '@/components/Icon'
import type { SectionTab } from '@/lib/sections'

/** Các lối vào của một thẻ: cả ô bấm được. Dùng ở trang Của tôi và trang Nhóm nguyên liệu. */
export default function LinkCards({ links }: { links: SectionTab[] }) {
  return (
    <ul className="my-links">
      {links.map((l) => (
        <li key={l.href}><Link prefetch={false} href={l.href}><Icon name={l.icon} className="tile-icon" /><span><strong>{l.label}{l.pro && <span className="mega-pro" title="Gói Pro"> ✦</span>}</strong><span className="small muted">{l.hint}</span></span></Link></li>
      ))}
    </ul>
  )
}
