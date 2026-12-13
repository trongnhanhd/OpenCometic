import type { SupabaseClient } from '@supabase/supabase-js'

/** Chia lẻ, tặng, đổi nguyên liệu giữa thành viên; nguồn theo tỉnh. */
export type Province = { code: string; name_vi: string; region: string }
export const REGION: Record<string, string> = { bac: 'Miền Bắc', trung: 'Miền Trung', nam: 'Miền Nam' }

export const OFFER_KIND: Record<string, string> = { share: 'Chia lẻ', give: 'Tặng', swap: 'Đổi' }
export const OFFER_KIND_HINT: Record<string, string> = {
  share: 'Bán lại phần dư theo giá gốc, không kinh doanh',
  give: 'Cho miễn phí, người nhận tự lo phí gửi',
  swap: 'Đổi lấy nguyên liệu khác',
}
export const HANDOVER: Record<string, string> = { meet: 'Gặp trực tiếp', ship: 'Gửi hàng', both: 'Gặp hoặc gửi' }
export const OFFER_STATUS: Record<string, string> = { open: 'Đang nhận', reserved: 'Đã hẹn', closed: 'Đã xong', hidden: 'Bị ẩn' }
export const REQUEST_STATUS: Record<string, string> = { pending: 'Chờ trả lời', accepted: 'Đã đồng ý', declined: 'Chưa đồng ý', withdrawn: 'Đã rút' }

export type Offer = {
  id: number
  user_id: string
  ingredient_id: string
  kind: string
  amount_g: number
  price_vnd: number | null
  province: string
  area: string | null
  handover: string
  expires_on: string | null
  note: string | null
  status: string
  hidden_reason: string | null
  created_at: string
  ingredient: { name_vi: string; inci_name: string } | null
  author: { display_name: string } | null
}
export const OFFER_SELECT =
  'id, user_id, ingredient_id, kind, amount_g, price_vnd, province, area, handover, expires_on, note, status, hidden_reason, created_at, ingredient:ingredients(name_vi, inci_name), author:profiles(display_name)'

export type OfferRequest = {
  id: number
  offer_id: number
  user_id: string
  message: string
  contact: string | null
  status: string
  owner_reply: string | null
  created_at: string
  requester?: { display_name: string } | null
}

export async function loadProvinces(supabase: SupabaseClient) {
  const { data } = await supabase.from('vn_provinces').select('code, name_vi, region').order('position')
  return (data ?? []) as Province[]
}

/** Khu vực của người xem (null khi chưa chọn hoặc chưa đăng nhập) */
export async function myArea(supabase: SupabaseClient, uid: string | undefined | null) {
  if (!uid) return null
  const { data } = await supabase.from('member_areas').select('province').eq('user_id', uid).maybeSingle()
  return (data?.province as string | undefined) ?? null
}

export const offerPrice = (o: Pick<Offer, 'kind' | 'price_vnd' | 'amount_g'>) => {
  if (o.kind === 'give') return 'Miễn phí'
  if (o.kind === 'swap') return 'Đổi'
  if (o.price_vnd == null) return 'Thoả thuận'
  return `${o.price_vnd.toLocaleString('vi-VN')} đ`
}
export const fmtAmount = (g: number | string) => `${Number(g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} g`
