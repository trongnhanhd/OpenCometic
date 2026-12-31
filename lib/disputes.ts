import type { SupabaseClient } from '@supabase/supabase-js'

export const DISPUTE_BUCKET = 'dispute-photos'
export const DISPUTE_PHOTOS = 4
/** Số ngày còn khiếu nại được sau khi nhận hàng (khớp open_kit_dispute) */
export const DISPUTE_DAYS = 14

export const DISPUTE_KIND: Record<string, string> = {
  'khong-nhan': 'Chưa nhận được hàng', 'thieu-sai': 'Thiếu hoặc sai nguyên liệu', 'hu-hong': 'Hàng hư hỏng, hết hạn', 'chua-hoan': 'Đã chuyển tiền, chưa được hoàn', khac: 'Lý do khác',
}
export const DISPUTE_OUTCOME: Record<string, string> = {
  'nguoi-mua': 'Người mua đúng, người bán hoàn tiền', 'nguoi-ban': 'Người bán đúng, đơn giữ nguyên', 'tu-thoa-thuan': 'Người mua đã rút khiếu nại',
}

export type Dispute = {
  id: number; order_id: number; kind: string; body: string; photos: string[]; seller_reply: string | null; replied_at: string | null
  status: string; outcome: string | null; decision: string | null; decided_at: string | null; created_at: string
}
export const DISPUTE_SELECT = 'id, order_id, kind, body, photos, seller_reply, replied_at, status, outcome, decision, decided_at, created_at'

/** Đường dẫn ký tạm thời (1 giờ) cho ảnh khiếu nại; kho ảnh chỉ cho hai bên và ban quản trị xem */
export async function signDisputePhotos(supabase: SupabaseClient, paths: string[]): Promise<string[]> {
  if (paths.length === 0) return []
  const { data } = await supabase.storage.from(DISPUTE_BUCKET).createSignedUrls(paths, 3600)
  return (data ?? []).flatMap((d) => (d.signedUrl ? [d.signedUrl] : []))
}
