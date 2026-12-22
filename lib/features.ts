/**
 * Danh mục tính năng dùng chung: một nơi duy nhất định nghĩa nhóm, đường dẫn và mức truy cập.
 * Menu "Khám phá", chân trang, trang Của tôi và bảng so sánh gói ở /premium đều đọc từ đây,
 * nên thêm hay chuyển một tính năng giữa các gói chỉ cần sửa file này (và chặn tương ứng ở trang / CSDL).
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
  /** không hiện trong menu Khám phá (vẫn hiện ở bảng so sánh) */
  hideInMenu?: boolean
}
export type FeatureGroup = { key: string; label: string; /** tên ngắn trên thanh đầu trang */ short: string; icon: IconName; desc: string; items: Feature[] }

export const ACCESS_LABEL: Record<Access, string> = { open: 'Mọi người', member: 'Thành viên', premium: 'Pro' }

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    key: 'recipes', short: 'Công thức', label: 'Công thức', icon: 'science', desc: 'Tìm, làm theo, đăng công thức, phân tích thành phần',
    items: [
      { key: 'library', href: '/', label: 'Thư viện công thức mở', desc: 'Tìm, lọc theo loại da; xếp hạng công thức và nguyên liệu', access: 'open' },
      { key: 'top', href: '/#xep-hang', label: 'Xếp hạng', desc: 'Công thức theo điểm ★, nguyên liệu dùng nhiều nhất', access: 'open', hideInMenu: true },
      { key: 'new', href: '/recipes/new', label: 'Đăng công thức', desc: 'Chỉ cần nhập thành phần: chia pha, cách làm gợi ý, kiểm tra an toàn tự động, gửi duyệt', access: 'member' },
      { key: 'decode', href: '/giai-ma-nhan', label: 'Phân tích thành phần mỹ phẩm', desc: 'Ước lượng tỷ lệ từ nhãn, chất cấm, kiểm tra lời quảng cáo', access: 'member', free: '5 nhãn mỗi tháng', premium: 'Không giới hạn, thêm giới hạn từng chất theo 6 khu vực' },
      { key: 'saved', href: '/my/collections', label: 'Bộ sưu tập và yêu thích', desc: 'Lưu công thức, gom thành bộ sưu tập chia sẻ được', access: 'member', hideInMenu: true },
      { key: 'premium_recipes', href: '/?tab=pro', label: 'Công thức Pro', desc: 'Công thức do ban biên tập soạn theo 13 tiêu chuẩn', access: 'premium', free: 'Xem tên, công dụng, nhãn INCI, cảnh báo' , premium: 'Xem đủ tỷ lệ, quy trình, bản in, file tải' },
      { key: 'exclusive', href: '/?tab=pro&dat=1', label: 'Đặt thiết kế', desc: 'Công thức thiết kế riêng theo hồ sơ da', access: 'premium' },
    ],
  },
  {
    key: 'skin', short: 'Làn da', label: 'Theo làn da', icon: 'face', desc: 'Hồ sơ da, nguyên liệu và công thức hợp với bạn',
    items: [
      { key: 'skin_profile', href: '/my/skin', label: 'Hồ sơ da của tôi', desc: 'Loại da, độ nhạy, vấn đề da, dị ứng; gợi ý công thức hợp', access: 'member', free: '1 hồ sơ', premium: '10 hồ sơ (theo mùa, cho người thân)' },
      { key: 'skin_match', href: '/skin-match', label: 'Nguyên liệu hợp làn da', desc: 'Xếp hạng nguyên liệu theo hồ sơ, học từ phản hồi hợp / không hợp của bạn', access: 'open', free: 'Xếp hạng theo hồ sơ', premium: 'Thêm học từ phản hồi da' },
      { key: 'lab', href: '/lab', label: 'Phòng pha chế', desc: 'Thử tỷ lệ, xem điểm hợp da, cảm giác trên da, liều hoạt chất, pH', access: 'open' },
      { key: 'skin_research', href: '/skin-research', label: 'Nghiên cứu về da', desc: 'Phương pháp chấm điểm và nguồn tham khảo', access: 'open' },
    ],
  },
  {
    key: 'ingredients', short: 'Nguyên liệu', label: 'Nguyên liệu, an toàn', icon: 'biotech', desc: 'Tra cứu, so sánh và pháp lý',
    items: [
      { key: 'ingredients', href: '/ingredients', label: 'Thư viện nguyên liệu', desc: 'Chức năng, liều dùng, đặc tính với da, nơi mua, đánh giá', access: 'open', premium: 'Hướng dẫn dùng: pH hiệu quả, nồng độ tối ưu theo tác dụng, nên kết hợp, cần tránh' },
      { key: 'compare', href: '/ingredients/compare', label: 'So sánh nguyên liệu', desc: 'Đặt cạnh nhau tối đa 4 nguyên liệu', access: 'open' },
      { key: 'legal', href: '/legal', label: 'Quy định 6 khu vực', desc: 'Cơ quan quản lý, thủ tục, ghi nhãn, quy tắc thành phần', access: 'open', free: 'Tóm tắt theo khu vực', premium: 'Thủ tục, ghi nhãn và nguồn văn bản' },
    ],
  },
  {
    key: 'sourcing', short: 'Mua sắm', label: 'Mua và chia sẻ', icon: 'storefront', desc: 'Nơi mua, giá, chia lẻ và mua chung',
    items: [
      { key: 'suppliers', href: '/suppliers', label: 'Nơi mua', desc: 'Danh bạ cửa hàng, giá theo 100 g, lọc theo tỉnh', access: 'open' },
      { key: 'sharing', href: '/sharing', label: 'Chia lẻ và tin cần', desc: 'Thành viên gần bạn chia phần dư hoặc tìm nguyên liệu', access: 'open' },
      { key: 'kits', href: '/kits', label: 'Bộ kit theo công thức', desc: 'Bộ nguyên liệu cân sẵn cho từng công thức, thành viên đăng bán', access: 'open', free: 'Xem và đặt mua', premium: 'Đăng bán bộ kit' },
      { key: 'group_buys', href: '/group-buys', label: 'Mua chung', desc: 'Chia gói lớn theo gam với thành viên cùng tỉnh', access: 'open' },
      { key: 'shopping', href: '/shopping', label: 'Giỏ đi chợ', desc: 'Gộp nguyên liệu của nhiều công thức, trừ phần đã có', access: 'open' },
      { key: 'kit_orders', href: '/my/orders', label: 'Đơn bộ kit', desc: 'Theo dõi bộ kit đã đặt, xử lý đơn khách đặt', access: 'member', hideInMenu: true },
      { key: 'watches', href: '/my/watches', label: 'Theo dõi nguyên liệu', desc: 'Báo khi có hàng, giảm giá hoặc tin chia lẻ gần bạn', access: 'member', hideInMenu: true },
    ],
  },
  {
    key: 'workshop', short: 'Xưởng', label: 'Xưởng của tôi', icon: 'inventory_2', desc: 'Nguyên liệu, dụng cụ, thao tác và nhật ký mẻ',
    items: [
      { key: 'pantry', href: '/my/pantry', label: 'Tủ nguyên liệu', desc: 'Số gam còn lại, hạn dùng, công thức làm được ngay', access: 'member' },
      { key: 'my_equipment', href: '/my/equipment', label: 'Bộ dụng cụ', desc: 'Đánh dấu dụng cụ đã có, chế độ làm tự tích', access: 'member' },
      { key: 'templates', href: '/mau-cong-thuc', label: 'Mẫu hồ sơ công thức', desc: 'Khung theo loại sản phẩm: % từng pha, pH, cách làm, dụng cụ, thử ổn định, vi sinh', access: 'open', free: 'Mẫu cơ bản và cảnh báo', premium: 'Thêm các mẫu ý tưởng mới cho khí hậu Việt Nam' },
      { key: 'equipment', href: '/equipment', label: 'Dụng cụ và thao tác', desc: 'Dụng cụ, kỹ thuật pha chế, thứ tự các pha', access: 'open' },
      { key: 'batches', href: '/my/batches', label: 'Nhật ký mẻ', desc: 'Mẻ đã làm, thử ổn định nhanh, hôm nay cần kiểm tra', access: 'member', free: 'Bộ mẫu, nhắc mốc, kết luận', premium: 'Thêm biểu đồ pH và khối lượng theo ngày' },
      { key: 'prices', href: '/my/prices', label: 'Giá của tôi', desc: 'Giá bạn mua, so với giá cộng đồng', access: 'member' },
      { key: 'pif', href: '/my/pif', label: 'Hồ sơ PIF', desc: 'Bản nháp hồ sơ thông tin sản phẩm ASEAN, danh mục việc còn thiếu trước khi gia công', access: 'premium', free: 'Xem danh mục kiểm tra mức sẵn sàng', premium: 'Lập, lưu, tải COA, SDS, phiếu kiểm nghiệm, in hồ sơ' },
    ],
  },
  {
    key: 'community', short: 'Cộng đồng', label: 'Cộng đồng', icon: 'groups', desc: 'Thảo luận, hướng dẫn và quy chế',
    items: [
      { key: 'forum', href: '/community', label: 'Diễn đàn', desc: 'Hỏi đáp, chia sẻ kinh nghiệm', access: 'open' },
      { key: 'feed', href: '/feed', label: 'Bảng tin', desc: 'Hoạt động của người bạn theo dõi', access: 'member', hideInMenu: true },
      { key: 'guide', href: '/guide', label: 'Hướng dẫn cho người mới', desc: 'An toàn, vệ sinh, cân đo, bảo quản', access: 'open' },
      { key: 'governance', href: '/governance', label: 'Quy chế và minh bạch', desc: 'Cách kiểm duyệt, đề cử điều hành viên, số liệu kiểm duyệt', access: 'open' },
      { key: 'developers', href: '/developers', label: 'Dữ liệu mở và API', desc: 'Tải dữ liệu, API công thức', access: 'open' },
    ],
  },
]

