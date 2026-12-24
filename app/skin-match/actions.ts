'use server'

import { revalidatePath } from 'next/cache'
import { cleanQuiz, mergeQuiz } from '@/lib/skin-quiz'
import { getViewer } from '@/lib/supabase/server'

/**
 * Ghi lựa chọn của bộ chọn 3 bước vào hồ sơ da: hồ sơ đang xem, nếu không có thì hồ sơ mặc định (user_skin_profiles), chưa có nữa thì tạo.
 * RLS bảo đảm chỉ ghi được hồ sơ của chính người gọi.
 */
export async function saveSkinQuiz(input: unknown, profileId?: string): Promise<{ id?: string; error?: string }> {
  const q = cleanQuiz(input)
  if (!q) return { error: 'Hãy chọn loại da.' }
  const { supabase, user } = await getViewer()
  if (!user) return { error: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.' }
  const find = supabase.from('skin_profiles').select('id, skin_type, concerns, avoid_ingredients, preferences').eq('user_id', user.id)
  const { data: old, error: readError } = await (typeof profileId === 'string' && profileId ? find.eq('id', profileId) : find.eq('is_default', true)).maybeSingle()
  if (readError) return { error: 'Chưa đọc được hồ sơ da. Hãy thử lại.' }
  const next = mergeQuiz(old, q)
  const { data, error } = old
    ? await supabase.from('skin_profiles').update(next).eq('id', old.id).select('id').single()
    : await supabase.from('skin_profiles').insert({
      name: 'Da của tôi', ...next, sensitivity: q.sens ?? 'low', climate_zone: q.cz ?? null, allergies: q.avt ?? null,
    }).select('id').single()
  if (error) return { error: error.message }
  revalidatePath('/my/skin')
  return { id: data.id as string }
}
