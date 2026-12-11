import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNextPath } from '@/lib/safe-redirect'

// Đích của liên kết đăng nhập gửi qua email
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const code = url.searchParams.get('code')
  const safeNext = safeNextPath(url.searchParams.get('next'), url.origin)
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin))
  }
  return NextResponse.redirect(new URL('/login?err=' + encodeURIComponent('Liên kết đăng nhập không hợp lệ hoặc đã hết hạn.'), url.origin))
}