/** Công cụ trên trang từng công thức (không nằm ở menu) */
export const RECIPE_TOOLS: Feature[] = [
  { key: 'make', href: '', label: 'Chế độ làm từng bước, ghi mẻ', desc: '', access: 'open' },
  { key: 'print', href: '', label: 'Phiếu pha chế in được, nhãn sản phẩm', desc: '', access: 'open', free: 'Bản in cơ bản', premium: 'Phiếu mẻ đầy đủ' },
  { key: 'history', href: '', label: 'Lịch sử phiên bản, so sánh phiên bản', desc: '', access: 'open', free: 'Dòng thời gian, đổi thông tin', premium: 'Diễn biến tỷ lệ, so sánh chi tiết' },
  { key: 'optimize', href: '', label: 'Tối ưu chức năng, cảm giác, hấp thụ', desc: '', access: 'open', free: 'Xem phân tích', premium: 'Gợi ý chi tiết, áp dụng' },
  { key: 'buy', href: '', label: 'Mua nguyên liệu cho mẻ, chi phí', desc: '', access: 'open' },
  { key: 'feedback', href: '', label: 'Đánh giá, làm thử, ghi hợp / không hợp với da', desc: '', access: 'member' },
  { key: 'claims', href: '', label: 'Kiểm tra lời quảng cáo trên nhãn', desc: '', access: 'open' },
  { key: 'recipe_legal', href: '', label: 'Kiểm tra pháp lý công thức 6 khu vực', desc: '', access: 'premium' },
  { key: 'pif', href: '', label: 'Lập hồ sơ PIF từ công thức', desc: '', access: 'premium', free: 'Danh mục kiểm tra mức sẵn sàng', premium: 'Lập và in hồ sơ' },
]

