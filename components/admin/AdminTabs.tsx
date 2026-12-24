import NavLink from '@/components/NavLink'
import Icon, { type IconName } from '@/components/Icon'

const TABS: { href: string; label: string; icon: IconName; exact?: boolean; admin?: boolean }[] = [
  { href: '/admin', label: 'Tổng quan', icon: 'bar_chart', exact: true },
  { href: '/admin/kho', label: 'Nguyên liệu, giá, link', icon: 'science', admin: true },
  { href: '/admin/recipes', label: 'Duyệt công thức', icon: 'menu_book' },
  { href: '/admin/don-hang', label: 'Đơn hàng', icon: 'local_shipping', admin: true },
]

/** Bốn mục làm hằng ngày của khu quản trị */
export default function AdminTabs({ isAdmin }: { isAdmin: boolean }) {
  return (
    <nav className="admin-tabs" aria-label="Mục chính">
      {TABS.filter((t) => !t.admin || isAdmin).map((t) => <NavLink key={t.href} href={t.href} exact={t.exact}><Icon name={t.icon} /> <span>{t.label}</span></NavLink>)}
    </nav>
  )
}
