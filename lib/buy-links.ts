/** Link mua tiếp thị (Shopee, Lazada, website riêng của shop) của nguyên liệu và dụng cụ. Ràng buộc cuối cùng nằm ở affiliate_links_ok() trong CSDL. */

export const PLATFORM = { shopee: 'Shopee', lazada: 'Lazada', web: 'Website của shop' } as const
export type Platform = keyof typeof PLATFORM
export type ItemKind = 'ingredient' | 'equipment'
/** Trang có nút mua; quản trị xem lượt bấm theo từng nơi */
export type BuySource = 'lab' | 'inci' | 'ingredient' | 'recipe' | 'basket' | 'other'
export const SOURCE_NAME: Record<BuySource, string> = { lab: 'Phòng pha chế', inci: 'Phân tích thành phần', ingredient: 'Trang nguyên liệu', recipe: 'Đi chợ của công thức', basket: 'Giỏ đi chợ', other: 'Nơi khác' }

/** Một link như lưu trong cột affiliate_links */
export type StoredLink = {
  platform: Platform; seller: string; url: string; active?: boolean
  /** Giá nguyên gói (đồng, chưa gồm phí gửi), số gam của gói và ngày xem giá. Có thể chưa biết. */
  price_vnd?: number; pack_g?: number; priced_on?: string
}
/** Phần gửi xuống trình duyệt: không kèm link đích, mọi lượt mua đi qua /mua để đếm */
export type BuyLink = Pick<StoredLink, 'platform' | 'seller' | 'price_vnd' | 'pack_g' | 'priced_on'>
type LinkId = Pick<StoredLink, 'platform' | 'seller'>
export type BuyMap = Record<string, BuyLink[]>

export const MAX_LINKS = 6
export const DISCLOSURE = 'Liên kết tiếp thị: OpenCosmetic có thể nhận hoa hồng khi bạn mua qua các link này, giá bạn trả không đổi.'

const HOST: Record<Platform, RegExp> = {
  shopee: /^(([a-z0-9-]+\.)*shopee\.vn|([a-z0-9-]+\.)?(shope|shp)\.ee)$/,
  lazada: /^([a-z0-9-]+\.)*lazada\.vn$/,
  // Website riêng: tên miền thường, không nhận địa chỉ IP hay trang giả tên hai sàn
  web: /^(?!.*(shopee|lazada|shope\.ee|shp\.ee))([a-z0-9-]+\.)+[a-z]{2,}$/,
}

/** Đọc link dán vào: nhận Shopee, Lazada và website của shop, tự biết là nơi nào */
export function readShopUrl(text: string): { platform: Platform; url: string } | null {
  const url = URL.parse(text.trim())
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.href.length > 500) return null
  if (url.pathname === '/' && !url.search) return null
  const platform = (Object.keys(HOST) as Platform[]).find((p) => HOST[p].test(url.hostname))
  return platform ? { platform, url: url.href } : null
}

const same = (a: LinkId, b: LinkId) => a.platform === b.platform && a.seller.toLowerCase() === b.seller.toLowerCase()

/** Giá chỉ đúng với đúng sản phẩm đó: giữ giá cũ khi link không đổi, link mới thì bỏ */
export const keepPrice = (old: StoredLink | undefined, link: StoredLink): StoredLink =>
  old?.url === link.url ? { ...link, price_vnd: old.price_vnd, pack_g: old.pack_g, priced_on: old.priced_on } : link

/** Thêm link; cùng sàn và nhà bán thì thay link cũ */
export const putLink = (links: StoredLink[], link: StoredLink) =>
  links.some((x) => same(x, link)) ? links.map((x) => (same(x, link) ? link : x)) : [...links, link]
export const dropLink = (links: StoredLink[], link: LinkId) => links.filter((x) => !same(x, link))
export const setActive = (links: StoredLink[], link: LinkId, active: boolean) => links.map((x) => (same(x, link) ? { ...x, active } : x))

