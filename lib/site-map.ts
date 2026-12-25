/**
 * Mọi trang của web xếp vào 9 chặng của bản đồ; mỗi chặng gồm nhiều bước nhỏ, mỗi bước nhỏ là một nhóm trang.
 * Thêm trang mới thì thêm vào đây: scripts/check-site-map.mts báo lỗi khi có trang chưa thuộc bước nào hoặc thuộc hai bước.
 */
import type { MarketKey, MarketOpen } from './features.ts'
import { STOPS, type StopKey } from './journey.ts'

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
}

const PART = '^/recipes/(?!(?:new|dong-gop)$)[^/]+'
const page = (tail: string) => new RegExp(`${PART}/(${tail})$`)

export const SITE_MAP: Record<StopKey, Sub[]> = {
  brief: [
    { title: 'Tìm công thức', href: '/', at: /^\/($|top$|u\/|s\/|@|en(\/|$))/ },
    { title: 'Mẫu công thức', href: '/mau-cong-thuc', at: /^\/mau-cong-thuc(\/|$)/ },
    { title: 'Công thức đã lưu', href: '/my/collections', at: /^\/(my\/(favorites|collections)$|collections\/)/ },
    { title: 'Hồ sơ da', href: '/my/skin', at: /^\/(my\/skin|skin-research)$/ },
    { title: 'Loại da phù hợp', href: (r) => `${r}#loai-da`, ids: ['loai-da'] },
    { title: 'Đặt công thức riêng', href: '/exclusive', at: /^\/exclusive(\/|$)/ },
    { title: 'Hướng dẫn', href: '/guide', at: /^\/(guide|about|offline)$/ },
    { title: 'Của tôi', href: '/my', at: /^\/(my|my\/account|my\/(gioi-thieu|cua-hang|cua-hang\/bao-cao|tiep-thi|trang-rieng|nhan-dat-lam(\/phieu)?)|huy-thu|nang-cap(\/cua-hang-mau)?|login|admin\/premium|admin\/bo-kit|admin\/dat-lam|admin\/kho|admin\/don-hang|admin\/don-hang\/phieu|admin\/shops|admin\/promotions|admin\/requests)$/ },
    { title: 'Trình soạn', href: '/recipes/new', at: /^\/recipes\/(new|[^/]+\/edit)$/, quiet: true },
    { title: 'Đóng góp công thức', href: '/recipes/dong-gop', at: /^\/recipes\/dong-gop$/, quiet: true },
  ],
  formula: [
    { title: 'Bảng thành phần', href: (r) => `${r}#muc-thanh-phan`, at: new RegExp(`${PART}$`), ids: ['thanh-phan', 'muc-thanh-phan', 'cong-cu'] },
    { title: 'Thư viện nguyên liệu', href: '/ingredients', at: /^\/(ingredients$|ingredients\/(?!compare$)|admin\/(ingredients|guides)(\/|$))/ },
    { title: 'Hợp da của tôi', href: '/skin-match', at: /^\/skin-match(\/ban-do)?$/ },
    { title: 'So sánh nguyên liệu', href: '/ingredients/compare', at: /^\/ingredients\/compare$/ },
    { title: 'Phân tích thành phần', href: '/giai-ma-nhan', at: /^\/giai-ma-nhan(\/|$)/ },
    { title: 'Phòng pha chế', href: '/lab', at: /^\/lab(\/(phieu|dat-lam))?$/ },
    { title: 'Theo dõi nguyên liệu', href: '/my/watches', at: /^\/my\/watches$/ },
  ],
  steps: [
    { title: 'Các bước pha', href: (r) => `${r}#muc-cach-lam`, ids: ['cach-lam', 'muc-cach-lam', 'quy-trinh', 'canh-bao-cach-lam'] },
    { title: 'Dụng cụ và thao tác', href: '/equipment', at: /^\/equipment$/ },
    { title: 'Dụng cụ của tôi', href: '/my/equipment', at: /^\/my\/equipment$/ },
  ],
  cost: [
    { title: 'Đi chợ nguyên liệu', href: (r) => `${r}/mua`, at: page('mua'), ids: ['bo-kit'] },
    { title: 'Mua bộ kit', href: (r) => `${r}/bo-kit`, needs: 'kit_shop', at: page('bo-kit') },
    { title: 'Đặt làm sẵn', href: (r) => `${r}/dat-lam`, needs: 'made', at: page('dat-lam') },
    { title: 'Đặt làm chung', href: '/dat-lam-chung', needs: 'made', at: /^\/dat-lam-chung$/ },
    { title: 'Nơi mua', href: '/suppliers', needs: 'suppliers', at: /^\/(admin\/)?suppliers(\/|$)/ },
    { title: 'Bảng giá', href: '/my/prices', at: /^\/my\/prices$/ },
    { title: 'Tủ nguyên liệu', href: '/my/pantry', at: /^\/my\/pantry$/ },
    { title: 'Nguồn riêng', href: '/my/sources', at: /^\/my\/sources$/ },
    { title: 'Giỏ đi chợ', href: '/shopping', at: /^\/shopping$/ },
    { title: 'Bộ kit', href: '/kits', needs: 'kits', at: /^\/kits(\/|$)/ },
    { title: 'Đơn mua', href: '/cua-toi/don-hang', needs: 'orders', at: /^\/cua-toi\/don-hang(\/|$)/ },
    { title: 'Mua chung', href: '/group-buys', needs: 'group_buys', at: /^\/group-buys(\/|$)/ },
    { title: 'Chia lẻ', href: '/sharing', needs: 'sharing', at: /^\/sharing(\/|$)/ },
  ],
  check: [
    { title: 'Cảnh báo an toàn', href: (r) => `${r}#an-toan`, ids: ['an-toan'] },
    { title: 'Da và pháp lý', href: (r) => `${r}#tuan-thu`, ids: ['hop-da-phap-ly', 'muc-hop-da-phap-ly', 'tuan-thu', 'canh-bao-da-phap-ly'] },
    { title: 'Pháp lý 6 khu vực', href: (r) => `${r}/legal`, at: page('legal') },
    { title: 'Tối ưu', href: (r) => `${r}/optimize`, at: page('optimize') },
    { title: 'Phiên bản', href: (r) => `${r}/history`, at: page('history|compare') },
    { title: 'Quy định mỹ phẩm', href: '/legal', at: /^\/legal$/ },
  ],
  review: [
    { title: 'Gửi duyệt', href: (r) => `${r}#gui-duyet`, ids: ['gui-duyet'], own: true },
    { title: 'Dịch tiếng Anh', href: (r) => `${r}/translate`, at: page('translate'), own: true },
    { title: 'Đánh giá', href: (r) => `${r}#cong-dong`, ids: ['cong-dong-danh-gia', 'muc-cong-dong-danh-gia', 'cong-dong', 'danh-gia', 'phan-tich', 'canh-bao-con-lai', 'anh', 'on-dinh', 'tham-dinh', 'cay-phai-sinh'] },
    { title: 'Cộng đồng', href: '/community', at: /^\/community(\/|$)/ },
    { title: 'Bảng tin', href: '/feed', at: /^\/feed$/ },
    { title: 'Thông báo', href: '/notifications', at: /^\/notifications$/ },
    { title: 'Kháng nghị', href: '/my/appeals', at: /^\/my\/appeals$/ },
    { title: 'Quy chế', href: '/governance', at: /^\/(governance|transparency|terms|privacy)$/ },
    { title: 'Kiểm duyệt', href: '/admin', at: /^\/admin($|\/(appeals|community|disputes|errors|nominations|photos|recipes|reports|warnings)$)/, quiet: true },
  ],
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

export type Place = { stop: number; sub: Sub }

/** Mọi bước nhỏ chứa một trang; trang xếp đúng thì chỉ có một */
export const placesOf = (path: string): Place[] =>
  STOPS.flatMap((s, stop) => SITE_MAP[s.key].filter((sub) => sub.at?.test(path)).map((sub) => ({ stop, sub })))

/** Đang ở chặng nào, bước nhỏ nào. part: thẻ hoặc mục đang mở trên trang công thức */
export function placeOf(path: string, part = ''): Place | null {
  if (part && new RegExp(`${PART}$`).test(path)) {
    for (const [stop, s] of STOPS.entries()) {
      const sub = SITE_MAP[s.key].find((x) => x.ids?.includes(part))
      if (sub) return { stop, sub }
    }
  }
  return placesOf(path)[0] ?? null
}

/** Các bước nhỏ của một chặng, kèm đường dẫn. open: công thức của trang đang mở; own: công thức của người xem mà bản đồ đang bám theo; market: khu mua bán đã có dữ liệu */
export function subsOf(stop: number, market: MarketOpen, open?: string, own?: string): { sub: Sub; href: string }[] {
  return SITE_MAP[STOPS[stop].key].flatMap((sub) => {
    if (sub.quiet || (sub.needs && !market[sub.needs])) return []
    if (typeof sub.href === 'string') return [{ sub, href: sub.href }]
    const slug = sub.own ? (open && open !== own ? undefined : own) : open ?? own
    return slug ? [{ sub, href: sub.href(`/recipes/${encodeURIComponent(slug)}`) }] : []
  })
}
