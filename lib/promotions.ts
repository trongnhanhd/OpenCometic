import { formatVnd } from './labels'
import { cheapest, type BestQuote, type Quote } from './plans'
import { sharedCache } from './shared-cache'
import { SUPABASE_KEY, SUPABASE_URL } from './supabase/env'
import { createPublicClient, type createClient } from './supabase/server'

export type Promo = {
  code: string; title_vi: string; percent: number | null; amount_vnd: number | null; max_discount_vnd: number | null
  audience: string; ends_at: string | null
}
export type PromoSettings = {
  referral_enabled: boolean; referee_discount_pct: number; member_commission_pct: number; expert_commission_pct: number
  staff_commission_pct: number; expert_discount_pct: number; hold_days: number; min_payout_vnd: number
}
export const SETTINGS_SELECT =
  'referral_enabled, referee_discount_pct, member_commission_pct, expert_commission_pct, staff_commission_pct, expert_discount_pct, hold_days, min_payout_vnd'

/** Mã người dùng gõ hoặc nằm trên liên kết: bỏ khoảng trắng, viết hoa; sai dạng thì coi như không có */
export const cleanCode = (raw: string | null | undefined) => {
  const c = (raw ?? '').replace(/\s/g, '').toUpperCase()
  return /^[A-Z0-9]{4,20}$/.test(c) ? c : ''
}

export const discountText = (p: Pick<Promo, 'percent' | 'amount_vnd' | 'max_discount_vnd'>) =>
  p.percent != null ? `Giảm ${p.percent}%${p.max_discount_vnd ? `, tối đa ${formatVnd(p.max_discount_vnd)}` : ''}` : `Giảm ${formatVnd(p.amount_vnd)}`

export const vnDate = (ts: string) => new Date(ts).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

export const PAYOUT_STATUS: Record<string, string> = { requested: 'Chờ chuyển', paid: 'Đã chuyển', rejected: 'Từ chối' }

/** Trạng thái hiển thị của một khoản hoa hồng */
export function commissionState(c: { status: string; available_at: string; in_payout: boolean }): { text: string; chip: string } {
  if (c.status === 'void') return { text: 'Đã huỷ', chip: ' danger' }
  if (c.status === 'paid') return { text: 'Đã trả', chip: ' mint' }
  if (c.in_payout) return { text: 'Đang rút', chip: '' }
  return new Date(c.available_at).getTime() > Date.now() ? { text: `Chờ tới ${vnDate(c.available_at)}`, chip: '' } : { text: 'Rút được', chip: ' mint' }
}

const cached = sharedCache(async (): Promise<Promo[]> => {
  const { data, error } = await createPublicClient().rpc('active_promotions')
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return (data ?? []) as Promo[]
}, ['active-promotions'], { revalidate: 60 })

/** Mã đang quảng bá. Đọc lỗi thì coi như không có, để trang vẫn hiện. */
export async function loadPromos(): Promise<Promo[]> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return []
  try {
    return (await cached()).filter((p) => !p.ends_at || new Date(p.ends_at).getTime() > Date.now())
  } catch (error) {
    console.error(error)
    return []
  }
}

/**
 * Giá phải trả của từng gói cho người đang đăng nhập, đã chọn sẵn mã đang quảng bá có lợi nhất, để không ai trả đủ giá chỉ vì không biết có mã.
 * Cơ sở dữ liệu kiểm từng mã, nên mã không dùng được cho người này hoặc gói này không lọt vào đây.
 */
export async function bestQuotes(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Map<string, BestQuote>> {
  const codes = [null, ...(await loadPromos()).map((p) => p.code)]
  return cheapest(await Promise.all(codes.map(async (code) => ({ code, quotes: ((await supabase.rpc('quote_premium', { p_code: code })).data ?? []) as Quote[] }))))
}

/** Một dòng về mã đang quảng bá cho người chưa đăng nhập: chưa biết họ có dùng được không nên nói điều kiện, không ghi giá sau giảm */
export function promoLine(promos: Promo[]): string | null {
  const p = promos[0]
  return p ? `${discountText(p)}${p.audience === 'new' ? ' cho lần mua đầu tiên' : ''}${p.ends_at ? `, đến hết ${vnDate(p.ends_at)}` : ''}. Tự trừ khi thanh toán.` : null
}