/** Link đang bật, bỏ link đích */
export const shownLinks = (links: StoredLink[]): BuyLink[] => links.filter((x) => x.active !== false).map(({ platform, seller, price_vnd, pack_g, priced_on }) => ({ platform, seller, price_vnd, pack_g, priced_on }))

export const buyHref = (kind: ItemKind, id: string, link: LinkId, source: BuySource) =>
  `/mua?${new URLSearchParams({ loai: kind, ma: id, san: link.platform, shop: link.seller, tu: source })}`

/** Link rút gọn do trang tiếp thị của sàn tạo. Link sản phẩm chép từ thanh địa chỉ không mang mã của mình. Website riêng thì tuỳ thoả thuận với shop nên không xét. */
export const isAffiliateUrl = (url: string) => readShopUrl(url)?.platform === 'web' || /^https:\/\/(s\.shopee\.vn|shope\.ee|([a-z0-9-]+\.)?shp\.ee|[sc]\.lazada\.vn)\//.test(url)

/** Giá đã xem quá số ngày này thì nhắc là có thể đã đổi */
export const PRICE_STALE_DAYS = 30
export const priceIsOld = (l: BuyLink, now = Date.now()) => !!l.priced_on && now - Date.parse(l.priced_on) > PRICE_STALE_DAYS * 864e5

export const linkVndPerG = (l: BuyLink) => (l.price_vnd && l.pack_g ? l.price_vnd / l.pack_g : null)

/** Số gói cần mua để đủ g gam và tiền phải trả; null khi chưa biết giá hoặc cỡ gói */
export function packsFor(l: BuyLink, g: number): { packs: number; cost: number } | null {
  if (!l.price_vnd || !l.pack_g) return null
  const packs = Math.max(1, Math.ceil(g / l.pack_g - 1e-9))
  return { packs, cost: packs * l.price_vnd }
}

/** Nơi có giá mỗi gam thấp trước, nơi chưa rõ giá sau cùng */
export const sortLinks = (links: BuyLink[]) => links.toSorted((a, b) => (linkVndPerG(a) ?? Infinity) - (linkVndPerG(b) ?? Infinity) || a.seller.localeCompare(b.seller, 'vi'))

export type ShopNeed = { id: string; name: string; g: number }
export type ShopLine = ShopNeed & { link: BuyLink; buy: { packs: number; cost: number } | null }
export type ShopGroup = { platform: Platform; seller: string; lines: ShopLine[]; /** Tổng tiền các món đã rõ giá */ cost: number; unpriced: number }

/**
 * Chia danh sách cần mua cho ít shop nhất, vì mỗi shop là một lần trả phí gửi.
 * Mỗi lượt chọn shop có nhiều món còn thiếu nhất; bằng nhau thì ưu tiên shop rõ giá nhiều món hơn, rồi tổng tiền thấp hơn.
 * Không xét hoa hồng.
 */
export function planShops(needs: ShopNeed[], map: BuyMap): { groups: ShopGroup[]; left: ShopNeed[] } {
  let left = needs.filter((n) => n.g > 0)
  const groups: ShopGroup[] = []
  while (left.length) {
    const shops = new Map<string, ShopGroup>()
    for (const n of left) {
      for (const link of map[n.id] ?? []) {
        const key = `${link.platform} ${link.seller.toLowerCase()}`
        const s = shops.get(key) ?? { platform: link.platform, seller: link.seller, lines: [], cost: 0, unpriced: 0 }
        const buy = packsFor(link, n.g)
        s.lines.push({ ...n, link, buy })
        s.cost += buy?.cost ?? 0
        s.unpriced += buy ? 0 : 1
        shops.set(key, s)
      }
    }
    const best = [...shops.values()].sort((a, b) => b.lines.length - a.lines.length || a.unpriced - b.unpriced || a.cost - b.cost || a.seller.localeCompare(b.seller, 'vi'))[0]
    if (!best) break
    groups.push(best)
    const got = new Set(best.lines.map((l) => l.id))
    left = left.filter((n) => !got.has(n.id))
  }
  return { groups, left }
}
