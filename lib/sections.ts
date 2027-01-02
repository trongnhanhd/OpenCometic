/**
 * Trang nào đi cùng trang nào: mỗi khu là một hàng tab ở đầu trang (components/SectionTabs.tsx) và một nhóm ô ở trang Của tôi.
 * Tab trong một khu xếp theo quy trình làm việc: bước làm trước và bước lặp lại nhiều đứng đầu, việc hiếm khi mở đứng cuối.
 * Mỗi trang chỉ thuộc một khu. Thêm trang mới thì thêm vào đây hoặc vào ALONE: node scripts/check-sections.mts
 */
import type { IconName } from '../components/Icon.tsx'
import type { MarketKey } from './features.ts'

export type SectionTab = {
  /** có thể kèm ?tham-số: tab chỉ sáng khi địa chỉ đang mở có đúng tham số đó */
  href: string
  label: string
  icon: IconName
  /** một dòng ở trang Của tôi */
  hint?: string
  pro?: boolean
  /** cần tài khoản: khách bấm thì hộp đăng nhập mở tại chỗ */
  member?: boolean
  /** chỉ hiện khi khu mua bán đó đã có dữ liệu */
  needs?: MarketKey
  /** tab con: không hiện trên hàng tab mà nằm trong trang cha, và mở trang con thì tab cha sáng */
  under?: string
}
export type Section = { key: string; label: string; /** khu riêng của thành viên: có lối về trang Của tôi */ mine?: boolean; tabs: SectionTab[] }

