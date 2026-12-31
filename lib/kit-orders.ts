/** Bộ kit do OpenCosmetic tự đóng gói từ công thức. Bộ kit thành viên đăng bán nằm ở lib/kits.ts. */
export const KIT_SIZES = [50, 100, 200]
/** Máy chủ trả lời quá chậm hoặc lỗi kỹ thuật */
export const KIT_BUSY = 'Máy chủ đang bận nên chưa tải được bộ kit. Hãy đợi vài giây rồi thử lại'
export const KIT_DEFAULT_G = 100
/** Bộ mua kèm. Giá từng bộ là tổng giá các món quản trị nhập ở trang Giá và kho; các món này khớp kit_basic_equipment() trong CSDL. */
export const KIT_ADDONS = [
  { key: 'chai-lo', label: 'Thêm bộ chai lọ chiết + giấy đo pH', ids: ['eq_jars', 'eq_ph_meter'] },
  { key: 'nguoi-moi', label: 'Thêm bộ dụng cụ cơ bản cho người mới', ids: ['eq_scale', 'eq_beaker', 'eq_spatula'] },
] as const
export type KitAddonKey = (typeof KIT_ADDONS)[number]['key']
export const KIT_MIN_G = 10
export const KIT_MAX_G = 5000
/** Số nguyên liệu nhiều nhất trong một đơn, khớp kit_source() trong CSDL */
export const KIT_MAX_LINES = 60

export type KitItem = {
  kind: 'ingredient' | 'equipment'
  id: string
  name_vi: string
  inci_name: string | null
  /** lượng công thức cần; 0 là thêm từng chút để chỉnh pH; dụng cụ thì trống */
  needed_gram: number | null
  pack_gram: number | null
  packs: number
  packed_gram: number | null
  unit_price_vnd: number | null
  line_total_vnd: number | null
  sellable: boolean
  in_stock: boolean
  /** người mua có lấy món này */
  included: boolean
}
/** Kết quả của hàm generate_recipe_kit() trong CSDL */
export type KitQuote = {
  recipe_id: string
  recipe_title: string
  batch_size_gram: number
  items: KitItem[]
  self_prepared: { id: string; name_vi: string; needed_gram: number }[]
  goods_total_vnd: number | null
  ship_fee_vnd: number | null
  /** phí gửi thường, và mức tiền hàng được miễn phí gửi (trống: không miễn phí) */
  ship_fee_base_vnd: number
  free_ship_from_vnd: number | null
  /** giảm phí gửi khi trả trước bằng VietQR */
  vietqr_ship_discount_vnd: number
  total_vnd: number | null
  available: boolean
}

/** Bộ kit dựng từ công thức đã xuất bản, hoặc từ công thức đang thử ở Phòng pha chế */
export type KitSource = { recipeId: string } | { formula: { id: string; pct: number }[] }

/**
 * Đặt mua cả giỏ: đổi số gam từng món thành một "công thức" để dùng chung bảng giá và cách đặt với bộ kit.
 * Tỷ lệ làm tròn xuống, để món cần đúng một gói 10 g không bị tính thành hai gói; món 0 g (thêm từng chút để chỉnh pH) vẫn kèm một gói nhỏ. Trống khi vượt mức một đơn nhận được.
 */
export function basketSource(lines: { id: string; g: number }[]): { source: KitSource; grams: number } | null {
  const grams = Math.max(KIT_MIN_G, Math.ceil(lines.reduce((n, x) => n + x.g, 0)))
  if (!lines.length || lines.length > KIT_MAX_LINES || grams > KIT_MAX_G) return null
  return { source: { formula: lines.map((x) => ({ id: x.id, pct: Math.floor((x.g / grams) * 1e10) / 1e8 })) }, grams }
}

