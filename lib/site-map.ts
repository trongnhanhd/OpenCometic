/**
 * Bản đồ 9 chặng dẫn luồng tạo công thức: mỗi chặng chỉ gồm những trang giúp làm xong chặng đó. Trang khác nằm ở OFF_MAP, kèm thanh dẫn tới nó.
 * Thêm trang mới thì thêm vào một trong hai: scripts/check-site-map.mts báo lỗi khi có trang chưa xếp hoặc xếp hai nơi.
 */
import type { MarketKey, MarketOpen } from './features.ts'
import { pricesOf, STOPS, type StopKey } from './journey.ts'

export type Sub = {
  title: string
  /** đường dẫn; hàm khi cần biết công thức nào */
  href: string | ((recipe: string) => string)
  /** các trang thuộc bước nhỏ này */
  at?: RegExp
  /** thẻ hoặc mục trên trang công thức thuộc bước nhỏ này */
  ids?: string[]
  /** chỉ có với công thức của chính người xem */
  own?: boolean
  /** không liệt kê trong bản đồ, chỉ để biết vị trí */
  quiet?: boolean
  /** khu mua bán: chỉ liệt kê khi đã có dữ liệu */
  needs?: MarketKey
  /** trang chung mở đúng phần của công thức đang theo */
  forRecipe?: (slug: string) => string
  /** khách chưa đăng nhập không thấy phần này trên trang công thức */
  member?: boolean
}

const PART = '^/recipes/(?!(?:new|dong-gop)$)[^/]+'
/** Công thức của trang đang mở; bỏ trống khi trang không thuộc công thức nào */
export const recipeOf = (path: string) => (new RegExp(`${PART}`).test(path) ? decodeURIComponent(path.split('/')[2]) : '')
const page = (tail: string) => new RegExp(`${PART}/(${tail})$`)

