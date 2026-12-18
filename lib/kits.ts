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
  status: string
  hidden_reason: string | null
  created_at: string
  seller: { display_name: string } | null
  recipe: { slug: string; title_vi: string; visibility: string } | null
}
export const KIT_SELECT =
  'id, recipe_id, seller_id, title, description, batch_g, price_vnd, excluded_ids, includes_equipment, includes_packaging, province, ships_nationwide, status, hidden_reason, created_at, seller:profiles!recipe_kits_seller_id_fkey(display_name), recipe:recipes(slug, title_vi, visibility)'

export const KIT_STATUS: Record<string, string> = { open: 'Đang bán', sold_out: 'Tạm hết hàng', paused: 'Tạm dừng', hidden: 'Bị ẩn' }
export const KIT_REQUEST_STATUS: Record<string, string> = { pending: 'Chờ người bán', accepted: 'Đã nhận đơn', declined: 'Chưa nhận', withdrawn: 'Đã rút' }

export type KitRequest = {
  id: number
  kit_id: number
  user_id: string
  quantity: number
  message: string
  contact: string | null
  status: string
  seller_reply: string | null
  created_at: string
  buyer?: { display_name: string } | null
}
export const KIT_REQUEST_SELECT = 'id, kit_id, user_id, quantity, message, contact, status, seller_reply, created_at, buyer:profiles!kit_requests_user_id_fkey(display_name)'

export const kitPrice = (k: { price_vnd: number }) => (Number(k.price_vnd) === 0 ? 'Tặng' : formatVnd(Number(k.price_vnd)))

export const fmtBatch = (g: number) => `${Number(g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} g`

/** Những gì kèm theo bộ kit, viết thành một dòng */
export function kitIncludes(k: Pick<Kit, 'excluded_ids' | 'includes_equipment' | 'includes_packaging'>) {
  const parts = [k.excluded_ids.length ? `Thiếu ${k.excluded_ids.length} nguyên liệu` : 'Đủ nguyên liệu']
  if (k.includes_equipment) parts.push('kèm dụng cụ')
  if (k.includes_packaging) parts.push('kèm chai lọ')
  return parts.join(', ')
}
