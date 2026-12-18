import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Bấm sang cửa hàng: đếm một lượt bấm ẩn danh cho cửa hàng liên kết rồi chuyển tới link đã lưu trong CSDL.
// Chỉ chuyển tới link do CSDL trả về (website cửa hàng hoặc link sản phẩm đã kiểm tra), không nhận link từ URL.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const l = request.nextUrl.searchParams.get('l') ?? ''
  const back = new URL(`/suppliers/${/^\d{1,18}$/.test(id) ? id : ''}`, request.nextUrl.origin)
  if (!/^\d{1,18}$/.test(id)) return NextResponse.redirect(new URL('/suppliers', request.nextUrl.origin), 303)
  // Bot và trình xem trước liên kết mở trước link: không đếm, trả về trang cửa hàng
  const ua = request.headers.get('user-agent') ?? ''
  const isPreview = /bot|crawl|spider|preview|facebookexternalhit/i.test(ua) || request.headers.get('purpose') === 'prefetch'
  if (isPreview) return NextResponse.redirect(back, 303)
  const supabase = await createClient()
  const { data } = await supabase.rpc('supplier_go', { p_supplier: Number(id), p_listing: /^\d{1,18}$/.test(l) ? Number(l) : null })
  const target = typeof data === 'string' && /^https:\/\/\S+$/.test(data) ? data : null
  const res = NextResponse.redirect(target ?? back, 303)
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