/** Món đặt được ngay: có bán và đủ hàng cho cỡ mẻ đang chọn */
export const canBuy = (i: KitItem) => i.sellable && i.in_stock
export type KitSums = { goods: number; ship: number; total: number }
/** Tổng tiền khi người mua chỉ lấy các món trong picked. Cùng cách tính với create_kit_order(), hàm đó sẽ kiểm tra lại. */
export function kitTotals(kit: KitQuote, picked: KitItem[], pay: KitOrder['payment_method']): KitSums {
  const goods = picked.reduce((n, i) => n + Number(i.line_total_vnd ?? 0), 0)
  const ship = shipFee(goods, pay, kit.ship_fee_base_vnd, kit)
  return { goods, ship, total: goods + ship }
}
/** Phí gửi của đơn OpenCosmetic, khớp kit_ship_fee() trong CSDL */
export const shipFee = (goods: number, pay: KitOrder['payment_method'], base: number, rule: { free_ship_from_vnd: number | null; vietqr_ship_discount_vnd: number }) =>
  rule.free_ship_from_vnd != null && goods >= rule.free_ship_from_vnd ? 0 : Math.max(0, base - (pay === 'VIETQR' ? rule.vietqr_ship_discount_vnd : 0))

/** Gói thường nhiều hơn một mẻ cần: số mẻ cùng cỡ làm được từ các gói nhận về. Trống khi chỉ đủ một mẻ hoặc chất thêm từng chút. */
export function batchesText(i: KitItem) {
  const n = i.needed_gram && i.packed_gram ? Math.floor(i.packed_gram / i.needed_gram + 1e-9) : 0
  return n < 2 ? null : n > 10 ? 'Đủ dùng cho hơn 10 mẻ' : `Đủ dùng cho ${n} mẻ`
}

const RETAIL_G = [10, 20, 30, 50, 100, 200, 500, 1000]
/** Quy cách chiết lẻ gần nhất cho món chưa có trong kho: cần 3 g thì gợi ý gói 10 g */
export function retailPack(need: number): { pack_gram: number; packs: number } {
  const pack_gram = RETAIL_G.find((g) => g >= need - 1e-9) ?? RETAIL_G[RETAIL_G.length - 1]
  return { pack_gram, packs: Math.max(1, Math.ceil(need / pack_gram - 1e-9)) }
}
/** Món kèm quy cách để hiện: chưa bán thì lấy quy cách gợi ý */
export function shownPack(i: KitItem) {
  if (i.pack_gram != null || i.needed_gram == null) return i
  const p = retailPack(i.needed_gram)
  return { ...i, ...p, packed_gram: p.packs * p.pack_gram }
}

export type KitAddon = { key: KitAddonKey; label: string; items: KitItem[]; price: number; /** đủ hàng để bán cả bộ */ ok: boolean; /** đã có giá */ priced: boolean }
/** Hai bộ mua kèm theo báo giá. Thiếu giá hoặc thiếu hàng một món thì cả bộ chưa bán. */
export const kitAddons = (kit: KitQuote): KitAddon[] => KIT_ADDONS.map((a) => {
  const items = a.ids.flatMap((id) => kit.items.filter((i) => i.kind === 'equipment' && i.id === id))
  const priced = items.length === a.ids.length
  return { key: a.key, label: a.label, items, price: items.reduce((n, i) => n + Number(i.line_total_vnd ?? 0), 0), priced, ok: priced && items.every(canBuy) }
})

export type KitOrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED'
export type KitOrder = {
  id: string
  /** kit: bộ nguyên liệu tự làm; made: đặt làm sẵn (lib/made.ts) */
  kind: 'kit' | 'made'
  /** đơn đặt làm: số sản phẩm, mỗi sản phẩm nặng batch_size_gram */
  quantity: number
  difficulty: string | null
  /** cửa hàng, chuyên gia khách chọn; trống là OpenCosmetic làm. Tên giữ như lúc đặt */
  maker_id: string | null
  maker_name: string | null
  /** đợt đặt chung sinh ra đơn này; số người và khối lượng chốt lúc khoá */
  group: { id: string; people: number; total_gram: number; pay_by: string } | null
  user_id: string | null
  recipe_title: string
  batch_size_gram: number
  recipient: string | null
  phone: string | null
  province: string | null
  address: string | null
  note: string | null
  goods_total_vnd: number
  ship_fee_vnd: number
  total_vnd: number
  payment_method: 'VIETQR' | 'COD'
  payment_code: string
  status: KitOrderStatus
  hold_until: string | null
  carrier: string | null
  tracking_code: string | null
  /** lý do quản trị viên ghi khi huỷ */
  cancel_reason: string | null
  rating: number | null
  review: string | null
  created_at: string
  /** nguyên liệu người mua không lấy */
  left_out: string[]
  recipe: { slug: string } | null
  items: { id: number; item_kind: string; name_vi: string; needed_gram: number | null; pack_gram: number | null; packs: number; line_total_vnd: number }[]
}
export const KIT_ORDER_SELECT =
  'id, kind, quantity, difficulty, maker_id, maker_name, user_id, recipe_title, batch_size_gram, recipient, phone, province, address, note, goods_total_vnd, ship_fee_vnd, total_vnd, payment_method, payment_code, status, hold_until, carrier, tracking_code, cancel_reason, rating, review, created_at, left_out, recipe:recipes(slug), group:made_groups(id, people, total_gram, pay_by), items:kit_order_items(id, item_kind, name_vi, needed_gram, pack_gram, packs, line_total_vnd)'

