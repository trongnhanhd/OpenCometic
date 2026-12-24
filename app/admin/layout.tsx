import type { ReactNode } from 'react'
import { getViewer } from '@/lib/supabase/server'
import AdminTabs from '@/components/admin/AdminTabs'
import NavLink from '@/components/NavLink'
import Icon, { type IconName } from '@/components/Icon'

/** Khung chung khu quản trị: bốn mục chính, rồi thanh các mục còn lại (chỉ hiện với điều hành viên / quản trị viên). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { isStaff, isAdmin } = await getViewer()
  if (!isStaff) return <>{children}</>
  const items: { href: string; /** phần đường dẫn, khi href có tham số */ path?: string; label: string; icon: IconName; admin?: boolean }[] = [
    { href: '/admin/warnings', label: 'Cảnh báo', icon: 'health_and_safety' },
    { href: '/admin/reports', label: 'Báo cáo', icon: 'warning' },
    { href: '/admin/community', label: 'Cộng đồng', icon: 'forum' },
    { href: '/admin/photos', label: 'Ảnh', icon: 'face' },
    { href: '/admin/ingredients', label: 'Đề xuất nguyên liệu', icon: 'science' },
    { href: '/admin/guides', label: 'Hướng dẫn', icon: 'biotech' },
    { href: '/admin/suppliers', label: 'Cửa hàng', icon: 'storefront' },
    { href: '/admin/requests', label: 'Độc quyền', icon: 'auto_awesome' },
    { href: '/admin/premium', label: 'Giá gói, sao kê', icon: 'payments', admin: true },
    { href: '/admin/shops', label: 'Business', icon: 'workspace_premium' },
    { href: '/admin/disputes', label: 'Khiếu nại', icon: 'local_shipping' },
    { href: '/admin/promotions', label: 'Khuyến mãi', icon: 'sell', admin: true },
    { href: '/admin/bo-kit?muc=dung-cu', path: '/admin/bo-kit', label: 'Dụng cụ, phí gửi', icon: 'handyman', admin: true },
    { href: '/admin/link-mua', label: 'Link mua', icon: 'shopping_cart', admin: true },
    { href: '/admin/appeals', label: 'Kháng nghị', icon: 'history', admin: true },
    { href: '/admin/nominations', label: 'Đề cử', icon: 'groups', admin: true },
    { href: '/admin/errors', label: 'Lỗi hệ thống', icon: 'monitoring' },
  ]
  return (
    <div className="admin-shell">
      <AdminTabs isAdmin={isAdmin} />
      <nav className="admin-nav" aria-label="Mục khác">
        <span className="admin-nav-label">Mục khác</span>
        <div className="admin-nav-links">
          {items.filter((i) => !i.admin || isAdmin).map((i) => (
            <NavLink key={i.href} href={i.href} also={i.path ? [i.path] : undefined}><Icon name={i.icon} /> {i.label}</NavLink>
          ))}
        </div>
      </nav>
      {children}
    </div>
  )
}
