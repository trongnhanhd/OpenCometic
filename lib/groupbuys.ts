/** Mua chung nguyên liệu: một người tổ chức mua gói lớn, thành viên cùng tỉnh đăng ký phần, chia tiền theo gam. */
export const GB_STATUS: Record<string, string> = {
  open: 'Đang nhận',
  full: 'Đã đủ gói',
  ordered: 'Đã đặt hàng',
  done: 'Đã chia xong',
  cancelled: 'Đã huỷ',
  hidden: 'Bị ẩn',
}
export const GB_STATUS_TONE: Record<string, string> = { open: ' mint', full: ' mint', hidden: ' danger', cancelled: ' danger' }

export type GroupBuy = {
  id: number
  user_id: string
  ingredient_id: string
  supplier_id: number | null
  pack_g: number
  pack_price_vnd: number
  shipping_vnd: number
  organizer_g: number
  min_join_g: number
  province: string
  area: string | null
  deadline: string
  note: string | null
  status: string
  hidden_reason: string | null
  created_at: string
  ingredient: { name_vi: string; inci_name: string } | null
  supplier: { id: number; name: string; url: string | null } | null
  organizer: { display_name: string } | null
}
export const GB_SELECT =
  'id, user_id, ingredient_id, supplier_id, pack_g, pack_price_vnd, shipping_vnd, organizer_g, min_join_g, province, area, deadline, note, status, hidden_reason, created_at, ingredient:ingredients(name_vi, inci_name), supplier:suppliers(id, name, url), organizer:profiles!group_buys_user_id_fkey(display_name)'

export type GroupBuyJoin = {
  group_buy_id: number
  user_id: string
  amount_g: number
  contact: string | null
  paid: boolean
  created_at: string
  member?: { display_name: string } | null
}
export type GroupBuyTotal = { group_buy_id: number; joined_g: number; members: number }

/** Tổng tiền (gói + phí gửi) */
export const gbTotalVnd = (g: Pick<GroupBuy, 'pack_price_vnd' | 'shipping_vnd'>) => g.pack_price_vnd + g.shipping_vnd
/** Giá mỗi gam đã gồm phí gửi */
export const gbPerG = (g: Pick<GroupBuy, 'pack_price_vnd' | 'shipping_vnd' | 'pack_g'>) => gbTotalVnd(g) / Number(g.pack_g)
/** Phần tiền của một phần (làm tròn lên nghìn đồng cho dễ chuyển khoản) */
export const gbShareVnd = (g: Pick<GroupBuy, 'pack_price_vnd' | 'shipping_vnd' | 'pack_g'>, grams: number) =>
  Math.ceil((gbPerG(g) * grams) / 1000) * 1000
/** Còn lại bao nhiêu gam */
export const gbLeft = (g: Pick<GroupBuy, 'pack_g'>, joined: number) => Math.max(0, Number(g.pack_g) - joined)
/** Đã quá hạn chốt (theo giờ Việt Nam) */
export const gbPastDeadline = (deadline: string) => new Date(deadline + 'T23:59:59+07:00') < new Date()
export const gbDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })
/** Còn mấy ngày tới hạn chốt */
export const gbDaysLeft = (deadline: string) => {
  const ms = new Date(deadline + 'T23:59:59+07:00').getTime() - Date.now()
  return Math.max(0, Math.ceil(ms / 86400000))
}
/** Ngày theo giờ Việt Nam, cộng thêm số ngày (yyyy-mm-dd) */
export const vnDay = (plusDays = 0) => new Date(Date.now() + 7 * 3600000 + plusDays * 86400000).toISOString().slice(0, 10)
