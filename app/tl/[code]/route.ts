import { NextResponse, type NextRequest } from 'next/server'
import { AFFILIATE_DAYS, affiliateCookie } from '@/lib/shops'
import { SITE_URL } from '@/lib/supabase/env'
import { createClient } from '@/lib/supabase/server'
import { kitPrice } from '@/lib/kits'

// Liên kết tiếp thị /tl/<mã>?k=<bộ kit>: nhớ người giới thiệu trong cookie rồi chuyển tới bộ kit hoặc các bộ kit của cửa hàng.
// Mã sai hoặc đã ngừng thì vẫn tới trang bộ kit, chỉ không ghi nhận người giới thiệu.
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase()
  const k = request.nextUrl.searchParams.get('k') ?? ''
  const kit = /^\d{1,18}$/.test(k) ? `/kits/${k}` : null
  // Bot và trình xem trước liên kết không tính là khách
  const ua = request.headers.get('user-agent') ?? ''
  const isPreview = /bot|crawl|spider|preview|facebookexternalhit/i.test(ua) || request.headers.get('purpose') === 'prefetch'
  if (isPreview) return previewCard(kit ? Number(k) : null)
  let owner: string | null = null
  if (/^TL[0-9A-F]{10}$/.test(code)) {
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

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Facebook, Zalo… không giữ cookie nên trả thẳng tên và giá bộ kit để dựng thẻ xem trước, thay vì đưa sang trang đăng nhập */
async function previewCard(kitId: number | null) {
  const { data } = kitId ? await (await createClient()).from('recipe_kits').select('title, price_vnd').eq('id', kitId).maybeSingle() : { data: null }
  const title = esc(data ? `${data.title} · ${kitPrice(data)}` : 'Bộ kit tự làm mỹ phẩm')
  const text = 'Bộ nguyên liệu cân sẵn theo công thức mở trên OpenCosmetic.'
  return new NextResponse(
    `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${text}"><meta property="og:title" content="${title}"><meta property="og:description" content="${text}"><meta property="og:type" content="website"><meta property="og:image" content="${esc(SITE_URL)}/opengraph-image"></head><body>${title}</body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
  )
}
