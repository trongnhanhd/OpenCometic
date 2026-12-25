/**
 * Danh mục trang dùng chung: một nơi duy nhất định nghĩa nhóm, đường dẫn và mức truy cập; menu đầu trang và thanh dưới điện thoại đọc MENU.
 * Gói nào được dùng phần nào của mỗi tính năng: xem lib/plans.ts.
 *
 * Mức truy cập:
 *  - open: ai cũng dùng được, không cần đăng nhập
 *  - member: cần đăng nhập (miễn phí)
 *  - premium: cần gói Pro còn hạn
 */
import type { IconName } from '@/components/Icon'

export type Access = 'open' | 'member' | 'premium'
export type Feature = {
  key: string
  href: string
  label: string
  desc: string
  access: Access
  /** khu mua bán: chỉ hiện khi đã có dữ liệu */
  needs?: MarketKey
}
export type FeatureGroup = { key: string; label: string; items: Feature[] }

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: 'recipes', label: 'Công thức',
    items: [
      { key: 'library', href: '/', label: 'Thư viện công thức mở', desc: 'Tìm, lọc theo loại da; xếp hạng công thức và nguyên liệu', access: 'open' },
      { key: 'top', href: '/#xep-hang', label: 'Xếp hạng', desc: 'Công thức theo điểm ★, nguyên liệu dùng nhiều nhất', access: 'open' },
      { key: 'new', href: '/recipes/new', label: 'Tạo công thức', desc: 'So sánh nguyên liệu cùng chức năng, kiểm giới hạn pháp lý, tính giá vốn, chọn nơi mua và dựng bộ kit', access: 'member' },
      { key: 'contribute', href: '/recipes/dong-gop', label: 'Đóng góp công thức', desc: 'Gửi công thức đã làm thử, lấy nhanh từ phòng pha chế, theo dõi kết quả duyệt', access: 'member' },
      { key: 'decode', href: '/giai-ma-nhan', label: 'Phân tích thành phần mỹ phẩm', desc: 'Ước lượng tỷ lệ từ nhãn, chất cấm, kiểm tra lời quảng cáo', access: 'member' },
      { key: 'label_compare', href: '/giai-ma-nhan/so-sanh', label: 'So sánh hai bảng thành phần', desc: 'Đặt hai nhãn cạnh nhau: điểm an toàn, 5 loại da, chất chung và chất riêng', access: 'premium' },
      { key: 'saved', href: '/my/collections', label: 'Bộ sưu tập và yêu thích', desc: 'Lưu công thức, gom thành bộ sưu tập chia sẻ được', access: 'member' },
      { key: 'premium_recipes', href: '/?tab=pro', label: 'Công thức Pro', desc: 'Công thức ý tưởng cho khí hậu Việt Nam, theo loại sản phẩm', access: 'premium' },
      { key: 'exclusive', href: '/?tab=pro&dat=1', label: 'Đặt thiết kế', desc: 'Công thức thiết kế riêng theo hồ sơ da', access: 'premium' },
    ],
  },
  {
    key: 'skin', label: 'Theo làn da',
    items: [
      { key: 'skin_profile', href: '/my/skin', label: 'Hồ sơ da của tôi', desc: 'Loại da, độ nhạy, vấn đề da, dị ứng; gợi ý công thức hợp', access: 'member' },
      { key: 'skin_match', href: '/skin-match', label: 'Nguyên liệu hợp làn da', desc: 'Xếp hạng nguyên liệu theo hồ sơ, học từ phản hồi hợp / không hợp của bạn', access: 'open' },
      { key: 'lab', href: '/lab', label: 'Phòng pha chế', desc: 'Thử tỷ lệ, xem điểm hợp da, cảm giác trên da, liều hoạt chất, pH', access: 'open' },
      { key: 'skin_research', href: '/skin-research', label: 'Nghiên cứu về da', desc: 'Phương pháp chấm điểm và nguồn tham khảo', access: 'open' },
    ],
  },
  {
    key: 'ingredients', label: 'Nguyên liệu, an toàn',
    items: [
      { key: 'ingredients', href: '/ingredients', label: 'Thư viện nguyên liệu', desc: 'Chức năng, liều dùng, đặc tính với da, nơi mua, đánh giá', access: 'open' },
      { key: 'compare', href: '/ingredients/compare', label: 'So sánh nguyên liệu', desc: 'Đặt cạnh nhau tối đa 4 nguyên liệu', access: 'open' },
      { key: 'legal', href: '/legal', label: 'Quy định 6 khu vực', desc: 'Cơ quan quản lý, thủ tục, ghi nhãn, quy tắc thành phần', access: 'open' },
    ],
  },
  {
    key: 'sourcing', label: 'Mua và chia sẻ',
    items: [
      { key: 'suppliers', href: '/suppliers', label: 'Nơi mua', desc: 'Danh bạ cửa hàng, giá theo 100 g, lọc theo tỉnh', access: 'open', needs: 'suppliers' },
      { key: 'sharing', href: '/sharing', label: 'Chia lẻ và tin cần', desc: 'Thành viên gần bạn chia phần dư hoặc tìm nguyên liệu', access: 'open', needs: 'sharing' },
      { key: 'kits', href: '/kits', label: 'Bộ kit theo công thức', desc: 'Bộ nguyên liệu cân sẵn cho từng công thức, thành viên đăng bán', access: 'open', needs: 'kits' },
      { key: 'group_buys', href: '/group-buys', label: 'Mua chung', desc: 'Chia gói lớn theo gam với thành viên cùng tỉnh', access: 'open', needs: 'group_buys' },
      { key: 'shopping', href: '/shopping', label: 'Giỏ đi chợ', desc: 'Gộp nguyên liệu của nhiều công thức, trừ phần đã có', access: 'open' },
      { key: 'kit_orders', href: '/cua-toi/don-hang', label: 'Đơn bộ kit', desc: 'Theo dõi bộ kit đã đặt, xử lý đơn khách đặt', access: 'member', needs: 'orders' },
      { key: 'watches', href: '/my/watches', label: 'Theo dõi nguyên liệu', desc: 'Báo khi nguyên liệu có nơi bán, giảm giá hoặc có tin chia lẻ gần bạn', access: 'member' },
    ],
  },
  {
    key: 'workshop', label: 'Xưởng của tôi',
    items: [
      { key: 'pantry', href: '/my/pantry', label: 'Tủ nguyên liệu', desc: 'Số gam còn lại, hạn dùng, công thức làm được ngay', access: 'member' },
      { key: 'my_equipment', href: '/my/equipment', label: 'Bộ dụng cụ', desc: 'Đánh dấu dụng cụ đã có, khi làm từng bước sẽ tự tích sẵn', access: 'member' },
      { key: 'templates', href: '/mau-cong-thuc', label: 'Mẫu công thức', desc: 'Khung theo loại sản phẩm: % từng pha, pH, cách làm, dụng cụ, thử ổn định, vi sinh', access: 'open' },
      { key: 'equipment', href: '/equipment', label: 'Dụng cụ và thao tác', desc: 'Dụng cụ, kỹ thuật pha chế, thứ tự các pha', access: 'open' },
      { key: 'batches', href: '/my/batches', label: 'Nhật ký mẻ', desc: 'Mẻ đã làm, thử ổn định nhanh, hôm nay cần kiểm tra', access: 'member' },
      { key: 'prices', href: '/my/prices', label: 'Giá của tôi', desc: 'Giá bạn mua, so với giá cộng đồng', access: 'member' },
      { key: 'pif', href: '/my/pif', label: 'Hồ sơ sản phẩm (PIF)', desc: 'Bản nháp hồ sơ thông tin sản phẩm ASEAN, danh mục việc còn thiếu trước khi gia công', access: 'premium' },
    ],
  },
  {
    key: 'community', label: 'Cộng đồng',
    items: [
      { key: 'forum', href: '/community', label: 'Diễn đàn', desc: 'Hỏi đáp, chia sẻ kinh nghiệm', access: 'open' },
      { key: 'feed', href: '/feed', label: 'Bảng tin', desc: 'Hoạt động của người bạn theo dõi', access: 'member' },
      { key: 'guide', href: '/guide', label: 'Bắt đầu từ đây', desc: 'Cho người mới: an toàn, vệ sinh, bảo quản, pH', access: 'open' },
      { key: 'governance', href: '/governance', label: 'Quy chế và minh bạch', desc: 'Cách kiểm duyệt, đề cử điều hành viên, số liệu kiểm duyệt', access: 'open' },
    ],
  },
]

