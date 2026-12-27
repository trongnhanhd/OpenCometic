import { getViewer } from '../supabase/server'
import { SUPABASE_KEY, SUPABASE_URL } from '../supabase/env'

/** Các bài đã xong của người đang xem. done null: khách, hoặc chưa đọc được, khi đó tiến độ lấy trên trình duyệt. */
export async function loadProgress(): Promise<{ signedIn: boolean; done: number[] | null }> {
  // Bản dựng không có cấu hình cơ sở dữ liệu (CI) vẫn vẽ được bài học
  if (!SUPABASE_URL || !SUPABASE_KEY) return { signedIn: false, done: null }
  const { supabase, user } = await getViewer()
  if (!user) return { signedIn: false, done: null }
  const { data, error } = await supabase.from('course_progress').select('lesson').eq('user_id', user.id)
  if (error) console.error(error)
  return { signedIn: true, done: error ? null : data.map((r) => r.lesson as number) }
}
