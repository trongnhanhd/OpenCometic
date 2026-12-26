/**
 * Làn da của người đang xem, dùng để chấm điểm trên thẻ công thức:
 * thành viên lấy hồ sơ da mặc định, khách lấy lựa chọn đã nhớ trên trình duyệt (cookie do rememberQuiz ghi).
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { rankArgs } from './skin-rank'
import { quizFromCookie, quizProfile, SKIN_COOKIE } from './skin-quiz'
import type { SkinMatch } from './skin'
import type { ProfileInput } from './skin-research'
import { getAuth, getViewer } from './supabase/server'

export type MySkin = { profile: ProfileInput; /** Tên hồ sơ đã lưu; null khi là lựa chọn của khách */ name: string | null }

const COLUMNS = 'name, skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, pregnant_or_nursing, age_group, climate_zone, sun_exposure'

export const loadMySkin = cache(async (): Promise<MySkin | null> => {
  const { supabase, userId } = await getAuth()
  if (userId) {
    const [{ user }, { data, error }] = await Promise.all([
      getViewer(),
      supabase.from('skin_profiles').select(COLUMNS)
        .order('is_default', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    ])
    if (error) console.error('skin_profiles', error.message)
    if (user && data) {
      const { name, ...profile } = data as ProfileInput & { name: string }
      return { profile, name }
    }
  }
  const quiz = quizFromCookie((await cookies()).get(SKIN_COOKIE)?.value)
  return quiz ? { profile: quizProfile(quiz), name: null } : null
})

/** Điểm và cảnh báo của các công thức đang đăng; lỗi thì thẻ chỉ thiếu huy hiệu */
export async function skinMatches(db: SupabaseClient, ids: string[], skin: MySkin | null): Promise<Map<string, SkinMatch>> {
  if (!skin || !ids.length) return new Map()
  const { data, error } = await db.rpc('recipe_skin_match', { p_ids: ids, ...rankArgs(skin.profile) })
  if (error) console.error('recipe_skin_match', error.message)
  return new Map(((data ?? []) as (SkinMatch & { recipe_id: string })[]).map((x) => [x.recipe_id, { score: x.score, warning: x.warning }]))
}