export const SITE_MAP: Record<StopKey, Sub[]> = {
  brief: [
    { title: 'Loại da phù hợp', href: (r) => `${r}#loai-da`, ids: ['loai-da'] },
    { title: 'Bắt đầu từ mẫu', href: '/mau-cong-thuc', at: /^\/mau-cong-thuc(\/|$)/ },
    { title: 'Chọn dạng nền', href: '/nen', at: /^\/nen$/ },
    { title: 'Trình soạn', href: '/recipes/new', at: /^\/recipes\/(new|[^/]+\/edit)$/, quiet: true },
    { title: 'Đóng góp công thức', href: '/recipes/dong-gop', at: /^\/recipes\/dong-gop$/, quiet: true },
  ],
  formula: [
    { title: 'Bảng thành phần', href: (r) => `${r}#muc-thanh-phan`, at: new RegExp(`${PART}$`), ids: ['thanh-phan', 'muc-thanh-phan', 'cong-cu'] },
    { title: 'Thư viện nguyên liệu', href: '/ingredients', at: /^\/(ingredients$|ingredients\/(?!compare$))/ },
    { title: 'So sánh nguyên liệu', href: '/ingredients/compare', at: /^\/ingredients\/compare$/ },
    { title: 'Phòng pha chế', href: '/lab', at: /^\/lab(\/phieu)?$/, quiet: true },
  ],
  steps: [
    { title: 'Các bước pha', href: (r) => `${r}#muc-cach-lam`, ids: ['cach-lam', 'muc-cach-lam', 'quy-trinh', 'canh-bao-cach-lam'] },
    { title: 'Dụng cụ và thao tác', href: '/equipment', at: /^\/equipment$/ },
    { title: 'Dụng cụ của tôi', href: '/my/equipment', at: /^\/my\/equipment$/, quiet: true },
  ],
  cost: [
    { title: 'Đi chợ nguyên liệu', href: (r) => `${r}/mua`, at: page('mua'), ids: ['bo-kit'] },
    { title: 'Giỏ đi chợ', href: '/shopping', at: /^\/shopping$/ },
    { title: 'Tủ nguyên liệu', href: '/my/pantry', at: /^\/my\/pantry$/ },
    { title: 'Bảng giá', href: '/my/prices', forRecipe: pricesOf, at: /^\/my\/prices$/ },
    { title: 'Nơi mua', href: '/suppliers', needs: 'suppliers', at: /^\/suppliers(\/|$)/ },
    { title: 'Mua bộ kit', href: (r) => `${r}/bo-kit`, at: page('bo-kit'), quiet: true },
    { title: 'Đặt làm sẵn', href: (r) => `${r}/dat-lam`, at: page('dat-lam'), quiet: true },
    { title: 'Mua từ thành viên', href: '/kits', at: /^\/(kits|group-buys|sharing)(\/|$)/, quiet: true },
    { title: 'Nguồn riêng', href: '/my/sources', at: /^\/my\/(sources|watches)$/, quiet: true },
  ],
  check: [
    { title: 'Cảnh báo an toàn', href: (r) => `${r}#an-toan`, ids: ['an-toan'] },
    { title: 'Da và pháp lý', href: (r) => `${r}#tuan-thu`, member: true, ids: ['hop-da-phap-ly', 'muc-hop-da-phap-ly', 'tuan-thu', 'canh-bao-da-phap-ly'] },
    { title: 'Pháp lý 6 khu vực', href: (r) => `${r}/legal`, at: page('legal') },
    { title: 'Tối ưu', href: (r) => `${r}/optimize`, at: page('optimize') },
  ],
  review: [{ title: 'Gửi duyệt', href: (r) => `${r}#gui-duyet`, ids: ['gui-duyet'], own: true }],
  make: [
    { title: 'Làm từng bước', href: (r) => `${r}/make`, at: page('make') },
    { title: 'Phiếu pha chế', href: (r) => `${r}/print`, at: page('print') },
    { title: 'In nhãn chai', href: (r) => `${r}/label`, at: page('label') },
  ],
  watch: [{ title: 'Nhật ký mẻ', href: '/my/batches', at: /^\/my\/batches(\/|$)/ }],
  dossier: [
    { title: 'Hồ sơ sản phẩm', href: '/my/pif', at: /^\/my\/pif(\/|$)/ },
    { title: 'Tổng kết', href: (r) => `${r}/hoan-thanh`, at: page('hoan-thanh'), own: true },
  ],
}

/** Phần trên trang công thức không thuộc luồng tạo: người khác đánh giá, bàn luận */
export const OFF_PARTS = ['cong-dong-danh-gia', 'muc-cong-dong-danh-gia', 'cong-dong', 'danh-gia', 'phan-tich', 'canh-bao-con-lai', 'anh', 'on-dinh', 'tham-dinh', 'cay-phai-sinh']

/**
 * Trang không thuộc luồng tạo công thức, và thanh dẫn tới nó (lib/sections.ts, lib/admin-nav.ts, trang Của tôi).
 * Bản đồ vẫn hiện, chấm đỏ giữ ở nơi vừa dừng để bấm quay lại; hide: ẩn hẳn vì người đang mở trang đó làm việc khác.
 */
