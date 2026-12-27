/**
 * Ba trang giới thiệu theo nhóm khách (/danh-cho/[nhom]): mỗi trang nói một lời hứa, vài bước làm được ngay và vài bài đọc thêm.
 * Chỉ dẫn tới thứ trang đã có. Kiểm thử: scripts/check-audience.mts
 */
export { AUDIENCE_SLUGS, audienceHref } from './audience-slugs.ts'

export type AudienceStep = {
  title: string; text: string; href: string; go: string
  pro?: boolean
  /** cần tài khoản: khách bấm thì hộp đăng nhập mở tại chỗ */
  member?: boolean
}
export type Audience = {
  slug: string
  /** tên ngắn ở trang chủ */
  chip: string
  h1: string; lead: string; seo: string; desc: string
  start: { href: string; go: string }
  steps: AudienceStep[]
  /** phần riêng của trang */
  part: 'quang-cao' | 'tinh-han' | 'rieng-cho-da'
  posts: string[]
  lessons: string[]
}

export const AUDIENCES: Audience[] = [
  {
    slug: 'nghe-lam-dep', chip: 'Spa, KOL, KOC',
    h1: 'Tư vấn mỹ phẩm dựa trên bảng thành phần',
    lead: 'Dành cho spa, KOL, KOC và người bán. Khách hỏi lọ này có hợp da không, bạn mở bảng thành phần ra và trả lời được.',
    seo: 'Hiểu thành phần để tư vấn mỹ phẩm: spa, KOL, KOC',
    desc: 'Phân tích nhãn trước khi nhận quảng cáo hoặc nhập hàng, soát bài đăng cho khỏi viết như thuốc, gửi khách bản tóm tắt dễ đọc. Có gói miễn phí.',
    start: { href: '/giai-ma-nhan', go: 'Phân tích một sản phẩm' },
    steps: [
      { title: 'Đọc sản phẩm trước khi nhận', text: 'Dán bảng thành phần để biết chất nào đáng chú ý, hợp loại da nào và có chất bị cấm không.', href: '/giai-ma-nhan', go: 'Phân tích nhãn' },
      { title: 'Soát bài trước khi đăng', text: 'Trang chỉ ra câu viết như thuốc, câu cần bằng chứng, kèm gợi ý viết lại.', href: '/giai-ma-nhan/loi-quang-cao', go: 'Soát lời quảng cáo' },
      { title: 'Gửi khách bản tóm tắt', text: 'Trong kết quả phân tích có nút tạo liên kết. Khách mở xem được ngay, không cần tài khoản.', href: '/giai-ma-nhan?mau=1#ket-qua', go: 'Xem kết quả mẫu' },
      { title: 'So hai sản phẩm cho khách', text: 'Khách phân vân giữa hai lọ thì đặt hai nhãn cạnh nhau, chỉ ra chỗ khác nhau.', href: '/giai-ma-nhan/so-sanh', go: 'So sánh hai nhãn', pro: true },
      { title: 'Giữ kho của tiệm', text: 'Ghi số lượng, hạn dùng và mức báo sắp hết cho từng sản phẩm đang dùng cho khách.', href: '/my/kho-my-pham', go: 'Mở kho mỹ phẩm', member: true },
    ],
    part: 'quang-cao',
    posts: ['hoat-chat-cho-spa', 'hoat-chat-cho-da-tham-nam', 'phuc-hoi-hang-rao-bao-ve-da', 'ban-my-pham-handmade-can-giay-to-gi'],
    lessons: ['doc-bang-thanh-phan', 'chat-can-chu-y'],
  },
  {
    slug: 'kho-my-pham', chip: 'Kho mỹ phẩm của bạn',
    h1: 'Biết lọ nào cần dùng trước, lọ nào sắp hết',
    lead: 'Nhập ngày mở nắp và số tháng trên vỏ, trang tính hạn thật của từng lọ rồi nhắc bạn trước khi hết hạn.',
    seo: 'Tính hạn dùng mỹ phẩm sau khi mở nắp, theo dõi kho',
    desc: 'Tính hạn dùng mỹ phẩm theo ngày mở nắp và ký hiệu 6M, 12M trên vỏ. Lưu cả tủ vào kho để biết lọ nào cần dùng trước, lọ nào sắp hết, có nhắc hạn miễn phí.',
    start: { href: '#tinh-han', go: 'Tính hạn một lọ' },
    steps: [
      { title: 'Ghi các lọ đang mở', text: 'Bắt đầu với những lọ dùng mỗi ngày. Tên, ngày mở nắp và số tháng trên vỏ là đủ.', href: '/my/kho-my-pham', go: 'Mở kho mỹ phẩm', member: true },
      { title: 'Dùng trước lọ sắp hết hạn', text: 'Kho xếp lọ gần hết hạn lên đầu. Có lọ còn dưới 30 ngày thì trang nhắc mỗi tuần một lần.', href: '/my/kho-my-pham#nhac-han', go: 'Chọn cách nhắc', member: true },
      { title: 'Xem thành phần trước khi mua thêm', text: 'Dán nhãn của lọ định mua để biết nó có chất chính nào, rồi hãy quyết định có cần thêm một lọ nữa.', href: '/giai-ma-nhan', go: 'Phân tích nhãn' },
    ],
    part: 'tinh-han',
    posts: ['phuc-hoi-hang-rao-bao-ve-da', 'top-10-chat-cap-am-cho-da'],
    lessons: ['doc-bang-thanh-phan', 'theo-doi-me'],
  },
  {
    slug: 'lam-rieng-cho-da', chip: 'Da của riêng bạn',
    h1: 'Mỹ phẩm làm riêng cho da của bạn',
    lead: 'Trả lời vài câu về da, nhận danh sách chất hợp và công thức hợp, rồi chỉnh thành công thức của riêng bạn.',
    seo: 'Tự làm mỹ phẩm riêng cho da mình: chọn chất, công thức',
    desc: 'Chọn loại da, vấn đề và chất cần tránh. Trang xếp hạng nguyên liệu hợp da, gợi ý công thức và giúp bạn chỉnh tỷ lệ, ghi lại da hợp hay không. Miễn phí.',
    start: { href: '/skin-match', go: 'Trả lời câu hỏi về da' },
    steps: [
      { title: 'Cho trang biết da của bạn', text: 'Loại da, điều muốn cải thiện và chất cần tránh. Ba bước, không cần tài khoản.', href: '/skin-match', go: 'Bắt đầu' },
      { title: 'Chọn công thức hợp nhất', text: 'Mỗi công thức có điểm hợp da kèm lý do. Công thức có chất bạn cần tránh thì không hiện.', href: '/skin-match#cong-thuc-hop', go: 'Xem công thức hợp' },
      { title: 'Chỉnh thành của riêng bạn', text: 'Bớt mùi, đổi dầu, tăng giảm hoạt chất. Trang báo ngay khi vượt liều hoặc lệch pH.', href: '/lab', go: 'Mở Phòng pha chế' },
      { title: 'Ghi lại da hợp hay không', text: 'Dùng thử rồi bấm Hợp hoặc Không hợp ở trang công thức. Gói Pro còn chỉ ra chất nghi làm da khó chịu.', href: '/my/skin', go: 'Mở hồ sơ da', member: true },
    ],
    part: 'rieng-cho-da',
    posts: ['hoat-chat-duoc-yeu-thich-2026', 'cach-lam-toner-niacinamide-tai-nha', 'top-10-hoat-chat-lam-diu-da'],
    lessons: ['chinh-cong-thuc', 'me-hai-toner'],
  },
]

export const audienceBy = (slug: string) => AUDIENCES.find((a) => a.slug === slug)
