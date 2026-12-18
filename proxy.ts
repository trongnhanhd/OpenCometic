import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'
import { guard } from '@/lib/bot-guard'

// Chặn bot cào dữ liệu, giới hạn tần suất, rồi làm mới phiên đăng nhập Supabase ở mỗi request.
export async function proxy(request: NextRequest) {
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
  await supabase.auth.getUser()
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
