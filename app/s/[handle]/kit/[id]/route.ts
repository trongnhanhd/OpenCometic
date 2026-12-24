import { NextResponse, type NextRequest } from 'next/server'
import { AFFILIATE_DAYS, visitorCookie } from '@/lib/affiliate'
import { CHANNELS, HANDLE } from '@/lib/member-page'
import { createClient } from '@/lib/supabase/server'

// Nút xem bộ kit trên trang @ten: ghi nhớ khách tới từ trang của người bán để xem được bộ kit khi chưa đăng nhập,
// kèm kênh khách đã mở (?k=facebook…) để cửa hàng biết đơn tới từ đâu, rồi chuyển tới bộ kit. Trang @ten không còn mở, hoặc bộ kit không phải của chủ trang, thì không ghi nhớ.
export async function GET(request: NextRequest, { params }: { params: Promise<{ handle: string; id: string }> }) {
  const p = await params
  const handle = p.handle.toLowerCase()
  if (!/^\d{1,18}$/.test(p.id) || !HANDLE.test(handle)) return NextResponse.redirect(new URL('/kits', request.nextUrl.origin), 303)
  const supabase = await createClient()
  const [{ data: page }, { data: kit }] = await Promise.all([
    supabase.rpc('member_page', { p_handle: handle }),
    supabase.from('recipe_kits').select('seller_id').eq('id', p.id).maybeSingle(),
  ])
  const k = request.nextUrl.searchParams.get('k') ?? ''
  const channel = k in CHANNELS ? k : 'khac'
  const owner = (page as { member_id: string }[] | null)?.[0]?.member_id
  const res = NextResponse.redirect(new URL(`/kits/${p.id}`, request.nextUrl.origin), 303)
  if (owner && owner === kit?.seller_id) {
    res.cookies.set(visitorCookie(owner), channel, { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: AFFILIATE_DAYS * 86400 })
  }
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