export const OFF_MAP: { bar: string; at: RegExp; hide?: boolean }[] = [
  { bar: 'Công thức', at: /^\/($|top$|u\/|s\/|@|exclusive(\/|$)|my\/(favorites|collections)$|collections\/)/ },
  { bar: 'Trang công thức', at: page('history|compare') },
  { bar: 'Tra cứu thành phần', at: /^\/(giai-ma-nhan(\/(?!loi-quang-cao$)|$)|legal$|dau-nen$|lam-dac$|chat-tay-rua$|nhu-hoa$|tinh-dau$|chong-oxy-hoa$|giu-am$|chinh-ph$|sap-va-bo$|nhom-nguyen-lieu$)/ },
  { bar: 'Làn da', at: /^\/(skin-match(\/ban-do)?|my\/skin|skin-research)$/ },
  { bar: 'Mua và trao đổi', at: /^\/(dat-lam-chung|lab\/dat-lam)$/ },
  { bar: 'Học tự pha', at: /^\/(guide$|blog(\/|$))/ },
  { bar: 'Khoá học', at: /^\/khoa-hoc(\/|$)/, hide: true },
  { bar: 'Cộng đồng', at: /^\/(community(\/|$)|feed$)/ },
  { bar: 'Của tôi', at: /^\/my$/ },
  { bar: 'Đơn hàng', at: /^\/cua-toi\/don-hang(\/|$)/, hide: true },
  { bar: 'Bán hàng', at: /^\/my\/(cua-hang(\/bao-cao)?|nhan-dat-lam(\/phieu)?|trang-rieng|tiep-thi|gioi-thieu)$/, hide: true },
  { bar: 'Tài khoản', at: /^\/(my\/(account|appeals)|notifications|login|huy-thu|nang-cap(\/cua-hang-mau)?)$/, hide: true },
  { bar: 'Kết quả được chia sẻ', at: /^\/kq\//, hide: true },
  { bar: 'Tra cứu thành phần', at: /^\/giai-ma-nhan\/loi-quang-cao$/, hide: true },
  { bar: 'Làn da', at: /^\/my\/kho-my-pham$/, hide: true },
  { bar: 'Dành cho từng nhóm', at: /^\/danh-cho\//, hide: true },
  { bar: 'Về dự án', at: /^\/(about|transparency|governance|terms|privacy|offline)$/, hide: true },
  { bar: 'Quản trị', at: /^\/admin(\/|$)/, hide: true },
  { bar: 'Tiếng Anh', at: /^\/en(\/|$)/, hide: true },
]
/** Trang quản lý, bán hàng, tài khoản, quy chế: không hiện bản đồ */
export const mapHidden = (path: string) => OFF_MAP.some((x) => x.hide && x.at.test(path))

export type Place = { stop: number; sub: Sub }

/** Mọi bước nhỏ chứa một trang: một với trang thuộc luồng tạo công thức, không có với trang ở OFF_MAP */
export const placesOf = (path: string): Place[] =>
  STOPS.flatMap((s, stop) => SITE_MAP[s.key].filter((sub) => sub.at?.test(path)).map((sub) => ({ stop, sub })))

/** Đang ở chặng nào, bước nhỏ nào. part: thẻ hoặc mục đang mở trên trang công thức */
export function placeOf(path: string, part = ''): Place | null {
  if (part && new RegExp(`${PART}$`).test(path)) {
    if (OFF_PARTS.includes(part)) return null
    for (const [stop, s] of STOPS.entries()) {
      const sub = SITE_MAP[s.key].find((x) => x.ids?.includes(part))
      if (sub) return { stop, sub }
    }
  }
  return placesOf(path)[0] ?? null
}

/** Các bước nhỏ của một chặng, kèm đường dẫn. open: công thức của trang đang mở; own: công thức của người xem mà bản đồ đang bám theo; market: khu mua bán đã có dữ liệu; guest: khách chưa đăng nhập */
export function subsOf(stop: number, market: MarketOpen, open?: string, own?: string, guest = false): { sub: Sub; href: string }[] {
  return SITE_MAP[STOPS[stop].key].flatMap((sub) => {
    if (sub.quiet || (sub.needs && !market[sub.needs]) || (sub.member && guest)) return []
    const slug = sub.own ? (open && open !== own ? undefined : own) : open ?? own
    if (typeof sub.href === 'string') return [{ sub, href: slug && sub.forRecipe ? sub.forRecipe(slug) : sub.href }]
    return slug ? [{ sub, href: sub.href(`/recipes/${encodeURIComponent(slug)}`) }] : []
  })
}
