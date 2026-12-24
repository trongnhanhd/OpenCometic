/**
 * Danh mục tính năng dùng chung: một nơi duy nhất định nghĩa nhóm, đường dẫn và mức truy cập.
 * Bảng so sánh gói ở /nang-cap đọc FEATURE_GROUPS; menu đầu trang và thanh dưới điện thoại đọc MENU.
 * Thêm hay chuyển một tính năng giữa các gói chỉ cần sửa file này (và chặn tương ứng ở trang / CSDL).
 *
 * Mức truy cập:
 *  - open: ai cũng dùng được, không cần đăng nhập
 *  - member: cần đăng nhập (miễn phí)
 *  - premium: cần gói Pro còn hạn
 * free / premium mô tả phần dùng được ở mỗi gói khi một tính năng có giới hạn khác nhau.
 */
import type { IconName } from '@/components/Icon'

export type Access = 'open' | 'member' | 'premium'
export type Feature = {
  key: string
  href: string
  label: string
  desc: string
  access: Access
  /** phần dùng được khi chưa có Pro (nếu khác phần premium) */
  free?: string
  /** phần premium thêm (nếu có) */
  premium?: string
  /** khu mua bán: chỉ hiện khi đã có dữ liệu */
  needs?: MarketKey
}
export type FeatureGroup = { key: string; label: string; items: Feature[] }