/** Đơn đặt từ trang Đi chợ hoặc giỏ gửi nguyên liệu rời nên CSDL đặt tên chung; nơi đặt nằm ở đầu ghi chú (xem from của OrderBuy) */
export function orderTitle(o: Pick<KitOrder, 'recipe_title' | 'note'>) {
  if (o.recipe_title !== 'Công thức tự phối') return o.recipe_title
  const from = /^Đi chợ cho “(.+?)”(?:\. |$)|^Đặt từ (Giỏ đi chợ)/.exec(o.note ?? '')
  return from?.[1] ?? from?.[2] ?? o.recipe_title
}

export const PAY_LABEL: Record<KitOrder['payment_method'], string> = { VIETQR: 'Chuyển khoản VietQR', COD: 'Trả tiền khi nhận hàng (COD)' }
const STATUS: Record<KitOrderStatus, string> = { PENDING_PAYMENT: 'Chờ thanh toán', PAID: 'Đang đóng gói', SHIPPING: 'Đang giao', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã huỷ' }
/** Đơn COD không chờ chuyển tiền mà chờ đóng gói (đơn đặt làm: chờ làm) */
export const orderStatus = (o: Pick<KitOrder, 'status' | 'payment_method' | 'kind'>) =>
  o.status === 'PAID' || (o.status === 'PENDING_PAYMENT' && o.payment_method === 'COD') ? (o.kind === 'made' ? 'Đang làm' : 'Đang đóng gói') : STATUS[o.status]
/** Các bước của một đơn để vẽ thanh tiến trình */
export const orderSteps = (o: Pick<KitOrder, 'payment_method'>): KitOrderStatus[] => (o.payment_method === 'COD' ? ['PENDING_PAYMENT', 'SHIPPING', 'COMPLETED'] : ['PENDING_PAYMENT', 'PAID', 'SHIPPING', 'COMPLETED'])
/** Đơn VietQR chưa trả tiền mà đã quá hạn giữ hàng: người khác đặt trước là mất hàng */
export const holdExpired = (o: Pick<KitOrder, 'status' | 'hold_until'>) => o.status === 'PENDING_PAYMENT' && o.hold_until != null && Date.parse(o.hold_until) < Date.now()

/** Bộ lọc PostgREST: đơn đang chờ đóng gói và gửi */
export const TO_SHIP = 'status.eq.PAID,and(status.eq.PENDING_PAYMENT,payment_method.eq.COD)'

const gram = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
export const fmtG = (n: number) => `${gram.format(Number(n))} g`
/** "2 gói 50 g"; dụng cụ là "1 món" */
export const packText = (i: { packs: number; pack_gram: number | null }) => (i.pack_gram == null ? `${i.packs} món` : i.packs === 1 ? `1 gói ${fmtG(i.pack_gram)}` : `${i.packs} gói ${fmtG(i.pack_gram)}`)
/** Cỡ đơn viết cho người đọc: "Mẻ 100 g", hoặc "2 × 100 g" với đơn đặt làm */
export const orderSize = (o: Pick<KitOrder, 'kind' | 'quantity' | 'batch_size_gram'>) => (o.kind === 'made' ? `${o.quantity} × ${fmtG(o.batch_size_gram)}` : `Mẻ ${fmtG(o.batch_size_gram)}`)
/** Lượng công thức cần; dưới 0,01 g thì ghi rõ là lượng rất nhỏ */
export const needText = (n: number | null) => (n == null ? '–' : Number(n) === 0 ? 'thêm từng chút' : Number(n) < 0.01 ? 'dưới 0,01 g' : fmtG(n))
