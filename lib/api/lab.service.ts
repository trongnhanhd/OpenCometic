import type { SupabaseClient } from '@supabase/supabase-js'
import { loadApproved } from '../approved-ingredients'
import { indexLimits } from '../design'
import { loadOffers, loadRules } from '../design-load'
import { calculateBatch, type BatchResult } from '../lab-batch'
import { parseBatchInput } from './lab-input'

/**
 * Tính trọn gói một mẻ từ dữ liệu người dùng gửi. Dữ liệu sai thì ném ApiError 400, nêu từng trường sai.
 * supabase: phiên của người đang đăng nhập, để tính bằng giá họ đã ghi và trừ nguyên liệu có trong tủ. Khách thì truyền null:
 * vẫn có đủ phần cân và cảnh báo, chỉ chưa có giá.
 */
export async function calculateLabBatch(supabase: SupabaseClient | null, raw: unknown): Promise<BatchResult> {
  const { input, regions } = parseBatchInput(raw)
  const [approved, rules, prices] = await Promise.all([loadApproved(), loadRules(), supabase ? loadOffers(supabase) : { offers: [], owned: [] }])
  // Đọc hụt danh sách thì chất hợp lệ bị báo là mã lạ và mất cảnh báo, nên dừng thay vì tính tiếp
  if (approved.error) throw approved.error
  return calculateBatch(input, {
    ingredients: new Map(approved.data.map((i) => [i.id, i])),
    limits: indexLimits(rules.limits),
    areas: rules.areas.filter((a) => regions.includes(a.code)),
    covers: rules.covers,
    offers: prices.offers,
    owned: new Set(prices.owned),
  })
}
