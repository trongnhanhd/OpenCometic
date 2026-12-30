import type { SupabaseClient } from '@supabase/supabase-js'
import { headers } from 'next/headers'
import { cleanCode, isEmail } from './campaign'
import { clientIp, within } from './bot-guard'

/**
 * Đăng nhập bằng mã số trong thư. Liên kết trong thư mở ở trình duyệt mặc định, còn khách từ TikTok, Facebook, Zalo đang ở trình duyệt nằm trong ứng dụng,
 * nên bấm liên kết thì hai bên không gặp nhau; gõ mã thì vào được ngay tại chỗ. Chỉ gọi trong Server Action. Trả về câu báo lỗi, vào được thì null.
 */
export async function signInWithCode(supabase: SupabaseClient, email: string, raw: string): Promise<string | null> {
  const token = cleanCode(raw)
  const to = email.trim().toLowerCase()
  if (!isEmail(to)) return 'Email chưa đúng.'
  if (!token) return 'Mã gồm các chữ số trong thư. Hãy xem lại.'
  // Chống đoán mã: mỗi email chỉ được thử vài lần mỗi phút. Mức theo địa chỉ IP rộng hơn vì mạng di động cho nhiều người dùng chung một địa chỉ
  if (!within(`code:${clientIp(await headers())}`, 20) || !within(`code:${to}`, 6)) return 'Bạn thử quá nhanh. Hãy đợi một phút.'
  const { error } = await supabase.auth.verifyOtp({ email: to, token, type: 'email' })
  if (!error) { await claimLeads(supabase); return null }
  return error.status === 429 ? 'Đang có nhiều người xác nhận. Hãy đợi một phút rồi thử lại.' : 'Mã không đúng hoặc đã hết hạn. Hãy xem thư mới nhất, hoặc gửi lại mã.'
}

/** Vừa vào bằng email nào thì công thức đã nhận bằng email đó thuộc về tài khoản. Lỗi ở đây không được chặn việc đăng nhập. */
export async function claimLeads(supabase: SupabaseClient): Promise<number> {
  const { data, error } = await supabase.rpc('claim_campaign_leads')
  if (error) console.error(`claim_campaign_leads: ${error.message}`)
  return Number(data ?? 0)
}
