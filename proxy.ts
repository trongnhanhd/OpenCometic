import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { canOpenAdmin, isAdminPath } from '@/lib/admin-gate'
import { guard } from '@/lib/bot-guard'
import { botsAllowed } from '@/lib/bot-lock'
import { requiresLogin } from '@/lib/login-gate'

// Chặn bot cào dữ liệu, giới hạn tần suất, rồi làm mới phiên đăng nhập Supabase ở mỗi request.
// Khách chưa đăng nhập vào trang công thức / mua nguyên liệu / quản trị được đưa sang trang đăng nhập rồi quay lại đúng trang.
// Đã đăng nhập mà không có quyền vào khu quản trị thì về trang chủ.
export async function proxy(request: NextRequest) {
  // Bản production chỉ phục vụ ở tên miền chính (NEXT_PUBLIC_SITE_URL, ví dụ https://opencometic.com).
  // Ai vào bằng www. hoặc địa chỉ *.vercel.app thì chuyển hẳn (308) sang tên miền chính, giữ nguyên đường dẫn.
  const canonical = canonicalRedirect(request)
  if (canonical) return canonical

  // Chặn bot cào dữ liệu và giới hạn tần suất trước khi làm việc khác
  let g = guard(request.nextUrl.pathname, request.method, request.headers)
  // Chỉ hỏi khoá khi gặp máy tự động, nên khách dùng trình duyệt không phải chờ thêm
  if (!g.ok && g.bot && (await botsAllowed())) g = guard(request.nextUrl.pathname, request.method, request.headers, Date.now(), true)
  if (!g.ok) {
    return new NextResponse(g.message, {
      status: g.status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...(g.retryAfter ? { 'Retry-After': String(g.retryAfter) } : {}) },
    })
  }
  let response = NextResponse.next({ request })
  if (!SUPABASE_URL || !SUPABASE_KEY) return response

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })
  // getClaims làm mới phiên khi hết hạn và kiểm chữ ký token ngay tại chỗ (khoá bất đối xứng),
  // nên không phải gọi máy chủ xác thực ở mỗi request. Quyền xem dữ liệu vẫn do getViewer và RLS quyết định.
  const { data: auth } = await supabase.auth.getClaims()
  const user = auth?.claims.sub

  const { pathname, search } = request.nextUrl
  const go = (to: string, params: Record<string, string> = {}) => {
    const url = request.nextUrl.clone()
    url.pathname = to
    url.search = new URLSearchParams(params).toString()
    // 303: yêu cầu gửi biểu mẫu bị chặn thì trang đích vẫn mở bằng GET
    const redirect = NextResponse.redirect(url, request.method === 'GET' || request.method === 'HEAD' ? 307 : 303)
    // Giữ cookie phiên vừa làm mới (nếu có) khi chuyển hướng.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }
  const admin = isAdminPath(pathname)
  if (!user && (admin || requiresLogin(pathname, search, request.cookies.getAll().map((c) => c.name)))) return go('/login', { next: pathname + search })
  if (user && admin) {
    // Đọc vai trò từ CSDL ở mỗi lượt vào khu quản trị, nên đổi vai trò là có hiệu lực ngay
    const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', user).maybeSingle()
    // Không đọc được vai trò thì để trang tự quyết: từng trang và RLS vẫn kiểm tra quyền lần nữa
    if (!error && !canOpenAdmin(pathname, profile?.role)) return go('/')
  }
  return response
}

const CANONICAL_HOST = (() => {
  try {
    const u = new URL(SITE_URL)
    return u.protocol === 'https:' && !u.hostname.endsWith('.vercel.app') ? u.host : null
  } catch {
    return null
  }
})()

function canonicalRedirect(request: NextRequest) {
  if (!CANONICAL_HOST) return null
  const host = (request.headers.get('host') ?? '').toLowerCase()
  const oldVercel = process.env.VERCEL_ENV === 'production' && host.endsWith('.vercel.app')
  if (!oldVercel && host !== `www.${CANONICAL_HOST}`) return null
  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`)
  return NextResponse.redirect(target, 308)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|ocr/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
