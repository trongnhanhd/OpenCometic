'use server'

import { revalidatePath } from 'next/cache'
import type { LabProfile } from '@/components/lab/FormulaLab'
import { cleanNewProfile } from '@/lib/skin-profile-new'
import { getViewer } from '@/lib/supabase/server'

/** Lưu làn da đang chọn trong Phòng pha chế thành hồ sơ da mới. Số hồ sơ của từng gói do cơ sở dữ liệu chặn (skin_profiles_before_insert). */
export async function createLabProfile(input: unknown): Promise<{ profile?: LabProfile; error?: string }> {
  const p = cleanNewProfile(input)
  if (typeof p === 'string') return { error: p }
  const { supabase, user } = await getViewer()
  if (!user) return { error: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.' }
  const { data, error } = await supabase.from('skin_profiles').insert(p).select('id, is_default').single()
  if (error) return { error: error.message }
  revalidatePath('/my/skin')
  return { profile: { ...p, id: data.id as string, is_default: data.is_default as boolean } }
}
