/** Bốn mục của khu quản trị, mỗi mục gồm các trang cùng việc. Ai thấy trang nào: lib/admin-gate.ts. Trang mới phải thêm vào đây: node scripts/check-sections.mts
 * Thứ tự đang dự đoán theo quy trình làm việc: xem việc chờ, xử lý đơn và khách, kiểm duyệt, rồi tới phần cài đặt hiếm khi mở.
 * Bấm tên mục là vào trang đầu tiên. Số lượt mở thật nằm ở bảng admin_page_opens, đủ số liệu thì xếp lại theo đó. */
import type { IconName } from '../components/Icon.tsx'
import { canOpenAdmin, type Role } from './admin-gate.ts'

export type AdminItem = { href: string; label: string; icon: IconName }
export type AdminGroup = { key: string; label: string; icon: IconName; items: AdminItem[] }

export const ADMIN_NAV: AdminGroup[] = [
  {
    key: 'tong-quan', label: 'Tổng quan', icon: 'bar_chart',
    items: [
      { href: '/admin', label: 'Việc cần làm', icon: 'bar_chart' },
      { href: '/admin/chien-dich', label: 'Khách đăng ký', icon: 'flag' },
      { href: '/admin/thanh-vien', label: 'Thành viên', icon: 'person' },
      { href: '/admin/hanh-vi', label: 'Hành vi người dùng', icon: 'explore' },
      { href: '/admin/errors', label: 'Lỗi hệ thống', icon: 'monitoring' },
      { href: '/admin/khoa-may', label: 'Khoá máy tự động', icon: 'lock' },
      { href: '/admin/quan-tri-vien', label: 'Quản trị viên', icon: 'manage_accounts' },
      { href: '/admin/nominations', label: 'Đề cử', icon: 'groups' },
    ],
  },
  {
    key: 'mua-ban', label: 'Mua bán', icon: 'local_shipping',
    items: [
      { href: '/admin/don-hang', label: 'Đơn hàng', icon: 'local_shipping' },
      { href: '/admin/disputes', label: 'Khiếu nại', icon: 'warning' },
      { href: '/admin/requests', label: 'Đặt thiết kế', icon: 'auto_awesome' },
      { href: '/admin/dat-lam', label: 'Đặt làm', icon: 'blender' },
      { href: '/admin/premium', label: 'Gói và giá', icon: 'workspace_premium' },
      { href: '/admin/promotions', label: 'Khuyến mãi', icon: 'sell' },
      { href: '/admin/shops', label: 'Cửa hàng Business', icon: 'storefront' },
      { href: '/admin/bo-kit?muc=dung-cu', label: 'Dụng cụ, phí gửi', icon: 'inventory_2' },
    ],
  },
  {
    key: 'kiem-duyet', label: 'Kiểm duyệt', icon: 'menu_book',
    items: [
      { href: '/admin/recipes', label: 'Công thức', icon: 'science' },
      { href: '/admin/warnings', label: 'Cảnh báo', icon: 'health_and_safety' },
      { href: '/admin/reports', label: 'Báo cáo vi phạm', icon: 'warning' },
      { href: '/admin/photos', label: 'Ảnh', icon: 'photo_camera' },
      { href: '/admin/suppliers', label: 'Nơi mua', icon: 'storefront' },
      { href: '/admin/community', label: 'Tin luật, tin tức', icon: 'newspaper' },
      { href: '/admin/appeals', label: 'Kháng nghị', icon: 'gavel' },
    ],
  },
  {
    key: 'nguyen-lieu', label: 'Nguyên liệu', icon: 'science',
    items: [
      { href: '/admin/kho', label: 'Giá, tồn kho, link mua', icon: 'payments' },
      { href: '/admin/ingredients', label: 'Đề xuất mới', icon: 'add_circle' },
      { href: '/admin/guides', label: 'Hướng dẫn dùng', icon: 'biotech' },
    ],
  },
]

export const adminPage = (href: string) => href.split('?')[0]
/** Các mục vai trò này vào được */
export const adminNav = (role: Role | null | undefined): AdminGroup[] =>
  ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => canOpenAdmin(adminPage(i.href), role)) })).filter((g) => g.items.length > 0)

/** Trang đang mở thuộc mục nào: /admin chỉ khớp chính nó, trang con thuộc trang cha */
export function adminPlace(path: string, groups: AdminGroup[]): { group: AdminGroup; item: AdminItem } | null {
  for (const group of groups)
    for (const item of group.items) {
      const p = adminPage(item.href)
      if (path === p || (p !== '/admin' && path.startsWith(`${p}/`))) return { group, item }
    }
  return null
}
