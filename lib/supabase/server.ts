import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { isFuture } from '../labels'
import { SUPABASE_KEY, SUPABASE_URL, assertEnv } from './env'

export async function createClient() {
  assertEnv()
  const cookieStore = await cookies()
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Gọi từ Server Component: bỏ qua, proxy.ts sẽ làm mới phiên.
        }
      },
    },
  })
}

/** Client với quyền khách, không đọc cookie: dùng cho dữ liệu công khai được lưu đệm chung. */
export function createPublicClient() {
  assertEnv()
  return createSupabaseClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
}

export type Profile = { id: string; display_name: string; role: 'member' | 'moderator' | 'admin'; expert_title: string | null }

/**
 * Người dùng hiện tại và hồ sơ (null nếu chưa đăng nhập).
 * Dùng chung kết quả trong một lần dựng trang: menu, metadata và trang chỉ hỏi máy chủ một lần.
 */
export const getViewer = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return { supabase, user: null, profile: null as Profile | null, isStaff: false, isAdmin: false, isPremium: false, premiumUntil: null as string | null }
  const [{ data: profile }, { data: until }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, role, expert_title').eq('id', user.id).maybeSingle(),
    supabase.rpc('my_premium_until'),
  ])
  const role = (profile as Profile | null)?.role
  const isStaff = role === 'moderator' || role === 'admin'
  return {
    supabase,
    user,
    profile: profile as Profile | null,
    isStaff,
    isAdmin: role === 'admin',
    premiumUntil: (until as string | null) ?? null,
    /** Ban quản trị hoặc gói Pro còn hạn: xem đủ nội dung công thức Pro */
    isPremium: isStaff || isFuture(until as string | null),
  }
})