export const ACCESS_LABEL: Record<Access, string> = { open: 'Mọi người', member: 'Thành viên', premium: 'Pro' }

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: 'recipes', label: 'Công thức',
    items: [
      { key: 'library', href: '/', label: 'Thư viện công thức mở', desc: 'Tìm, lọc theo loại da; xếp hạng công thức và nguyên liệu', access: 'open' },
      { key: 'top', href: '/#xep-hang', label: 'Xếp hạng', desc: 'Công thức theo điểm ★, nguyên liệu dùng nhiều nhất', access: 'open' },
      { key: 'new', href: '/recipes/new', label: 'Tạo công thức', desc: 'So sánh nguyên liệu cùng chức năng, kiểm giới hạn pháp lý, tính giá vốn, chọn nơi mua và dựng bộ kit', access: 'member' },
      { key: 'contribute', href: '/recipes/dong-gop', label: 'Đóng góp công thức', desc: 'Gửi công thức đã làm thử, lấy nhanh từ phòng pha chế, theo dõi kết quả duyệt', access: 'member' },
      { key: 'decode', href: '/giai-ma-nhan', label: 'Phân tích thành phần mỹ phẩm', desc: 'Ước lượng tỷ lệ từ nhãn, chất cấm, kiểm tra lời quảng cáo', access: 'member', free: '5 nhãn mỗi tháng', premium: 'Không giới hạn, thêm giới hạn từng chất theo 6 khu vực' },
      { key: 'label_compare', href: '/giai-ma-nhan/so-sanh', label: 'So sánh hai bảng thành phần', desc: 'Đặt hai nhãn cạnh nhau: điểm an toàn, 5 loại da, chất chung và chất riêng', access: 'premium' },
      { key: 'saved', href: '/my/collections', label: 'Bộ sưu tập và yêu thích', desc: 'Lưu công thức, gom thành bộ sưu tập chia sẻ được', access: 'member' },
      { key: 'premium_recipes', href: '/?tab=pro', label: 'Công thức Pro', desc: 'Công thức ý tưởng cho khí hậu Việt Nam, theo loại sản phẩm', access: 'premium', free: 'Xem tên và tóm tắt', premium: 'Xem đủ % từng pha, pH, cách làm, bản in' },
      { key: 'exclusive', href: '/?tab=pro&dat=1', label: 'Đặt thiết kế', desc: 'Công thức thiết kế riêng theo hồ sơ da', access: 'premium' },
    ],
  },
  {
    key: 'skin', label: 'Theo làn da',
    items: [
      { key: 'skin_profile', href: '/my/skin', label: 'Hồ sơ da của tôi', desc: 'Loại da, độ nhạy, vấn đề da, dị ứng; gợi ý công thức hợp', access: 'member', free: '1 hồ sơ', premium: '10 hồ sơ (theo mùa, cho người thân)' },
      { key: 'skin_match', href: '/skin-match', label: 'Nguyên liệu hợp làn da', desc: 'Xếp hạng nguyên liệu theo hồ sơ, học từ phản hồi hợp / không hợp của bạn', access: 'open', free: 'Xếp hạng theo hồ sơ', premium: 'Thêm học từ phản hồi da, bản đồ nguyên liệu PDF và cảnh báo xung đột hoạt chất' },
      { key: 'lab', href: '/lab', label: 'Phòng pha chế', desc: 'Thử tỷ lệ, xem điểm hợp da, cảm giác trên da, liều hoạt chất, pH', access: 'open' },
      { key: 'skin_research', href: '/skin-research', label: 'Nghiên cứu về da', desc: 'Phương pháp chấm điểm và nguồn tham khảo', access: 'open' },
    ],
  },
  {
    key: 'ingredients', label: 'Nguyên liệu, an toàn',
    items: [
      { key: 'ingredients', href: '/ingredients', label: 'Thư viện nguyên liệu', desc: 'Chức năng, liều dùng, đặc tính với da, nơi mua, đánh giá', access: 'open', premium: 'Hướng dẫn dùng: pH hiệu quả, nồng độ tối ưu theo tác dụng, nên kết hợp, cần tránh' },
      { key: 'compare', href: '/ingredients/compare', label: 'So sánh nguyên liệu', desc: 'Đặt cạnh nhau tối đa 4 nguyên liệu', access: 'open' },
      { key: 'legal', href: '/legal', label: 'Quy định 6 khu vực', desc: 'Cơ quan quản lý, thủ tục, ghi nhãn, quy tắc thành phần', access: 'open', free: 'Tóm tắt theo khu vực', premium: 'Thủ tục, ghi nhãn và nguồn văn bản' },
    ],
  },
  {
    key: 'sourcing', label: 'Mua và chia sẻ',
    items: [
      { key: 'suppliers', href: '/suppliers', label: 'Nơi mua', desc: 'Danh bạ cửa hàng, giá theo 100 g, lọc theo tỉnh', access: 'open', needs: 'suppliers' },
      { key: 'sharing', href: '/sharing', label: 'Chia lẻ và tin cần', desc: 'Thành viên gần bạn chia phần dư hoặc tìm nguyên liệu', access: 'open', needs: 'sharing' },
      { key: 'kits', href: '/kits', label: 'Bộ kit theo công thức', desc: 'Bộ nguyên liệu cân sẵn cho từng công thức, thành viên đăng bán', access: 'open', free: 'Xem và đặt mua', premium: 'Đăng bán bộ kit', needs: 'kits' },
      { key: 'group_buys', href: '/group-buys', label: 'Mua chung', desc: 'Chia gói lớn theo gam với thành viên cùng tỉnh', access: 'open', needs: 'group_buys' },
      { key: 'shopping', href: '/shopping', label: 'Giỏ đi chợ', desc: 'Gộp nguyên liệu của nhiều công thức, trừ phần đã có', access: 'open' },
      { key: 'kit_orders', href: '/my/orders', label: 'Đơn bộ kit', desc: 'Theo dõi bộ kit đã đặt, xử lý đơn khách đặt', access: 'member', needs: 'orders' },
      { key: 'watches', href: '/my/watches', label: 'Theo dõi nguyên liệu', desc: 'Báo khi nguyên liệu có nơi bán, giảm giá hoặc có tin chia lẻ gần bạn', access: 'member' },
    ],
  },
  {
    key: 'workshop', label: 'Xưởng của tôi',
    items: [
      { key: 'pantry', href: '/my/pantry', label: 'Tủ nguyên liệu', desc: 'Số gam còn lại, hạn dùng, công thức làm được ngay', access: 'member' },
      { key: 'my_equipment', href: '/my/equipment', label: 'Bộ dụng cụ', desc: 'Đánh dấu dụng cụ đã có, khi làm từng bước sẽ tự tích sẵn', access: 'member' },
      { key: 'templates', href: '/mau-cong-thuc', label: 'Mẫu công thức', desc: 'Khung theo loại sản phẩm: % từng pha, pH, cách làm, dụng cụ, thử ổn định, vi sinh', access: 'open', free: 'Mẫu cơ bản và cảnh báo', premium: 'Như gói Miễn phí; công thức ý tưởng nằm ở Công thức Pro' },
      { key: 'equipment', href: '/equipment', label: 'Dụng cụ và thao tác', desc: 'Dụng cụ, kỹ thuật pha chế, thứ tự các pha', access: 'open' },
      { key: 'batches', href: '/my/batches', label: 'Nhật ký mẻ', desc: 'Mẻ đã làm, thử ổn định nhanh, hôm nay cần kiểm tra', access: 'member', free: 'Bộ mẫu, nhắc mốc, kết luận', premium: 'Thêm biểu đồ pH và khối lượng theo ngày' },
      { key: 'prices', href: '/my/prices', label: 'Giá của tôi', desc: 'Giá bạn mua, so với giá cộng đồng', access: 'member' },
      { key: 'pif', href: '/my/pif', label: 'Hồ sơ sản phẩm (PIF)', desc: 'Bản nháp hồ sơ thông tin sản phẩm ASEAN, danh mục việc còn thiếu trước khi gia công', access: 'premium', free: 'Xem danh mục kiểm tra mức sẵn sàng', premium: 'Lập, lưu, tải COA, SDS, phiếu kiểm nghiệm, in hồ sơ' },
    ],
  },
  {
    key: 'community', label: 'Cộng đồng',
    items: [
      { key: 'forum', href: '/community', label: 'Diễn đàn', desc: 'Hỏi đáp, chia sẻ kinh nghiệm', access: 'open' },
      { key: 'feed', href: '/feed', label: 'Bảng tin', desc: 'Hoạt động của người bạn theo dõi', access: 'member' },
      { key: 'guide', href: '/guide', label: 'Hướng dẫn cho người mới', desc: 'An toàn, vệ sinh, cân đo, bảo quản', access: 'open' },
      { key: 'governance', href: '/governance', label: 'Quy chế và minh bạch', desc: 'Cách kiểm duyệt, đề cử điều hành viên, số liệu kiểm duyệt', access: 'open' },
    ],
  },
]

