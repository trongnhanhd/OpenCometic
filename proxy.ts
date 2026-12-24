import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { guard } from '@/lib/bot-guard'
import { requiresLogin } from '@/lib/login-gate'

// Chặn bot cào dữ liệu, giới hạn tần suất, rồi làm mới phiên đăng nhập Supabase ở mỗi request.
// Khách chưa đăng nhập vào trang công thức / mua nguyên liệu được đưa sang trang đăng nhập rồi quay lại đúng trang.
export async function proxy(request: NextRequest) {
  // Bản production chỉ phục vụ ở tên miền chính (NEXT_PUBLIC_SITE_URL, ví dụ https://opencometic.com).
  // Ai vào bằng địa chỉ *.vercel.app thì chuyển hẳn (308) sang tên miền chính, giữ nguyên đường dẫn.
  const canonical = canonicalRedirect(request)
  if (canonical) return canonical

  // Chặn bot cào dữ liệu và giới hạn tần suất trước khi làm việc khác
  const g = guard(request.nextUrl.pathname, request.method, request.headers)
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
  if (!user && requiresLogin(pathname, search, request.cookies.getAll().map((c) => c.name))) {
    const login = request.nextUrl.clone()
    login.pathname = '/login'
    login.search = ''
    login.searchParams.set('next', pathname + search)
    const redirect = NextResponse.redirect(login)
    // Giữ cookie phiên vừa làm mới (nếu có) khi chuyển hướng.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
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
  if (process.env.VERCEL_ENV !== 'production' || !CANONICAL_HOST) return null
  const host = (request.headers.get('host') ?? '').toLowerCase()
  if (!host.endsWith('.vercel.app')) return null
  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`)
  return NextResponse.redirect(target, 308)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
