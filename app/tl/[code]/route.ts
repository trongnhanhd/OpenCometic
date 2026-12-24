import { NextResponse, type NextRequest } from 'next/server'
import { AFFILIATE_DAYS, affiliateCookie } from '@/lib/shops'
import { createClient } from '@/lib/supabase/server'

// Liên kết tiếp thị /tl/<mã>?k=<bộ kit>: nhớ người giới thiệu trong cookie rồi chuyển tới bộ kit hoặc các bộ kit của cửa hàng.
// Mã sai hoặc đã ngừng thì vẫn tới trang bộ kit, chỉ không ghi nhận người giới thiệu.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase()
  const k = request.nextUrl.searchParams.get('k') ?? ''
  const kit = /^\d{1,18}$/.test(k) ? `/kits/${k}` : null
  // Bot và trình xem trước liên kết không tính là khách
  const ua = request.headers.get('user-agent') ?? ''
  const isPreview = /bot|crawl|spider|preview|facebookexternalhit/i.test(ua) || request.headers.get('purpose') === 'prefetch'
  let owner: string | null = null
  if (!isPreview && /^TL[0-9A-F]{10}$/.test(code)) {
    const { data } = await (await createClient()).rpc('affiliate_visit', { p_code: code })
    owner = typeof data === 'string' ? data : null
  }
  const res = NextResponse.redirect(new URL(kit ?? (owner ? `/kits?ch=${owner}` : '/kits'), request.nextUrl.origin), 303)
  if (owner) {
    res.cookies.set(affiliateCookie(owner), code, { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: AFFILIATE_DAYS * 86400 })
  }
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
