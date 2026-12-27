'use server'

import { cardOf } from '@/lib/label-card'
import { buildView } from '@/lib/label-view'
import { loadLabData } from '@/lib/lab-load'
import { REGION_CODES, type LegalRegion } from '@/lib/legal'
import { getViewer } from '@/lib/supabase/server'

/** Tạo liên kết tới bản tóm tắt của một nhãn mình đã phân tích. Con số tính lại ở máy chủ, không nhận từ trình duyệt. */
export async function shareLabel(id: number, kv: string, ph: number | null): Promise<string | null> {
  const { supabase, user } = await getViewer()
  if (!user || !Number.isInteger(id)) return null
  const [{ data: row }, { data: regions }, lab] = await Promise.all([
    supabase.from('label_analyses').select('label_text, product_type').eq('id', id).maybeSingle(),
    supabase.from('legal_regions').select('*').eq('code', REGION_CODES.includes(kv) ? kv : 'VN'),
    loadLabData(),
  ])
  if (!row) return null
  const card = cardOf(await buildView(supabase, lab, { text: row.label_text, productType: row.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on', ph: typeof ph === 'number' ? ph : null, regions: (regions ?? []) as LegalRegion[] }))
  const { data, error } = await supabase.rpc('share_label', { p_id: id, p_card: { ...card, keys: card.keys.map((k) => k.id) } })
  if (error) console.error(error)
  return error ? null : (data as string)
}

/** Bỏ chia sẻ: liên kết đã gửi đi không mở được nữa */
export async function unshareLabel(id: number): Promise<boolean> {
  const { supabase, user } = await getViewer()
  if (!user) return false
  const { error } = await supabase.from('label_shares').delete().eq('analysis_id', id).eq('user_id', user.id)
  return !error
}