export const SECTIONS = [
  {
    key: 'cong-thuc', label: 'Công thức',
    tabs: [
      { href: '/', label: 'Thư viện mở', icon: 'science' },
      { href: '/?tab=pro', label: 'Công thức Pro', icon: 'auto_awesome' },
      { href: '/mau-cong-thuc', label: 'Mẫu theo loại sản phẩm', icon: 'layers' },
      { href: '/mau-cong-thuc/ban-diu', label: 'Công thức dịu nhẹ', icon: 'spa', hint: 'Bản nhẹ, không hương liệu, có sẵn số gam cho mẻ nhỏ', under: '/mau-cong-thuc' },
      { href: '/my/collections', label: 'Đã lưu', icon: 'bookmarks', member: true },
    ],
  },
  {
    key: 'tao', label: 'Tạo công thức',
    tabs: [
      { href: '/nen', label: 'Dạng nền', icon: 'layers', hint: 'Chọn nền trước khi chọn hoạt chất' },
      { href: '/lab', label: 'Phòng pha chế', icon: 'blender' },
      { href: '/recipes/new', label: 'Tạo công thức', icon: 'edit', member: true },
      { href: '/recipes/dong-gop', label: 'Đóng góp công thức', icon: 'share', member: true },
    ],
  },
  {
    key: 'tra-cuu', label: 'Tra cứu thành phần',
    tabs: [
      { href: '/ingredients', label: 'Thư viện nguyên liệu', icon: 'biotech' },
      { href: '/giai-ma-nhan', label: 'Phân tích nhãn', icon: 'verified' },
      { href: '/ingredients/compare', label: 'So sánh nguyên liệu', icon: 'compare_arrows' },
      { href: '/legal', label: 'Quy định pháp lý', icon: 'gavel' },
      { href: '/nhom-nguyen-lieu', label: 'Nhóm nguyên liệu', icon: 'grain', hint: 'Chín bảng tra theo nhóm: dầu nền, chất làm đặc, chất tẩy rửa, hệ nhũ hoá, tinh dầu, chống oxy hoá, giữ ẩm, chỉnh pH, sáp và bơ' },
      // Nằm trong trang Phân tích nhãn
      { href: '/giai-ma-nhan/danh-muc', label: 'Danh mục INCI', icon: 'search', under: '/giai-ma-nhan', hint: 'Tra một tên INCI lẻ, xem chất đó là gì và dùng làm gì' },
      { href: '/giai-ma-nhan/so-sanh', label: 'So sánh hai nhãn', icon: 'compare_arrows', pro: true, under: '/giai-ma-nhan', hint: 'Đặt hai nhãn cạnh nhau, chỉ ra chỗ khác nhau' },
      // Chín bảng tra theo nhóm nguyên liệu, nằm trong trang Nhóm nguyên liệu
      { href: '/dau-nen', label: 'Dầu nền', icon: 'water_drop', hint: 'Độ bền và cảm giác của từng dầu', under: '/nhom-nguyen-lieu' },
      { href: '/lam-dac', label: 'Chất làm đặc', icon: 'layers', hint: 'Gel nào chịu muối, gel nào cần pH nào', under: '/nhom-nguyen-lieu' },
      { href: '/chat-tay-rua', label: 'Chất tẩy rửa', icon: 'soap', hint: 'Hoạt chất thật sự, độ dịu và cách phối hệ làm sạch', under: '/nhom-nguyen-lieu' },
      { href: '/nhu-hoa', label: 'Hệ nhũ hoá', icon: 'blender', hint: 'Vì sao kem tách lớp và chọn hệ nào', under: '/nhom-nguyen-lieu' },
      { href: '/tinh-dau', label: 'Tinh dầu', icon: 'eco', hint: 'Mức an toàn, quang độc và chất phải ghi nhãn', under: '/nhom-nguyen-lieu' },
      { href: '/chong-oxy-hoa', label: 'Chống oxy hoá', icon: 'shield', hint: 'Giữ dầu khỏi ôi, giữ hoạt chất khỏi đổi màu', under: '/nhom-nguyen-lieu' },
      { href: '/giu-am', label: 'Giữ ẩm', icon: 'opacity', hint: 'Độ dính, pH bền và nhiệt độ cho vào của 22 chất', under: '/nhom-nguyen-lieu' },
      { href: '/chinh-ph', label: 'Chỉnh pH', icon: 'tune', hint: 'Acid, kiềm và cặp đệm nào giữ được pH nào', under: '/nhom-nguyen-lieu' },
      { href: '/sap-va-bo', label: 'Sáp và bơ', icon: 'grain', hint: 'Độ cứng, điểm nóng chảy và chuyện bơ kết hạt', under: '/nhom-nguyen-lieu' },
    ],
  },
  {
    key: 'lan-da', label: 'Làn da',
    tabs: [
      { href: '/skin-match', label: 'Hợp với làn da', icon: 'biotech' },
      { href: '/my/skin', label: 'Hồ sơ da', icon: 'face', member: true },
      { href: '/skin-research', label: 'Nghiên cứu về da', icon: 'menu_book' },
    ],
  },
  {
    key: 'mua', label: 'Mua và trao đổi',
    tabs: [
      { href: '/suppliers', label: 'Nơi mua', icon: 'storefront', needs: 'suppliers' },
      { href: '/kits', label: 'Bộ kit', icon: 'inventory_2', needs: 'kits' },
      { href: '/shopping', label: 'Giỏ đi chợ', icon: 'shopping_cart', hint: 'Danh sách mua cho nhiều công thức' },
      { href: '/cua-toi/don-hang', label: 'Đơn đã mua', icon: 'local_shipping', hint: 'Bộ kit và đơn đặt làm, theo dõi giao hàng', member: true, needs: 'orders' },
      { href: '/dat-lam-chung', label: 'Đặt làm chung', icon: 'blender', hint: 'Gom đơn 24 giờ, chia giá theo khối lượng', needs: 'made' },
      { href: '/sharing', label: 'Chia lẻ', icon: 'share', needs: 'sharing' },
      { href: '/sharing/wanted', label: 'Tin cần', icon: 'search', needs: 'sharing' },
      { href: '/group-buys', label: 'Mua chung', icon: 'groups', needs: 'group_buys' },
    ],
  },
  {
    key: 'hoc', label: 'Học tự pha',
    tabs: [
      { href: '/khoa-hoc', label: 'Khoá học miễn phí', icon: 'menu_book' },
      { href: '/guide', label: 'Bắt đầu từ đây', icon: 'flag' },
      { href: '/equipment', label: 'Dụng cụ và thao tác', icon: 'handyman' },
      { href: '/blog', label: 'Blog', icon: 'newspaper' },
    ],
  },
  {
    key: 'cong-dong', label: 'Cộng đồng',
    tabs: [
      { href: '/community', label: 'Diễn đàn', icon: 'forum' },
      { href: '/feed', label: 'Đang theo dõi', icon: 'dynamic_feed', hint: 'Công thức mới của tác giả bạn theo dõi', member: true },
    ],
  },
  {
    key: 'xuong', label: 'Xưởng', mine: true,
    tabs: [
      { href: '/my/pantry', label: 'Tủ nguyên liệu', icon: 'inventory_2', hint: 'Đang có gì, hạn dùng, làm được công thức nào' },
      { href: '/my/batches', label: 'Nhật ký mẻ', icon: 'menu_book', hint: 'pH, mùi, màu theo tuần' },
      { href: '/my/prices', label: 'Bảng giá', icon: 'payments', hint: 'Giá bạn mua, để tính chi phí mỗi mẻ' },
      { href: '/my/equipment', label: 'Dụng cụ', icon: 'handyman', hint: 'Dụng cụ bạn có' },
      { href: '/my/watches', label: 'Theo dõi nguyên liệu', icon: 'notifications', hint: 'Báo khi giảm giá hoặc có nguồn gần bạn' },
      { href: '/my/sources', label: 'Nguồn riêng', icon: 'eco', hint: 'Nguyên liệu tự tìm, tự chiết, tự ngâm' },
      { href: '/my/pif', label: 'Hồ sơ PIF', icon: 'assignment', hint: 'Bộ giấy tờ trước khi gia công', pro: true },
    ],
  },
  {
    key: 'ban-hang', label: 'Bán hàng', mine: true,
    tabs: [
      { href: '/cua-toi/don-hang?ban=1', label: 'Đơn và bộ kit', icon: 'local_shipping', hint: 'Đơn khách đặt, bộ kit bạn đang bán' },
      { href: '/my/nhan-dat-lam', label: 'Nhận đặt làm', icon: 'blender', hint: 'Làm sẵn sản phẩm cho khách, dành cho cửa hàng và chuyên gia', needs: 'made' },
      { href: '/my/cua-hang', label: 'Cửa hàng', icon: 'storefront', hint: 'Khuyến mãi và hoa hồng, gói Business', needs: 'shops' },
      { href: '/my/cua-hang/bao-cao', label: 'Báo cáo', icon: 'bar_chart', hint: 'Khách tới từ đâu, kênh nào ra đơn', needs: 'shops' },
      { href: '/my/gioi-thieu', label: 'Giới thiệu bạn bè', icon: 'share', hint: 'Mã của bạn, hoa hồng và rút tiền' },
      { href: '/my/tiep-thi', label: 'Tiếp thị liên kết', icon: 'sell', hint: 'Giới thiệu bộ kit, nhận hoa hồng', needs: 'shops' },
      { href: '/my/trang-rieng', label: 'Trang riêng', icon: 'explore', hint: 'Địa chỉ @ten để đặt ở mạng xã hội, gói Pro' },
    ],
  },
  {
    key: 'tai-khoan', label: 'Tài khoản', mine: true,
    tabs: [
      { href: '/notifications', label: 'Thông báo', icon: 'notifications', hint: 'Phản hồi, kết quả duyệt, nhắc việc' },
      { href: '/my/account', label: 'Tài khoản và bảo mật', icon: 'manage_accounts', hint: 'Email đăng nhập, tải dữ liệu, xoá tài khoản' },
      { href: '/my/appeals', label: 'Kháng nghị', icon: 'gavel', hint: 'Quyết định kiểm duyệt bạn chưa đồng ý' },
    ],
  },
  {
    key: 'du-an', label: 'Về dự án',
    tabs: [
      { href: '/about', label: 'Giới thiệu', icon: 'spa' },
      { href: '/terms', label: 'Điều khoản', icon: 'gavel' },
      { href: '/privacy', label: 'Quyền riêng tư', icon: 'lock' },
      { href: '/transparency', label: 'Minh bạch kiểm duyệt', icon: 'monitoring' },
      { href: '/governance', label: 'Quy chế', icon: 'groups' },
    ],
  },
] as const satisfies Section[]

