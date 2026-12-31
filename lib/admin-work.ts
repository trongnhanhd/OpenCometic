/** Việc đang chờ ban quản trị: tên, lời báo và trang đích của từng loại. Số đếm lấy từ hàm staff_work(). Kiểm tra: node scripts/check-admin-work.mts */
import type { IconName } from '../components/Icon.tsx'

export type WorkCounts = Partial<Record<string, number>>
export type WorkItem = { key: string; title: string; /** đọc liền sau con số */ hint: string; href: string; icon: IconName; count: number }

type Kind = Omit<WorkItem, 'count' | 'hint'> & {
  hint: string | ((c: WorkCounts) => string)
  /** Đếm thêm loại này; chỉ còn mỗi loại này thì mở thẳng chỗ của nó */
  also?: { key: string; href: string }
}

export const WORK: Kind[] = [
  { key: 'kit_orders', title: 'Đơn bộ kit', hint: 'đơn cần đóng gói và gửi', href: '/admin/don-hang', icon: 'inventory_2' },
  { key: 'made_orders', title: 'Đơn đặt làm', hint: 'đơn cần làm và gửi', href: '/admin/don-hang?loai=dat-lam', icon: 'blender' },
  { key: 'receipts', title: 'Biên lai chuyển tiền', hint: 'chờ duyệt', href: '/admin/don-hang?loai=bien-lai', icon: 'payments' },
  { key: 'refunds', title: 'Khiếu nại hoàn tiền', hint: 'đơn đã huỷ chờ trả tiền khách', href: '/admin/don-hang?loai=hoan-tien', icon: 'payments' },
  { key: 'disputes', title: 'Khiếu nại đơn hàng', hint: 'đang mở', href: '/admin/disputes', icon: 'local_shipping' },
  { key: 'requests', title: 'Đặt thiết kế', hint: 'chờ báo giá hoặc thiết kế', href: '/admin/requests', icon: 'auto_awesome' },
  { key: 'formula_orders', title: 'Yêu cầu công thức riêng', hint: 'chưa có đề xuất', href: '/admin/chien-dich#yeu-cau', icon: 'assignment' },
  { key: 'leads', title: 'Khách chờ liên hệ', hint: 'khách đã để lại số Zalo', href: '/admin/chien-dich?ngay=90#khach', icon: 'chat_bubble_outline' },
  { key: 'maker_payouts', title: 'Trả tiền nơi làm', hint: 'đơn đã xong, chưa trả', href: '/admin/dat-lam?muc=noi-lam#tra-tien', icon: 'payments' },
  { key: 'referral_payouts', title: 'Rút hoa hồng', hint: 'chờ chuyển tiền', href: '/admin/promotions#rut-tien', icon: 'sell' },
  { key: 'reports', title: 'Báo cáo vi phạm', hint: 'đang mở', href: '/admin/reports', icon: 'warning' },
  { key: 'warnings', title: 'Cảnh báo an toàn', hint: 'cần xử lý', href: '/admin/warnings', icon: 'gavel' },
  { key: 'recipes', title: 'Công thức', hint: (c) => (c.taken_down ? `chờ duyệt, ${c.taken_down} đã gỡ` : 'chờ duyệt'), href: '/admin/recipes', icon: 'menu_book' },
  { key: 'photos', title: 'Ảnh thành phẩm', hint: 'chờ duyệt', href: '/admin/photos', icon: 'face' },
  { key: 'proposals', title: 'Đề xuất nguyên liệu', hint: 'chờ duyệt', href: '/admin/ingredients', icon: 'science', also: { key: 'substitutes', href: '/admin/ingredients#thay-the' } },
  { key: 'suppliers', title: 'Cửa hàng', hint: 'chờ duyệt, liên kết', href: '/admin/suppliers', icon: 'storefront', also: { key: 'claims', href: '/admin/suppliers#lien-ket' } },
  { key: 'posts', title: 'Tin luật, tin tức', hint: 'chờ đối chiếu nguồn', href: '/admin/community', icon: 'forum' },
  { key: 'makers', title: 'Nơi nhận đặt làm', hint: 'chờ duyệt', href: '/admin/dat-lam?muc=noi-lam', icon: 'handyman' },
  { key: 'experts', title: 'Hồ sơ chuyên gia', hint: 'chờ xác nhận', href: '/admin/chien-dich#chuyen-gia', icon: 'verified' },
  { key: 'appeals', title: 'Kháng nghị', hint: 'đang chờ', href: '/admin/appeals', icon: 'history' },
  { key: 'nominations', title: 'Đề cử điều hành viên', hint: 'đang mở', href: '/admin/nominations', icon: 'groups' },
  { key: 'errors', title: 'Lỗi hệ thống', hint: 'đang mở', href: '/admin/errors', icon: 'monitoring' },
]

/** Các loại việc người này xử lý được (staff_work chỉ trả về loại họ vào được), kể cả loại đang không có việc */
export const workItems = (c: WorkCounts): WorkItem[] =>
  WORK.filter((w) => c[w.key] !== undefined).map((w) => {
    const own = c[w.key] ?? 0, more = w.also ? c[w.also.key] ?? 0 : 0
    // Không còn công thức mới mà chỉ có công thức đã gỡ: mở đúng nhóm đó
    const href = !own && more ? w.also!.href : w.key === 'recipes' && !own && c.taken_down ? '/admin/recipes?nhom=da-go' : w.href
    return { key: w.key, title: w.title, icon: w.icon, href, hint: typeof w.hint === 'string' ? w.hint : w.hint(c), count: own + more }
  })

export const workTotal = (items: WorkItem[]) => items.reduce((n, w) => n + w.count, 0)

/** Số việc theo trang, để đánh dấu trên menu khu quản trị */
export function workByPage(items: WorkItem[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const w of items) {
    const page = w.href.split(/[?#]/)[0]
    if (w.count) out[page] = (out[page] ?? 0) + w.count
  }
  return out
}