/** Công cụ trên trang từng công thức (không nằm ở menu) */
export const RECIPE_TOOLS: Feature[] = [
  { key: 'make', href: '', label: 'Chế độ làm từng bước, ghi mẻ', desc: '', access: 'open' },
  { key: 'print', href: '', label: 'Phiếu pha chế in được, nhãn sản phẩm', desc: '', access: 'open', free: 'Bản in cơ bản', premium: 'Phiếu mẻ đầy đủ' },
  { key: 'history', href: '', label: 'Lịch sử phiên bản, so sánh phiên bản', desc: '', access: 'open', free: 'Dòng thời gian, đổi thông tin', premium: 'Diễn biến tỷ lệ, so sánh chi tiết' },
  { key: 'optimize', href: '', label: 'Tối ưu chức năng, cảm giác, độ thấm', desc: '', access: 'open', free: 'Xem phân tích', premium: 'Gợi ý chi tiết, áp dụng' },
  { key: 'buy', href: '', label: 'Mua nguyên liệu cho mẻ, chi phí', desc: '', access: 'open' },
  { key: 'feedback', href: '', label: 'Đánh giá, làm thử, ghi hợp / không hợp với da', desc: '', access: 'member' },
  { key: 'claims', href: '', label: 'Kiểm tra lời quảng cáo trên nhãn', desc: '', access: 'open' },
  { key: 'recipe_legal', href: '', label: 'Kiểm tra pháp lý công thức 6 khu vực', desc: '', access: 'premium' },
  { key: 'pif', href: '', label: 'Lập hồ sơ sản phẩm (PIF) từ công thức', desc: '', access: 'premium', free: 'Danh mục kiểm tra mức sẵn sàng', premium: 'Lập và in hồ sơ' },
]

