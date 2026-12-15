import type { SupabaseClient } from '@supabase/supabase-js'
import type { SampleCode } from './stability'

/** Dùng chung cho trang mẻ và nút "Ghi mẻ này" ở chế độ làm. Trả về câu lỗi hoặc null. */
export async function insertPlan(
  supabase: SupabaseClient,
  makeId: number,
  codes: SampleCode[],
  weight: number | null,
  startedOn: string | null,
): Promise<string | null> {
  const { data: plan, error } = await supabase
    .from('stability_plans')
    .insert({ make_id: makeId, ...(startedOn ? { started_on: startedOn } : {}) })
    .select('id')
    .single()
  if (error) return `Không tạo được bộ mẫu: ${error.message}`
  const { error: e2 } = await supabase
    .from('stability_samples')
    .insert(codes.map((code) => ({ plan_id: plan.id, code, initial_weight_g: weight })))
  return e2 ? `Không tạo được lọ: ${e2.message}` : null
}

