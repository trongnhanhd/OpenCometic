import { DISPUTE_SELECT, type Dispute } from '@/lib/disputes'
import { formatVnd } from '@/lib/labels'

/** Bộ kit nguyên liệu bán kèm công thức: chỉ thành viên gói Pro đăng bán được. */
export type Kit = {
  id: number
  recipe_id: string
  seller_id: string
  title: string
  description: string | null
  batch_g: number
  price_vnd: number
  excluded_ids: string[]
  includes_equipment: boolean
  includes_packaging: boolean
  province: string
  ships_nationwide: boolean
  ship_fee_vnd: number | null
  prep_days: number
  pay_methods: string[]
  status: string
  hidden_reason: string | null
  created_at: string
  seller: { display_name: string } | null
  recipe: { slug: string; title_vi: string; visibility: string } | null
}
export const KIT_SELECT =
  'id, recipe_id, seller_id, title, description, batch_g, price_vnd, excluded_ids, includes_equipment, includes_packaging, province, ships_nationwide, ship_fee_vnd, prep_days, pay_methods, status, hidden_reason, created_at, seller:profiles!recipe_kits_seller_id_fkey(display_name), recipe:recipes(slug, title_vi, visibility)'

export const KIT_STATUS: Record<string, string> = { open: 'Đang bán', sold_out: 'Tạm hết hàng', paused: 'Tạm dừng', hidden: 'Bị ẩn' }
export const KIT_REQUEST_STATUS: Record<string, string> = {
  pending: 'Chờ xác nhận', accepted: 'Đang đóng gói', shipped: 'Đang giao', received: 'Hoàn thành', declined: 'Người bán từ chối', withdrawn: 'Đã huỷ', returned: 'Hoàn hàng',
}
/** Các bước của một đơn, để vẽ thanh tiến trình */
export const ORDER_STEPS = ['pending', 'accepted', 'shipped', 'received'] as const
/** Sau chừng này ngày kể từ lúc gửi, người bán tự đánh dấu giao xong được (khớp kit_requests_guard) */
export const SELLER_CLOSE_DAYS = 7
export const PAY_METHOD: Record<string, string> = { cod: 'Trả tiền khi nhận hàng (COD)', transfer: 'Chuyển khoản' }
export const PAY_SHORT: Record<string, string> = { cod: 'COD', transfer: 'Chuyển khoản' }

export type KitRequest = {
  id: number
  kit_id: number
  user_id: string
  quantity: number
  message: string | null
  contact: string | null
  status: string
  seller_reply: string | null
  recipient: string | null
  phone: string | null
  province: string | null
  address: string | null
  payment: string | null
  unit_price_vnd: number | null
  ship_fee_vnd: number | null
  carrier: string | null
  tracking_code: string | null
  packed_at: string | null
  shipped_at: string | null
  received_at: string | null
  updated_at: string
  created_at: string
  discount_vnd: number
  discount_label: string | null
  affiliate_id: number | null
  commission_pct: number
  /** Chỉ cửa hàng đọc được người giới thiệu và khoản hoa hồng */
  affiliate?: { member: { display_name: string } | null } | null
  commission?: { amount_vnd: number; status: string } | null
  buyer?: { display_name: string } | null
  dispute?: Dispute | null
}
export const KIT_REQUEST_SELECT =
  `id, kit_id, user_id, quantity, message, contact, status, seller_reply, recipient, phone, province, address, payment, unit_price_vnd, ship_fee_vnd, carrier, tracking_code, packed_at, shipped_at, received_at, updated_at, created_at, discount_vnd, discount_label, affiliate_id, commission_pct, affiliate:shop_affiliates(member:profiles!shop_affiliates_member_id_fkey(display_name)), commission:shop_commissions(amount_vnd, status), buyer:profiles!kit_requests_user_id_fkey(display_name), dispute:kit_disputes(${DISPUTE_SELECT})`

/** Tổng tiền một đơn: giá chốt × số bộ − giảm giá + phí gửi (null khi phí gửi thoả thuận sau) */
export function orderTotal(o: { quantity: number; unit_price_vnd: number | null; ship_fee_vnd: number | null; discount_vnd?: number }, fallbackPrice = 0) {
  const goods = Number(o.unit_price_vnd ?? fallbackPrice) * o.quantity
  return { goods, ship: o.ship_fee_vnd == null ? null : Number(o.ship_fee_vnd), total: goods - (o.discount_vnd ?? 0) + Number(o.ship_fee_vnd ?? 0) }
}
export const shipText = (fee: number | null) => (fee == null ? 'thoả thuận' : fee === 0 ? 'miễn phí' : formatVnd(fee))

export const kitPrice = (k: { price_vnd: number }) => (Number(k.price_vnd) === 0 ? 'Tặng' : formatVnd(Number(k.price_vnd)))

export const fmtBatch = (g: number) => `${Number(g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} g`

/** Những gì kèm theo bộ kit, viết thành một dòng */
export function kitIncludes(k: Pick<Kit, 'excluded_ids' | 'includes_equipment' | 'includes_packaging'>) {
  const parts = [k.excluded_ids.length ? `Thiếu ${k.excluded_ids.length} nguyên liệu` : 'Đủ nguyên liệu']
  if (k.includes_equipment) parts.push('kèm dụng cụ')
  if (k.includes_packaging) parts.push('kèm chai lọ')
  return parts.join(', ')
}
