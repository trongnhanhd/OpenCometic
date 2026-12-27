'use server'

import { LESSONS } from '@/lib/course'
import { getViewer } from '@/lib/supabase/server'

const KNOWN = new Set(LESSONS.map((l) => l.id))

/** Đánh dấu đã học xong vài bài; dùng cả khi chuyển tiến độ từ trình duyệt vào tài khoản. false: chưa lưu được. */
export async function saveLessons(ids: number[]): Promise<boolean> {
  const { supabase, user } = await getViewer()
  const rows = Array.isArray(ids) ? [...new Set(ids)].filter((id) => KNOWN.has(id)) : []
  if (!user) return false
  if (!rows.length) return true
  const { error } = await supabase.from('course_progress').upsert(rows.map((lesson) => ({ user_id: user.id, lesson })), { onConflict: 'user_id,lesson', ignoreDuplicates: true })
  if (error) console.error(error)
  return !error
}

/** Bỏ đánh dấu một bài */
export async function dropLesson(id: number): Promise<boolean> {
  const { supabase, user } = await getViewer()
  if (!user || !KNOWN.has(id)) return false
  const { error } = await supabase.from('course_progress').delete().eq('user_id', user.id).eq('lesson', id)
  if (error) console.error(error)
  return !error
}
