/** Đặt làm: OpenCosmetic, hoặc cửa hàng, chuyên gia đã được xác nhận, làm sẵn một công thức cho khách. Giá tính ở CSDL (create_made_order), các hàm dưới chỉ để hiện trước cho khách xem. */
import { shipFee, type KitOrder, type KitSums } from './kit-orders.ts'

/** Công thức cần làm: đã lưu trên web, mẫu công thức, hoặc công thức đang thử ở Phòng pha chế */
export type MadeSource = { recipeId: string } | { template: string } | { formula: { id: string; pct: number }[]; type: 'leave_on' | 'rinse_off' }

/** Cửa hàng hoặc chuyên gia đã được quản trị viên xác nhận nhận đặt làm */
export type MadeMaker = {
  id: string
  /** trống: nơi làm chưa có tài khoản trên trang */
  user_id: string | null
  kind: 'shop' | 'expert'
  name: string
  /** danh hiệu chuyên gia, ví dụ "Dược sĩ" */
  title: string | null
  intro: string | null
  producer: string
  /** trống: theo số ngày làm chung */
  lead_days: number | null
  /** giá so với bảng giá chung, 100 là bằng nhau */
  price_pct: number
  done: number
  rating: number | null
}
export const MAKER_KIND: Record<MadeMaker['kind'], string> = { shop: 'Cửa hàng', expert: 'Chuyên gia' }

/** Một đợt đặt chung đang gom (made_group_cards() trong CSDL) */
export type MadeGroup = {
  id: string
  closes_at: string
  base_vnd: number
  step_vnd: number
  price_pct: number
  people: number
  total_gram: number
  recipe: { slug: string; title: string; difficulty: string }
  /** trống là OpenCosmetic */
  maker: Pick<MadeMaker, 'id' | 'user_id' | 'kind' | 'name'> | null
  /** phần của người đang xem */
  mine: { gram: number; quantity: number } | null
}

/** Kết quả của hàm made_quote() trong CSDL */
export type MadeQuote = {
  title: string
  difficulty: string
  /** giá 50 g đầu, và mỗi 50 g thêm */
  base_vnd: number
  step_vnd: number
  allergens: string[]
  /** lý do chưa nhận làm công thức này */
  blocker: string | null
  open: boolean
  allow_cod: boolean
  lead_days: number
  max_gram: number
  /** nơi làm và số giấy chứng nhận */
  producer: string | null
  /** OpenCosmetic có tự làm không; không thì khách phải chọn trong makers */
  self: boolean
  makers: MadeMaker[]
  /** đặt chung gom trong mấy giờ; trống khi công thức này chỉ đặt riêng được */
  group_hours: number | null
  group_pay_hours: number
  groups: MadeGroup[]
  ship_fee_vnd: number
  free_ship_from_vnd: number | null
  vietqr_ship_discount_vnd: number
}

export const MADE_STEP_G = 50
export const MADE_MAX_QTY = 20
/** Số sản phẩm tối đa mỗi người trong một đợt đặt chung */
export const GROUP_MAX_QTY = 5
/** Giá một sản phẩm, khớp made_unit_price() trong CSDL: nơi làm có mức giá riêng thì làm tròn tới nghìn đồng */
export function madePrice(p: { base_vnd: number; step_vnd: number }, grams: number, pct = 100) {
  const v = p.base_vnd + (grams / MADE_STEP_G - 1) * p.step_vnd
  return pct === 100 ? v : Math.round((v * pct) / 100_000) * 1000
}
/** Giá thấp nhất khách trả được cho 50 g, tính cả các nơi làm */
export const madeFrom = (q: MadeQuote) => Math.min(...[...(q.self ? [100] : []), ...q.makers.map((m) => m.price_pct)].map((pct) => madePrice(q, MADE_STEP_G, pct)))
/** Các cỡ khách chọn được; cỡ lớn nhất do quản trị viên đặt */
export const madeSizes = (max: number) => [...new Set([...[50, 100, 200, 300, 500].filter((g) => g < max), max])]
/** Làm tròn một cỡ mẻ bất kỳ lên cỡ gần nhất đặt làm được */
export const nearestSize = (grams: number, max: number) => madeSizes(max).find((g) => g >= grams) ?? max
export function madeTotals(q: MadeQuote, grams: number, quantity: number, pay: KitOrder['payment_method'], pct = 100): KitSums {
  const goods = madePrice(q, grams, pct) * quantity
  const ship = shipFee(goods, pay, q.ship_fee_vnd, q)
  return { goods, ship, total: goods + ship }
}
/** Độ khó ghi ở mẫu công thức thành mã độ khó của công thức */
export const LEVEL_KEY: Record<string, string> = { 'Dễ': 'beginner', 'Trung bình': 'intermediate', 'Nâng cao': 'advanced' }

export type MadeLine = { position: number; name_vi: string; inci_name: string | null; percentage: number }
/** Số gam cần cân cho cả đơn */
export const madeGrams = (pct: number, o: Pick<KitOrder, 'batch_size_gram' | 'quantity'>) => (pct * Number(o.batch_size_gram) * o.quantity) / 100

/** Phần tiền của nơi làm trong một đơn */
export type MadePayout = { amount_vnd: number; paid_at: string | null }
export const MAKER_STATUS: Record<string, string> = { pending: 'Chờ xác nhận', approved: 'Đã xác nhận', declined: 'Chưa được xác nhận', paused: 'Đang tạm dừng' }

/** Tiền hàng của một người trong đợt, khớp made_group_share() trong CSDL: giá cả mẻ chia theo khối lượng, không cao hơn đặt riêng */
export function groupShare(p: { base_vnd: number; step_vnd: number }, pct: number, all: { people: number; total_gram: number }, grams: number, quantity: number) {
  const solo = madePrice(p, grams, pct) * quantity
  if (all.people < 2) return solo
  const batch = p.base_vnd + (all.total_gram / MADE_STEP_G - 1) * p.step_vnd
  return Math.max(1000, Math.min(solo, Math.round((batch * pct * grams * quantity) / all.total_gram / 100_000) * 1000))
}
/** Đợt sẽ có bao nhiêu người và gam nếu tôi đặt chừng này; đã ở trong đợt thì thay phần cũ. Chưa có đợt thì chỉ có mình tôi. */
export const withMe = (g: MadeGroup | null, grams: number, quantity: number) => ({
  people: (g?.people ?? 0) + (g?.mine ? 0 : 1),
  total_gram: (g?.total_gram ?? 0) - (g?.mine ? g.mine.gram * g.mine.quantity : 0) + grams * quantity,
})
/** Trang đặt làm mở sẵn cách đặt chung ở nơi làm của đợt này */
export const groupHref = (g: Pick<MadeGroup, 'recipe' | 'maker'>) => `/recipes/${g.recipe.slug}/dat-lam?chung=${g.maker?.id ?? 1}`
