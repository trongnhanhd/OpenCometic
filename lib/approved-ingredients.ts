import { unstable_cache } from 'next/cache'
import { readAll } from './read-all'
import { createPublicClient } from './supabase/server'

export type ApprovedIngredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci_name: string
  functions: string[]
  allergens: string[]
  is_vegan: boolean | null
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
  comedogenic_rating: number | null
  comedogenic_basis: string | null
  irritation_risk: number | null
}

async function readChunk(from: number, to: number): Promise<ApprovedIngredient[]> {
  const { data, error } = await createPublicClient()
    .from('ingredients')
    .select('id, name_vi, name_en, inci_name, functions, allergens, is_vegan, phase_hint, typical_use_min, typical_use_max, comedogenic_rating, comedogenic_basis, irritation_risk')
    .eq('status', 'approved')
    .order('name_vi')
    .order('id')
    .range(from, to)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return (data ?? []) as ApprovedIngredient[]
}

// Lưu đệm theo từng khúc vì mỗi mục đệm tối đa 2 MB
const cachedChunk = unstable_cache(readChunk, ['approved-ingredients-2'], { revalidate: 300, tags: ['ingredients'] })

/**
 * Toàn bộ nguyên liệu đã duyệt, xếp theo tên (gồm cả chất bị cấm, typical_use_max = 0).
 * Dùng thay cho `from('ingredients')…eq('status', 'approved')`: Supabase chỉ trả tối đa 1000 dòng mỗi lần đọc.
 */
export async function loadApproved(): Promise<{ data: ApprovedIngredient[]; error: Error | null }> {
  const { data, error } = await readAll<ApprovedIngredient>(async (from, to) => {
    try {
      return { data: await cachedChunk(from, to), error: null }
    } catch (error) {
      return { data: null, error }
    }
  })
  if (error) console.error(error)
  return { data, error: error as Error | null }
}
