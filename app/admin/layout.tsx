import type { ReactNode } from 'react'
import { getViewer } from '@/lib/supabase/server'
import NavLink from '@/components/NavLink'
import Icon, { type IconName } from '@/components/Icon'

/** Khung chung khu quản trị: thanh điều hướng các mục kiểm duyệt (chỉ hiện với điều hành viên / quản trị viên). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { isStaff, isAdmin } = await getViewer()
  if (!isStaff) return <>{children}</>
  const items: { href: string; label: string; icon: IconName; exact?: boolean; admin?: boolean }[] = [
    { href: '/admin', label: 'Tổng quan', icon: 'gavel', exact: true },
    { href: '/admin/recipes', label: 'Công thức', icon: 'menu_book' },
    { href: '/admin/warnings', label: 'Cảnh báo', icon: 'health_and_safety' },
    { href: '/admin/reports', label: 'Báo cáo', icon: 'warning' },
    { href: '/admin/community', label: 'Cộng đồng', icon: 'forum' },
    { href: '/admin/photos', label: 'Ảnh', icon: 'face' },
    { href: '/admin/ingredients', label: 'Nguyên liệu', icon: 'science' },
    { href: '/admin/guides', label: 'Hướng dẫn', icon: 'biotech' },
    { href: '/admin/suppliers', label: 'Cửa hàng', icon: 'storefront' },
    { href: '/admin/requests', label: 'Độc quyền', icon: 'auto_awesome' },
    { href: '/admin/premium', label: 'Gói Pro, Business', icon: 'payments', admin: true },
    { href: '/admin/shops', label: 'Business', icon: 'workspace_premium' },
    { href: '/admin/disputes', label: 'Khiếu nại', icon: 'local_shipping' },
    { href: '/admin/promotions', label: 'Khuyến mãi', icon: 'sell', admin: true },
    { href: '/admin/bo-kit', label: 'Bán bộ kit', icon: 'inventory_2', admin: true },
    { href: '/admin/link-mua', label: 'Link mua', icon: 'shopping_cart', admin: true },
    { href: '/admin/appeals', label: 'Kháng nghị', icon: 'history', admin: true },
    { href: '/admin/nominations', label: 'Đề cử', icon: 'groups', admin: true },
    { href: '/admin/errors', label: 'Lỗi hệ thống', icon: 'monitoring' },
  ]
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="Khu quản trị">
        <span className="admin-nav-label"><Icon name="verified" /> Quản trị</span>
        <div className="admin-nav-links">
          {items.filter((i) => !i.admin || isAdmin).map((i) => (
            <NavLink key={i.href} href={i.href} exact={i.exact}><Icon name={i.icon} /> {i.label}</NavLink>
          ))}
        </div>
      </nav>
      {children}
    </div>
  )
}