/** Mục mua bán chỉ hiện trong menu, bản đồ 9 bước và các trang khi đã có dữ liệu (xem lib/market-open.ts); trang vẫn mở được bằng địa chỉ */
/** kit_shop: OpenCosmetic đã có giá để tự đóng bộ kit; orders: có ít nhất một nơi bán bộ kit (thành viên hoặc OpenCosmetic) */
export type MarketKey = 'suppliers' | 'kits' | 'kit_shop' | 'orders' | 'group_buys' | 'sharing'
export type MarketOpen = Record<MarketKey, boolean>
export const MARKET_CLOSED: MarketOpen = { suppliers: false, kits: false, kit_shop: false, orders: false, group_buys: false, sharing: false }

type MenuEntry = { key: string; /** tên trong menu, nếu khác tên ở danh mục */ label?: string; desc?: string }
type MenuGroup = {
  key: string; label: string; icon: IconName; desc: string
  /** mục đầu tiên là trang mở ra khi bấm vào tên nhóm */
  entries: MenuEntry[]
  /** các trang không có trong menu nhưng vẫn thuộc nhóm, để đánh dấu nhóm đang xem */
  also?: string[]
}

/** Menu đầu trang: 4 nhóm theo việc người dùng muốn làm. Phần của riêng thành viên nằm ở trang Của tôi (/my). */
const MENU: MenuGroup[] = [
  {
    key: 'recipes', label: 'Công thức', icon: 'science', desc: 'Tìm, làm theo và chia sẻ công thức', also: ['/recipes', '/exclusive', '/kits'],
    entries: [
      { key: 'library', label: 'Tìm công thức', desc: 'Lọc theo nhóm, loại da, độ khó' },
      { key: 'premium_recipes' },
      { key: 'new', desc: 'Chọn nguyên liệu theo yêu cầu, tính giá vốn và dựng bộ kit' },
      { key: 'kits' },
    ],
  },
  {
    key: 'ingredients', label: 'Nguyên liệu', icon: 'biotech', desc: 'Tra cứu và phân tích thành phần', also: ['/legal', '/skin-research', '/shopping', '/suppliers', '/group-buys'],
    entries: [
      { key: 'ingredients', label: 'Tra cứu nguyên liệu', desc: 'Chức năng, liều dùng, đặc tính với da, so sánh' },
      { key: 'decode', desc: 'Dán nhãn sản phẩm: ước lượng tỷ lệ, tìm chất cấm' },
      { key: 'skin_match', label: 'Hợp với làn da', desc: 'Xếp hạng nguyên liệu theo loại da của bạn' },
      { key: 'suppliers' },
      { key: 'group_buys' },
    ],
  },
  {
    key: 'make', label: 'Tự pha', icon: 'handyman', desc: 'Từ ý tưởng tới mẻ đầu tiên',
    entries: [
      { key: 'lab', desc: 'Thử tỷ lệ, xem độ hợp da, pH và cảnh báo' },
      { key: 'guide' },
      { key: 'templates', label: 'Mẫu công thức', desc: 'Khung sẵn theo loại sản phẩm: % từng pha, pH, cách làm' },
      { key: 'equipment' },
    ],
  },
  {
    key: 'community', label: 'Cộng đồng', icon: 'groups', desc: 'Hỏi đáp và chia sẻ', also: ['/feed', '/governance', '/u', '/sharing'],
    entries: [{ key: 'forum' }, { key: 'sharing' }],
  },
]

export type MenuItem = { key: string; href: string; label: string; desc: string; pro: boolean }
export type Menu = Omit<MenuGroup, 'entries'> & { items: MenuItem[] }

export function menuGroups(open: MarketOpen): Menu[] {
  const all = new Map(FEATURE_GROUPS.flatMap((g) => g.items).map((f) => [f.key, f]))
  return MENU.map(({ entries, ...g }) => ({
    ...g,
    items: entries.flatMap((e) => {
      const f = all.get(e.key)
      return f && (!f.needs || open[f.needs]) ? [{ key: f.key, href: f.href, label: e.label ?? f.label, desc: e.desc ?? f.desc, pro: f.access === 'premium' }] : []
    }),
  }))
}
