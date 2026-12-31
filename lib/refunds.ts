import type { SupabaseClient } from '@supabase/supabase-js'

/** Đơn đã huỷ của người đang xem, kèm khiếu nại hoàn tiền gần nhất. Kết quả hàm my_refunds() trong CSDL */
export type Refund = {
  code: string; due: number; /** tiền trang biết chắc đã về */ seen: number; has_receipt: boolean
  claim_status: 'pending' | 'refunded' | 'rejected' | null; amount_vnd: number | null; bank_name: string | null; account_number: string | null
  reply: string | null; claimed_at: string | null; decided_at: string | null
}
export async function loadRefunds(supabase: SupabaseClient): Promise<Map<string, Refund>> {
  const { data } = await supabase.rpc('my_refunds')
  return new Map(((data ?? []) as Refund[]).map((r) => [r.code, r]))
}

/** Khiếu nại ở trang quản trị */
export type RefundClaim = {
  id: number; payment_code: string; amount_vnd: number; seen_vnd: number; bank_name: string; account_number: string; account_name: string
  photo: string | null; note: string | null; status: string; reply: string | null; created_at: string; decided_at: string | null
  premium_order_id: string | null; kit_order_id: string | null
  member: { display_name: string } | null
}
export const REFUND_SELECT =
  'id, payment_code, amount_vnd, seen_vnd, bank_name, account_number, account_name, photo, note, status, reply, created_at, decided_at, premium_order_id, kit_order_id, member:profiles!refund_claims_user_id_fkey(display_name)'
export const REFUND_STATUS: Record<string, string> = { pending: 'Chờ hoàn tiền', refunded: 'Đã hoàn tiền', rejected: 'Đã từ chối' }
