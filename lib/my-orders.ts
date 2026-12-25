import type { KitOrder } from './kit-orders.ts'

/** Gộp trạng thái của hai loại đơn (OpenCosmetic đóng, thành viên bán) về năm nhóm để lọc */
export type OrderGroup = 'cho-tra' | 'dong-goi' | 'dang-giao' | 'xong' | 'huy'
export const ORDER_GROUP: Record<OrderGroup, string> = { 'cho-tra': 'Chờ thanh toán', 'dong-goi': 'Đang đóng gói', 'dang-giao': 'Đang giao', xong: 'Hoàn thành', huy: 'Đã huỷ' }
export const BUYER_GROUPS: OrderGroup[] = ['cho-tra', 'dong-goi', 'dang-giao', 'xong', 'huy']
export const SELLER_GROUPS: OrderGroup[] = ['dong-goi', 'dang-giao', 'xong', 'huy']
/** Người bán nhìn nhóm này là việc cần làm */
export const sellerLabel = (g: OrderGroup) => (g === 'dong-goi' ? 'Chờ xử lý' : ORDER_GROUP[g])
export const orderGroupOf = (v: string | undefined, allowed: OrderGroup[]): OrderGroup | null => allowed.find((g) => g === v) ?? null

/** Đơn COD không chờ chuyển khoản nên vào thẳng nhóm đóng gói */
export function shopGroup(o: Pick<KitOrder, 'status' | 'payment_method'>): OrderGroup {
  if (o.status === 'PENDING_PAYMENT') return o.payment_method === 'COD' ? 'dong-goi' : 'cho-tra'
  return o.status === 'PAID' ? 'dong-goi' : o.status === 'SHIPPING' ? 'dang-giao' : o.status === 'COMPLETED' ? 'xong' : 'huy'
}
export function memberGroup(status: string): OrderGroup {
  return status === 'pending' || status === 'accepted' ? 'dong-goi' : status === 'shipped' ? 'dang-giao' : status === 'received' ? 'xong' : 'huy'
}

/** Tự giao thì không cần mã vận đơn (khớp ship_kit_request) */
export const SELF_SHIP = 'Tự giao'
export const CARRIERS = ['Giao Hàng Nhanh', 'Giao Hàng Tiết Kiệm', 'Viettel Post', 'VNPost', 'J&T Express', 'SPX Express', 'Ninja Van', 'Ahamove', 'Grab', SELF_SHIP]

/** Hoa hồng của người giới thiệu trên một đơn: phần trăm tiền hàng sau giảm giá, bỏ phần lẻ (khớp kit_requests_commission) */
export const commissionOf = (goods: number, discount: number, pct: number) => Math.max(0, Math.floor(((goods - discount) * pct) / 100))

export type WeighItem = { id: number; name_vi: string; needed_gram: number; pack_gram: number; packs: number; ingredient: { inci_name: string | null } }
/**
 * Danh sách cân của một đơn thành viên bán: gộp nguyên liệu nằm ở nhiều pha, bỏ món người bán không kèm,
 * mỗi bộ một gói cân đúng lượng công thức cần (làm tròn lên 0,1 g).
 */
export function weighList(rows: { percentage: number; ingredient: { id: string; name_vi: string; inci_name: string | null } }[], batch: number, sets: number, excluded: string[]): { items: WeighItem[]; left: string[] } {
  const sum = new Map<string, { pct: number; name: string; inci: string | null }>()
  for (const r of rows) {
    const old = sum.get(r.ingredient.id)
    sum.set(r.ingredient.id, { pct: (old?.pct ?? 0) + Number(r.percentage), name: r.ingredient.name_vi, inci: r.ingredient.inci_name })
  }
  const all = [...sum].map(([id, x]) => ({ id, ...x }))
  return {
    items: all.filter((x) => !excluded.includes(x.id)).map((x, i) => {
      const need = Math.round(x.pct * batch * 10) / 1000
      return { id: i, name_vi: x.name, needed_gram: need, pack_gram: Math.ceil(Math.round(need * 1000) / 100) / 10, packs: sets, ingredient: { inci_name: x.inci } }
    }),
    left: all.filter((x) => excluded.includes(x.id)).map((x) => x.name),
  }
}
