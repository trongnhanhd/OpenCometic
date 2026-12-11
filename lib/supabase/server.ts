import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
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

export type Profile = { id: string; display_name: string; role: 'member' | 'moderator' | 'admin' }

/** Người dùng hiện tại và hồ sơ (null nếu chưa đăng nhập). */
export async function getViewer() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return { supabase, user: null, profile: null as Profile | null, isStaff: false, isAdmin: false }
  const { data: profile } = await supabase.from('profiles').select('id, display_name, role').eq('id', user.id).maybeSingle()
  const role = (profile as Profile | null)?.role
  return {
    supabase,
    user,
    profile: profile as Profile | null,
    isStaff: role === 'moderator' || role === 'admin',
    isAdmin: role === 'admin',
  }
}