/** Giới hạn khác nhau giữa hai gói (đồng bộ với CSDL: skin_profile_limit, chính sách RLS is_premium) */
export const PLAN_LIMITS: { label: string; free: string; premium: string }[] = [
  { label: 'Hồ sơ da', free: '1', premium: '10' },
  { label: 'Công thức Pro', free: 'Tên, công dụng, INCI, cảnh báo', premium: 'Đầy đủ, in, tải file' },
  { label: 'Hướng dẫn dùng nguyên liệu', free: 'Không', premium: 'pH, nồng độ tối ưu, kết hợp' },
  { label: 'Phân tích thành phần mỹ phẩm', free: '5 nhãn mỗi tháng', premium: 'Không giới hạn' },
  { label: 'Pháp lý', free: 'Tóm tắt 6 khu vực, chất cấm trong nhãn', premium: 'Giới hạn từng chất theo khu vực, pháp lý từng công thức' },
  { label: 'Tối ưu công thức', free: 'Xem phân tích và tên gợi ý', premium: 'Gợi ý chi tiết, áp dụng vào phòng pha chế' },
  { label: 'So sánh phiên bản', free: 'Dòng thời gian, số thay đổi', premium: 'Diễn biến tỷ lệ, so sánh từng nguyên liệu và bước' },
  { label: 'Học từ phản hồi da', free: 'Lưu phản hồi, xem tổng', premium: 'Chỉ ra nguyên liệu nghi ngờ, tự chỉnh xếp hạng' },
  { label: 'Thử ổn định nhanh', free: 'Bộ mẫu 5 điều kiện, nhắc mốc, kết luận', premium: 'Thêm biểu đồ pH và khối lượng' },
  { label: 'Phiếu pha chế', free: 'Cảnh báo, bảng cân, các bước', premium: 'Thêm dụng cụ, sơ đồ, cân thực tế, nhật ký mẻ' },
  { label: 'Hồ sơ PIF', free: 'Danh mục kiểm tra mức sẵn sàng', premium: 'Lập, lưu, tải tệp, in hồ sơ' },
  { label: 'Đặt thiết kế', free: 'Không', premium: 'Công thức thiết kế riêng theo hồ sơ da' },
  { label: 'Bộ kit theo công thức', free: 'Xem và đặt mua', premium: 'Đăng bán bộ kit cho công thức mở và công thức Pro' },
]

