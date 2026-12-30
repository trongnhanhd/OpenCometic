import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { workItems, type WorkCounts } from '../admin-work'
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

export type Profile = { id: string; display_name: string; role: 'member' | 'moderator' | 'admin'; expert_title: string | null; rules_agreed_at: string | null }

/**
 * Client của phiên đăng nhập và mã người dùng, đọc từ token đã kiểm chữ ký ngay tại máy chủ này nên không tốn lượt mạng nào.
 * Dùng để bắt đầu đọc dữ liệu sớm, cùng lúc với getViewer: RLS vẫn quyết định người đó thấy gì.
 * Quyết định "đã đăng nhập hay chưa", vai trò và gói thì dùng getViewer (hỏi lại máy chủ xác thực, phiên đã bị thu hồi thì coi như khách).
 */
export const getAuth = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return { supabase, userId: data?.claims.sub ?? null }
})

/**
 * Người dùng hiện tại và hồ sơ (null nếu chưa đăng nhập).
 * Dùng chung kết quả trong một lần dựng trang: menu, metadata và trang chỉ hỏi máy chủ một lần.
 * Ba lượt hỏi chạy cùng lúc, vì mã người dùng đã có sẵn từ getAuth.
 */
export const getViewer = cache(async () => {
  const { supabase, userId } = await getAuth()
  const [user, { data: profile }, { data: until }] = userId
    ? await Promise.all([
        supabase.auth.getUser().then((x) => x.data.user),
        supabase.from('profiles').select('id, display_name, role, expert_title, rules_agreed_at').eq('id', userId).maybeSingle(),
        supabase.rpc('my_premium_until'),
      ])
    : [null, { data: null }, { data: null }]
  if (!user) return { supabase, user: null, profile: null as Profile | null, isStaff: false, isAdmin: false, isPremium: false, agreed: false, premiumUntil: null as string | null }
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
    /** Đã đồng ý Quy tắc cộng đồng (lib/rules.ts): được đăng bài, bình luận, đánh giá */
    agreed: isStaff || !!(profile as Profile | null)?.rules_agreed_at,
  }
})

/** Số thông báo chưa đọc, hiện ở menu của mọi trang */
export const loadUnread = cache(async () => {
  const { supabase, userId } = await getAuth()
  return userId ? Number((await supabase.rpc('unread_notifications')).data ?? 0) : 0
})

/** Việc đang chờ ban quản trị, chung cho chuông, trang Thông báo, menu quản trị và /admin. Người khác: danh sách rỗng, không tốn lượt hỏi. null: chưa đọc được. */
export const loadWork = cache(async () => {
  const { supabase, isStaff } = await getViewer()
  if (!isStaff) return []
  const { data, error } = await supabase.rpc('staff_work')
  if (error) console.error(`staff_work: ${error.message}`)
  return error ? null : workItems(data as WorkCounts)
})
