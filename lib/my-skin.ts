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

type Row = ProfileInput & { id: string; name: string; is_default: boolean; created_at: string; updated_at: string }
const COLUMNS = 'id, name, is_default, created_at, updated_at, skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, pregnant_or_nursing, age_group, climate_zone, sun_exposure'

/** Các hồ sơ da của người đang xem, hồ sơ mặc định trước rồi tới hồ sơ tạo trước. Huy hiệu hợp da ở mọi trang và mục Hợp da của trang công thức dùng chung một lượt đọc. */
export const loadSkinProfiles = cache(async (): Promise<Row[]> => {
  const { supabase, userId } = await getAuth()
  if (!userId) return []
  const { data, error } = await supabase.from('skin_profiles').select(COLUMNS).eq('user_id', userId).order('is_default', { ascending: false }).order('created_at')
  if (error) console.error('skin_profiles', error.message)
  return (data ?? []) as unknown as Row[]
})

export const loadMySkin = cache(async (): Promise<MySkin | null> => {
  const { userId } = await getAuth()
  if (userId) {
    const [{ user }, all] = await Promise.all([getViewer(), loadSkinProfiles()])
    // Hồ sơ mặc định, chưa đặt mặc định thì hồ sơ vừa sửa gần nhất
    const mine = all.toSorted((a, b) => Number(b.is_default) - Number(a.is_default) || Date.parse(b.updated_at) - Date.parse(a.updated_at))[0]
    if (user && mine) {
      const { skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, pregnant_or_nursing, age_group, climate_zone, sun_exposure } = mine
      return { profile: { skin_type, sensitivity, concerns, preferences, avoid_ingredients, allergies, pregnant_or_nursing, age_group, climate_zone, sun_exposure }, name: mine.name }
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
