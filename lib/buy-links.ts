/** Link mua tiếp thị (Shopee, Lazada) của nguyên liệu và dụng cụ. Ràng buộc cuối cùng nằm ở affiliate_links_ok() trong CSDL. */

export const PLATFORM = { shopee: 'Shopee', lazada: 'Lazada' } as const
export type Platform = keyof typeof PLATFORM
export type ItemKind = 'ingredient' | 'equipment'
/** Trang có nút mua; quản trị xem lượt bấm theo từng nơi */
export type BuySource = 'lab' | 'inci' | 'other'

/** Một link như lưu trong cột affiliate_links */
export type StoredLink = { platform: Platform; seller: string; url: string; active?: boolean }
/** Phần gửi xuống trình duyệt: không kèm link đích, mọi lượt mua đi qua /mua để đếm */
export type BuyLink = Pick<StoredLink, 'platform' | 'seller'>
export type BuyMap = Record<string, BuyLink[]>

export const MAX_LINKS = 6
export const DISCLOSURE = 'Liên kết tiếp thị: OpenCosmetic có thể nhận hoa hồng khi bạn mua qua các link này, giá bạn trả không đổi.'

const HOST: Record<Platform, RegExp> = {
  shopee: /^(([a-z0-9-]+\.)*shopee\.vn|([a-z0-9-]+\.)?(shope|shp)\.ee)$/,
  lazada: /^([a-z0-9-]+\.)*lazada\.vn$/,
}

/** Đọc link dán vào: chỉ nhận trang của hai sàn, tự biết là sàn nào */
export function readShopUrl(text: string): { platform: Platform; url: string } | null {
  const url = URL.parse(text.trim())
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.href.length > 500) return null
  if (url.pathname === '/' && !url.search) return null
  const platform = (Object.keys(HOST) as Platform[]).find((p) => HOST[p].test(url.hostname))
  return platform ? { platform, url: url.href } : null
}

const same = (a: BuyLink, b: BuyLink) => a.platform === b.platform && a.seller.toLowerCase() === b.seller.toLowerCase()

/** Thêm link; cùng sàn và nhà bán thì thay link cũ */
export const putLink = (links: StoredLink[], link: StoredLink) =>
  links.some((x) => same(x, link)) ? links.map((x) => (same(x, link) ? link : x)) : [...links, link]
export const dropLink = (links: StoredLink[], link: BuyLink) => links.filter((x) => !same(x, link))
export const setActive = (links: StoredLink[], link: BuyLink, active: boolean) => links.map((x) => (same(x, link) ? { ...x, active } : x))

/** Link đang bật, bỏ link đích */
export const shownLinks = (links: StoredLink[]): BuyLink[] => links.filter((x) => x.active !== false).map(({ platform, seller }) => ({ platform, seller }))

export const buyHref = (kind: ItemKind, id: string, link: BuyLink, source: BuySource) =>
  `/mua?${new URLSearchParams({ loai: kind, ma: id, san: link.platform, shop: link.seller, tu: source })}`
