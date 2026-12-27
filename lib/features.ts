/**
 * Menu chính: 4 nhóm theo việc người dùng muốn làm. Phần của riêng thành viên nằm ở trang Của tôi (/my).
 * Các trang trong cùng một khu nối với nhau bằng hàng tab ở đầu trang (lib/sections.ts), nên menu chỉ dẫn tới trang đầu của mỗi khu.
 * Gói nào được dùng phần nào của mỗi tính năng: xem lib/plans.ts.
 */
import type { IconName } from '../components/Icon.tsx'
import { onPath } from './nav-path.ts'

/** Mục mua bán chỉ hiện trong menu, bản đồ 9 bước và các trang khi đã có dữ liệu (xem lib/market-open.ts); trang vẫn mở được bằng địa chỉ */
/** kit_shop: OpenCosmetic đã có giá để tự đóng bộ kit; made: OpenCosmetic đang nhận đặt làm sẵn; orders: có ít nhất một nơi đặt hàng được; shops: gói Business đang bán */
export type MarketKey = 'suppliers' | 'kits' | 'kit_shop' | 'made' | 'orders' | 'group_buys' | 'sharing' | 'shops'
export type MarketOpen = Record<MarketKey, boolean>
export const MARKET_CLOSED: MarketOpen = { suppliers: false, kits: false, kit_shop: false, made: false, orders: false, group_buys: false, sharing: false, shops: false }

export type MenuItem = { key: string; href: string; label: string; desc: string; pro?: boolean }
export type Menu = {
  key: string; label: string; icon: IconName
  /** mục đầu tiên là trang mở ra khi bấm vào tên nhóm */
  items: MenuItem[]
  /** các trang không có trong menu nhưng vẫn thuộc nhóm, để đánh dấu nhóm đang xem */
  also: string[]
}

/** Khu mua bán đầu tiên đã có dữ liệu; chưa khu nào có thì còn giỏ đi chợ */
const MARKET: [MarketKey, string][] = [['suppliers', '/suppliers'], ['kits', '/kits'], ['sharing', '/sharing'], ['group_buys', '/group-buys']]
const buyItem = (open: MarketOpen): MenuItem => {
  const first = MARKET.find(([k]) => open[k])
  return first
    ? { key: 'buy', href: first[1], label: 'Mua và trao đổi', desc: 'Nơi mua, bộ kit, chia lẻ với thành viên, giỏ đi chợ' }
    : { key: 'buy', href: '/shopping', label: 'Giỏ đi chợ', desc: 'Gộp nguyên liệu của nhiều công thức, trừ phần đã có' }
}

export const menuGroups = (open: MarketOpen): Menu[] => [
  {
    key: 'recipes', label: 'Công thức', icon: 'science', also: ['/recipes', '/exclusive', '/collections', '/my/collections'],
    items: [
      { key: 'library', href: '/', label: 'Tìm công thức', desc: 'Lọc theo nhóm, loại da, độ khó' },
      { key: 'pro', href: '/?tab=pro', label: 'Công thức Pro', desc: 'Công thức ý tưởng cho khí hậu Việt Nam, theo loại sản phẩm', pro: true },
      { key: 'templates', href: '/mau-cong-thuc', label: 'Mẫu công thức', desc: 'Khung sẵn theo loại sản phẩm: % từng pha, pH, cách làm' },
    ],
  },
  {
    key: 'ingredients', label: 'Nguyên liệu', icon: 'biotech',
    also: ['/legal', '/skin-research', '/shopping', '/suppliers', '/kits', '/sharing', '/group-buys', '/dat-lam-chung', '/my/skin', '/my/kho-my-pham',
      '/nhom-nguyen-lieu', '/dau-nen', '/lam-dac', '/chat-tay-rua', '/nhu-hoa', '/tinh-dau', '/chong-oxy-hoa', '/giu-am', '/chinh-ph', '/sap-va-bo'],
    items: [
      { key: 'ingredients', href: '/ingredients', label: 'Tra cứu nguyên liệu', desc: 'Chức năng, liều dùng, đặc tính với da, so sánh' },
      { key: 'decode', href: '/giai-ma-nhan', label: 'Phân tích thành phần mỹ phẩm', desc: 'Dán nhãn sản phẩm: ước lượng tỷ lệ, tìm chất cấm' },
      { key: 'skin_match', href: '/skin-match', label: 'Hợp với làn da', desc: 'Xếp hạng nguyên liệu theo loại da của bạn' },
      buyItem(open),
    ],
  },
  {
    key: 'make', label: 'Tự pha', icon: 'handyman', also: ['/recipes/dong-gop'],
    items: [
      { key: 'lab', href: '/lab', label: 'Phòng pha chế', desc: 'Thử tỷ lệ, xem độ hợp da, pH và cảnh báo' },
      { key: 'new', href: '/recipes/new', label: 'Tạo công thức', desc: 'Chọn nguyên liệu theo yêu cầu, tính giá vốn và dựng bộ kit' },
      { key: 'course', href: '/khoa-hoc', label: 'Khoá học miễn phí', desc: '12 bài từ đọc nhãn tới hai mẻ đầu tiên' },
      { key: 'guide', href: '/guide', label: 'Bắt đầu từ đây', desc: 'Cho người mới: an toàn, vệ sinh, bảo quản, pH' },
      { key: 'equipment', href: '/equipment', label: 'Dụng cụ và thao tác', desc: 'Dụng cụ, kỹ thuật pha chế, thứ tự các pha' },
      { key: 'blog', href: '/blog', label: 'Blog', desc: 'Hoạt chất đang được quan tâm, cách pha, kiến thức cho spa' },
    ],
  },
  {
    key: 'community', label: 'Cộng đồng', icon: 'groups', also: ['/feed', '/u'],
    items: [{ key: 'forum', href: '/community', label: 'Diễn đàn', desc: 'Hỏi đáp, chia sẻ kinh nghiệm' }],
  },
]

const PLACES = menuGroups(MARKET_CLOSED).flatMap((g) => [...g.items.map((i) => i.href), ...g.also].map((href) => ({ key: g.key, href })))
/** Nhóm menu của trang đang xem; hai nhóm cùng nhận thì lấy đường dẫn cụ thể hơn (/recipes/new thuộc Tự pha, không thuộc Công thức) */
export const menuKeyOf = (path: string) =>
  PLACES.filter((x) => onPath(path, x.href)).sort((a, b) => b.href.length - a.href.length)[0]?.key ?? null
