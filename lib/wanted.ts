/** Tin cần nguyên liệu: thành viên cần một lượng nhỏ, người cùng tỉnh có sẵn trong tủ trả lời. */
export const WANTED_STATUS: Record<string, string> = { open: 'Đang tìm', found: 'Đã tìm được', closed: 'Đã đóng', hidden: 'Bị ẩn' }
export const REPLY_STATUS: Record<string, string> = { pending: 'Chờ người đăng', chosen: 'Được chọn', declined: 'Không chọn' }

export type Wanted = {
  id: number
  user_id: string
  ingredient_id: string
  amount_g: number
  max_price_vnd: number | null
  province: string
  area: string | null
  note: string | null
  status: string
  hidden_reason: string | null
  alerted: number
  expires_on: string
  created_at: string
  ingredient: { name_vi: string; inci_name: string } | null
  author: { display_name: string } | null
}
export const WANTED_SELECT =
  'id, user_id, ingredient_id, amount_g, max_price_vnd, province, area, note, status, hidden_reason, alerted, expires_on, created_at, ingredient:ingredients(name_vi, inci_name), author:profiles(display_name)'

export type WantedReply = {
  id: number
  wanted_id: number
  user_id: string
  message: string
  contact: string | null
  offer_id: number | null
  status: string
  created_at: string
  replier?: { display_name: string } | null
}

export const wantedPrice = (w: Pick<Wanted, 'max_price_vnd'>) =>
  w.max_price_vnd == null ? 'Thoả thuận' : w.max_price_vnd === 0 ? 'Xin tặng' : `Tối đa ${w.max_price_vnd.toLocaleString('vi-VN')} đ`
/** Hôm nay theo giờ Việt Nam (yyyy-mm-dd) */
export const vnToday = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
