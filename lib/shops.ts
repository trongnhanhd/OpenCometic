import { formatVnd } from './labels'
import { discountText, vnDate } from './promotions'
import { autoConfirmAt, commissionReceived } from './commissions'

/** Khuyến mãi đang chạy của một cửa hàng (hàm shop_offers) */
export type Offer = {
  id: number; owner_id: string; shop: string; supplier_id: number | null; channel: 'kits' | 'store'; title_vi: string; code: string | null
  percent: number | null; amount_vnd: number | null; max_discount_vnd: number | null; min_order_vnd: number; ends_at: string | null; kit_id: number | null
}

export const CHANNEL: Record<string, string> = { kits: 'Đơn bộ kit trên OpenCosmetic', store: 'Mua ở cửa hàng' }

/** Điều kiện đi kèm một khuyến mãi, viết thành một dòng */
export const offerTerms = (o: Pick<Offer, 'min_order_vnd' | 'ends_at'>) =>
  [o.min_order_vnd > 0 && `đơn từ ${formatVnd(o.min_order_vnd)}`, o.ends_at && `đến hết ${vnDate(o.ends_at)}`].filter(Boolean).join(', ')
export const offerText = (o: Offer) => [discountText(o), offerTerms(o)].filter(Boolean).join(', ')

/** Khuyến mãi công khai của một cửa hàng, hoặc của mọi cửa hàng. Đọc lỗi thì coi như không có. */
export async function loadOffers(supabase: { rpc: (fn: 'shop_offers', args: { p_owner: string | null }) => PromiseLike<{ data: unknown }> }, owner: string | null) {
  const { data } = await supabase.rpc('shop_offers', { p_owner: owner })
  return (data ?? []) as Offer[]
}

/** Khuyến mãi dùng được cho một bộ kit */
export const kitOffers = (offers: Offer[], kitId: number) => offers.filter((o) => o.channel === 'kits' && (o.kit_id == null || o.kit_id === kitId))

export { AFFILIATE_DAYS, affiliateCookie } from './affiliate'

export type ShopCommission = {
  id: number; member_id: string | null; owner_id: string | null; order_id: number | null; base_vnd: number; pct: number; amount_vnd: number; status: string
  available_at: string; note: string | null; paid_at: string | null; denied_at: string | null; created_at: string
}
export const SHOP_COMMISSION_SELECT = 'id, owner_id, member_id, order_id, base_vnd, pct, amount_vnd, status, available_at, note, paid_at, denied_at, created_at'

export function shopCommissionState(c: Pick<ShopCommission, 'status' | 'available_at' | 'paid_at' | 'denied_at'>): { text: string; chip: string; sub?: string } {
  if (c.status === 'void') return { text: 'Đã huỷ', chip: ' danger' }
  if (c.status === 'confirmed') return { text: 'Đã nhận tiền', chip: ' mint' }
  if (commissionReceived(c)) return { text: 'Đã nhận tiền', chip: ' mint', sub: 'Tự xác nhận sau 14 ngày' }
  if (c.status === 'paid') return { text: 'Báo đã chuyển', chip: '', sub: c.denied_at || !c.paid_at ? 'Chờ người tiếp thị trả lời' : `Tự xác nhận ngày ${vnDate(autoConfirmAt(c.paid_at))}` }
  if (c.denied_at) return { text: 'Báo chưa nhận được', chip: ' danger' }
  return new Date(c.available_at).getTime() > Date.now() ? { text: `Chờ tới ${vnDate(c.available_at)}`, chip: '' } : { text: 'Tới hạn trả', chip: ' mint' }
}