/** Giới hạn khác nhau giữa hai gói (đồng bộ với CSDL: skin_profile_limit, chính sách RLS is_premium) */
export const PLAN_LIMITS: { label: string; free: string; premium: string }[] = [
  { label: 'Hồ sơ da', free: '1', premium: '10' },
  { label: 'Công thức Pro', free: 'Tên và tóm tắt', premium: 'Đủ % từng pha, cách làm, bản in' },
  { label: 'Hướng dẫn dùng nguyên liệu', free: 'Không', premium: 'pH, nồng độ tối ưu, kết hợp' },
  { label: 'Phân tích thành phần mỹ phẩm', free: '5 nhãn mỗi tháng', premium: 'Không giới hạn, so sánh hai nhãn cạnh nhau' },
  { label: 'Gửi duyệt công thức', free: '1 lần mỗi ngày', premium: '3 lần mỗi ngày' },
  { label: 'Pháp lý', free: 'Tóm tắt 6 khu vực, chất cấm trong nhãn', premium: 'Giới hạn từng chất theo khu vực, pháp lý từng công thức' },
  { label: 'Tối ưu công thức', free: 'Xem phân tích và tên gợi ý', premium: 'Gợi ý chi tiết, áp dụng vào phòng pha chế' },
  { label: 'So sánh phiên bản', free: 'Dòng thời gian, số thay đổi', premium: 'Diễn biến tỷ lệ, so sánh từng nguyên liệu và bước' },
  { label: 'Học từ phản hồi da', free: 'Lưu phản hồi, xem tổng', premium: 'Chỉ ra nguyên liệu nghi ngờ, tự chỉnh xếp hạng' },
  { label: 'Thử ổn định nhanh', free: 'Bộ mẫu 5 điều kiện, nhắc mốc, kết luận', premium: 'Thêm biểu đồ pH và khối lượng' },
  { label: 'Phiếu pha chế', free: 'Cảnh báo, bảng cân, các bước', premium: 'Thêm dụng cụ, sơ đồ, cân thực tế, nhật ký mẻ' },
  { label: 'Hồ sơ sản phẩm (PIF)', free: 'Danh mục kiểm tra mức sẵn sàng', premium: 'Lập, lưu, tải tệp, in hồ sơ' },
  { label: 'Đặt thiết kế', free: 'Không', premium: 'Công thức thiết kế riêng theo hồ sơ da' },
  { label: 'Trang riêng @ten', free: 'Không', premium: 'Có, kèm lượt mở theo kênh' },
  { label: 'Bộ kit theo công thức', free: 'Xem và đặt mua', premium: 'Đăng bán bộ kit cho công thức mở và công thức Pro' },
]

/** Mục mua bán chỉ hiện trong menu, bản đồ 9 bước và các trang khi đã có dữ liệu (xem lib/market-open.ts); trang vẫn mở được bằng địa chỉ */
/** kit_shop: OpenCosmetic đã có giá để tự đóng bộ kit; orders: có ít nhất một nơi bán bộ kit (thành viên hoặc OpenCosmetic) */
export type MarketKey = 'suppliers' | 'kits' | 'kit_shop' | 'orders' | 'group_buys' | 'sharing'
export type MarketOpen = Record<MarketKey, boolean>
export const MARKET_CLOSED: MarketOpen = { suppliers: false, kits: false, kit_shop: false, orders: false, group_buys: false, sharing: false }

type MenuEntry = { key: string; /** tên trong menu, nếu khác tên ở bảng so sánh */ label?: string; desc?: string }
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
      { key: 'guide', label: 'Bắt đầu từ đây', desc: 'Cho người mới: an toàn, vệ sinh, cân đo, bảo quản' },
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