export const menuGroups = () => FEATURE_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !i.hideInMenu) }))

/** Tên hiển thị hai gói (mã trong CSDL vẫn là premium) */
export const PLAN_NAME = { free: 'Miễn phí', pro: 'Pro' } as const

/** Giới thiệu ngắn từng gói cho trang nâng cấp: mỗi dòng một nhóm tính năng */
export const PLAN_HIGHLIGHTS: { free: { title: string; text: string }[]; pro: { title: string; text: string }[] } = {
  free: [
    { title: 'Thư viện công thức mở', text: 'Đọc, làm từng bước, in bản cơ bản, đăng và chia sẻ công thức theo CC BY-SA 4.0' },
    { title: 'Phòng pha chế', text: 'Tự phối công thức, kiểm tra tổng 100%, chất bảo quản, pH, cảm giác và độ hấp thụ' },
    { title: 'Làn da', text: '1 hồ sơ da, xếp hạng nguyên liệu hợp da, ghi phản hồi hợp / không hợp' },
    { title: 'Nguyên liệu và an toàn', text: 'Tra cứu, so sánh nguyên liệu, phân tích thành phần 5 nhãn mỗi tháng, tóm tắt pháp lý 6 khu vực' },
    { title: 'Mua và xưởng', text: 'Giá nơi bán, mua chung, chia sẻ nguyên liệu, kho và dụng cụ của tôi' },
    { title: 'Công cụ công thức', text: 'Xem phân tích tối ưu, dòng thời gian phiên bản, tên các gợi ý cải tiến' },
  ],
  pro: [
    { title: 'Công thức Pro', text: 'Công thức do ban biên tập soạn theo bộ tiêu chuẩn chi tiết: đầy đủ tỷ lệ, quy trình, bản in và file tải về' },
    { title: 'Tối ưu nâng cao', text: 'Gợi ý chi tiết và áp dụng một chạm vào phòng pha chế' },
    { title: 'Học từ phản hồi da', text: 'Chỉ ra nguyên liệu nghi gây không hợp, tự chỉnh xếp hạng; lưu tới 10 hồ sơ da' },
    { title: 'Phiên bản và phiếu mẻ', text: 'So sánh chi tiết từng nguyên liệu, diễn biến tỷ lệ; phiếu pha chế mẻ đầy đủ có nhật ký' },
    { title: 'Hướng dẫn nguyên liệu', text: 'pH hiệu quả, nồng độ tối ưu theo tác dụng, nên kết hợp, cần tránh' },
    { title: 'Nhãn, pháp lý và đặt thiết kế', text: 'Phân tích thành phần không giới hạn, giới hạn từng chất tại 6 khu vực; đặt công thức thiết kế riêng theo hồ sơ da' },
    { title: 'Bán bộ kit', text: 'Đăng bán bộ nguyên liệu cân sẵn cho công thức bạn làm thành thạo; nhận đơn, trả lời và được người mua đánh giá' },
    { title: 'Hồ sơ PIF', text: 'Bản nháp hồ sơ thông tin sản phẩm ASEAN: phiếu công bố nháp, COA, SDS, phiếu kiểm nghiệm, danh mục việc còn thiếu' },
  ],
}