export type SectionKey = (typeof SECTIONS)[number]['key']
export const section = (key: SectionKey): Section => SECTIONS.find((s) => s.key === key)!

/** Trang đứng riêng: trang nhập liệu, trang chuyển hướng, trang mở từ một nút cụ thể */
export const ALONE = [
  '/my', '/my/favorites', '/login', '/dat-cong-thuc-mien-phi', '/workspace', '/nang-cap', '/nang-cap/cua-hang-mau', '/nang-cap/paypal', '/en', '/offline', '/top', '/exclusive', '/huy-thu',
  '/community/new', '/ingredients/propose', '/kits/new', '/suppliers/lien-ket', '/skin-match/ban-do', '/lab/phieu', '/lab/dat-lam', '/cua-toi/don-hang/phieu', '/my/nhan-dat-lam/phieu',
]

/** Tab con của một tab cha, theo đúng thứ tự trong bảng */
export const tabsUnder = (href: string): SectionTab[] =>
  (SECTIONS as readonly Section[]).flatMap((s) => s.tabs).filter((t) => t.under === href)

/** Tab hiện trên hàng tab: tab con nằm trong trang cha nên không hiện */
export const barTabs = (s: Section): SectionTab[] => s.tabs.filter((t) => !t.under)

/** Tab sáng trên hàng tab khi đang mở trang này: tab con làm tab cha sáng */
export const barTabOf = (s: Section, tab: SectionTab): SectionTab =>
  (tab.under && s.tabs.find((t) => t.href === tab.under)) || tab

/** Trang đang mở thuộc khu nào, tab nào. Nhiều tab cùng đường dẫn thì chọn tab khớp nhiều tham số nhất. */
export function sectionOf(path: string, query: { get(name: string): string | null }): { section: Section; tab: SectionTab } | null {
  let best: { section: Section; tab: SectionTab; n: number } | null = null
  for (const s of SECTIONS as readonly Section[])
    for (const tab of s.tabs) {
      const [p, q] = tab.href.split('?')
      if (p !== path) continue
      const params = [...new URLSearchParams(q)]
      if (params.every(([k, v]) => query.get(k) === v) && (!best || params.length > best.n)) best = { section: s, tab, n: params.length }
    }
  return best && { section: best.section, tab: best.tab }
}
