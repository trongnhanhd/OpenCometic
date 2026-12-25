import type { SupabaseClient } from '@supabase/supabase-js'

/** Kho ảnh biên lai: chỉ người gửi và quản trị viên xem được */
export const RECEIPT_BUCKET = 'payment-receipts'
export type Receipt = {
  id: number; payment_code: string; amount_vnd: number; photo: string; note: string | null; status: string; reply: string | null; created_at: string; decided_at: string | null
  premium_order_id: string | null; kit_order_id: string | null; custom_request_id: string | null
  member: { display_name: string } | null
}
export const RECEIPT_SELECT =
  'id, payment_code, amount_vnd, photo, note, status, reply, created_at, decided_at, premium_order_id, kit_order_id, custom_request_id, member:profiles!payment_receipts_user_id_fkey(display_name)'
export const RECEIPT_STATUS: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Đã từ chối', closed: 'Đơn đã xong' }

/** Đường dẫn ký tạm thời (1 giờ) theo từng ảnh */
export async function signReceipts(supabase: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  if (!paths.length) return new Map()
  const { data } = await supabase.storage.from(RECEIPT_BUCKET).createSignedUrls(paths, 3600)
  return new Map((data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl] as [string, string]] : [])))
}
