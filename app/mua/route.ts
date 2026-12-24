import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Nút mua Shopee, Lazada: CSDL đếm một lượt bấm ẩn danh và trả link đã lưu. Không nhận link đích từ URL.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const text = (k: string) => (q.get(k) ?? '').slice(0, 120)
  const kind = q.get('loai') === 'equipment' ? 'equipment' : 'ingredient'
  const item = text('ma')
  const known = /^[a-z0-9_]+$/.test(item)
  // Link đã gỡ hoặc đã tắt: về trang của món đó
  const back = new URL(kind === 'equipment' ? `/equipment${known ? `#${item}` : ''}` : `/ingredients${known ? `/${item}` : ''}`, request.nextUrl.origin)
  const go = (to: string | URL) => {
    const res = NextResponse.redirect(to, 303)
    res.headers.set('Cache-Control', 'no-store')
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }
  // Bot và trình xem trước liên kết: không đếm, không sang sàn
  const isPreview = /bot|crawl|spider|preview|facebookexternalhit/i.test(request.headers.get('user-agent') ?? '') || /prefetch/.test(request.headers.get('sec-purpose') ?? request.headers.get('purpose') ?? '')
  if (!known || isPreview) return go(back)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('affiliate_go', { p_item: item, p_platform: text('san'), p_seller: text('shop'), p_source: text('tu'), p_kind: kind })
  if (error) console.error(error)
  return go(typeof data === 'string' && data.startsWith('https://') ? data : back)
}