/** Tên hiển thị các gói (mã gói Pro trong CSDL vẫn là premium) */
export const PLAN_NAME = { free: 'Miễn phí', pro: 'Pro', business: 'Business' } as const

/** Giới thiệu ngắn từng gói cho trang nâng cấp: mỗi dòng một nhóm tính năng */
export const PLAN_HIGHLIGHTS: Record<keyof typeof PLAN_NAME, { title: string; text: string }[]> = {
  free: [
    { title: 'Thư viện công thức mở', text: 'Đọc, làm từng bước, in bản cơ bản, đăng và chia sẻ công thức theo CC BY-SA 4.0' },
    { title: 'Phòng pha chế', text: 'Tự phối công thức, kiểm tra tổng 100%, chất bảo quản, pH, cảm giác và độ thấm' },
    { title: 'Làn da', text: '1 hồ sơ da, xếp hạng nguyên liệu hợp da, ghi phản hồi hợp / không hợp' },
    { title: 'Nguyên liệu và an toàn', text: 'Tra cứu, so sánh nguyên liệu, phân tích thành phần 5 nhãn mỗi tháng, tóm tắt pháp lý 6 khu vực' },
    { title: 'Đi chợ và xưởng', text: 'Giỏ đi chợ, giá của tôi, tủ nguyên liệu, dụng cụ và nhật ký mẻ' },
    { title: 'Công cụ công thức', text: 'Xem phân tích tối ưu, dòng thời gian phiên bản, tên các gợi ý cải tiến' },
  ],
  pro: [
    { title: 'Công thức Pro', text: 'Công thức ý tưởng cho khí hậu Việt Nam: đủ % từng pha, pH, cách làm, cách thử ổn định, mở thẳng trong phòng pha chế' },
    { title: 'Tối ưu nâng cao', text: 'Gợi ý chi tiết và áp dụng một chạm vào phòng pha chế' },
    { title: 'Học từ phản hồi da', text: 'Chỉ ra nguyên liệu nghi gây không hợp, tự chỉnh xếp hạng; lưu tới 10 hồ sơ da' },
    { title: 'Phiên bản và phiếu mẻ', text: 'So sánh chi tiết từng nguyên liệu, diễn biến tỷ lệ; phiếu pha chế mẻ đầy đủ có nhật ký' },
    { title: 'Hướng dẫn nguyên liệu', text: 'pH hiệu quả, nồng độ tối ưu theo tác dụng, nên kết hợp, cần tránh' },
    { title: 'Nhãn, pháp lý và đặt thiết kế', text: 'Phân tích thành phần không giới hạn, giới hạn từng chất tại 6 khu vực; đặt công thức thiết kế riêng theo hồ sơ da' },
    { title: 'Bán bộ kit', text: 'Đăng bán bộ nguyên liệu cân sẵn cho công thức bạn làm thành thạo; nhận đơn, trả lời và được người mua đánh giá' },
    { title: 'Trang riêng', text: 'Địa chỉ @ten để đặt ở mạng xã hội, đếm lượt mở theo từng kênh' },
    { title: 'Hồ sơ sản phẩm (PIF)', text: 'Bản nháp hồ sơ thông tin sản phẩm ASEAN: phiếu công bố nháp, COA, SDS, phiếu kiểm nghiệm, danh mục việc còn thiếu' },
  ],
  business: [
    { title: 'Khuyến mãi của cửa hàng', text: 'Mã giảm giá hoặc giảm tự động, đặt hạn, số lượt, mức đơn tối thiểu; tự trừ vào đơn bộ kit' },
    { title: 'Giới thiệu mã mua ở cửa hàng', text: 'Hiện mã dùng trên website của bạn ngay ở trang cửa hàng' },
    { title: 'Tiếp thị liên kết', text: 'Tự đặt mức hoa hồng; mỗi người tiếp thị có liên kết riêng, trang ghi nhận đơn họ mang tới' },
    { title: 'Sổ hoa hồng', text: 'Biết cần trả ai, bao nhiêu, khi nào; người nhận xác nhận khi tiền về' },
  ],
}
