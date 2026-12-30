import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { claimLeads } from '@/lib/login-code'
import { safeNextPath } from '@/lib/safe-redirect'
import { FLASH_COOKIE, encodeFlash, flashCookieOptions } from '@/lib/flash'

// Đích của liên kết đăng nhập qua email và đăng nhập Google/Facebook
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const code = url.searchParams.get('code')
  const safeNext = safeNextPath(url.searchParams.get('next'), url.origin)
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      await claimLeads(supabase)
      return NextResponse.redirect(new URL(safeNext, url.origin))
    }
  }
  const res = NextResponse.redirect(new URL('/login', url.origin))
  res.cookies.set(FLASH_COOKIE, encodeFlash('err', 'Liên kết không mở được ở trình duyệt này hoặc đã hết hạn. Hãy gửi lại thư rồi nhập mã số trong thư.'), flashCookieOptions)
  return res
}
