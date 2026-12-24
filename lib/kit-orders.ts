import type { SupabaseClient } from '@supabase/supabase-js'

/** Bộ kit do OpenCosmetic tự đóng gói từ công thức. Bộ kit thành viên đăng bán nằm ở lib/kits.ts. */
export const KIT_SIZES = [100, 250, 500]
export const KIT_MIN_G = 10
export const KIT_MAX_G = 5000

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
  total_vnd: number | null
  available: boolean
}

export type KitOrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED'
export type KitOrder = {
  id: string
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
  tracking_code: string | null
  created_at: string
  recipe: { slug: string } | null
  items: { id: number; item_kind: string; name_vi: string; needed_gram: number | null; pack_gram: number | null; packs: number; line_total_vnd: number }[]
}
export const KIT_ORDER_SELECT =
  'id, user_id, recipe_title, batch_size_gram, recipient, phone, province, address, note, goods_total_vnd, ship_fee_vnd, total_vnd, payment_method, payment_code, status, hold_until, tracking_code, created_at, recipe:recipes(slug), items:kit_order_items(id, item_kind, name_vi, needed_gram, pack_gram, packs, line_total_vnd)'

export const PAY_LABEL: Record<KitOrder['payment_method'], string> = { VIETQR: 'Chuyển khoản VietQR', COD: 'Trả tiền khi nhận hàng (COD)' }
const STATUS: Record<KitOrderStatus, string> = { PENDING_PAYMENT: 'Chờ thanh toán', PAID: 'Đã thanh toán', SHIPPING: 'Đang giao', COMPLETED: 'Hoàn tất', CANCELLED: 'Đã huỷ' }
/** Đơn COD không chờ chuyển tiền mà chờ đóng gói */
export const orderStatus = (o: Pick<KitOrder, 'status' | 'payment_method'>) => (o.status === 'PENDING_PAYMENT' && o.payment_method === 'COD' ? 'Chờ gửi hàng' : STATUS[o.status])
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
/** Lượng công thức cần; dưới 0,01 g thì ghi rõ là lượng rất nhỏ */
export const needText = (n: number | null) => (n == null ? '–' : Number(n) === 0 ? 'thêm từng chút' : Number(n) < 0.01 ? 'dưới 0,01 g' : fmtG(n))

/** Mọi nguyên liệu của công thức (trừ nước, người làm tự chuẩn bị) đã có giá và quy cách để đóng bộ kit chưa. Chưa xét tồn kho. */
export async function kitSellable(supabase: SupabaseClient, ingredientIds: string[]) {
  const ids = [...new Set(ingredientIds)].filter((id) => id !== 'ing_aqua')
  if (!ids.length) return false
  const { count } = await supabase.from('ingredients').select('id', { count: 'exact', head: true }).in('id', ids)
    .not('price_per_gram', 'is', null).not('min_pack_gram', 'is', null).eq('status', 'approved').or('typical_use_max.is.null,typical_use_max.gt.0')
  return count === ids.length
}
