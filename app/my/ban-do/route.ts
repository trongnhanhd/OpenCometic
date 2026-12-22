import { NextResponse, type NextRequest } from 'next/server'
import { pickJourney } from '@/lib/journey'
import { loadJourneys } from '@/lib/journey-load'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/** Bản đồ cho thanh ở mọi trang. slug: công thức của trang đang mở; last: công thức làm gần nhất trên máy này. Trả null khi không có gì đang làm dở. */
export async function GET(request: NextRequest) {
  const { supabase, user } = await getViewer()
  const reply = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } })
  if (!user) return reply(null)
  const { data } = await supabase.from('recipes').select('id, slug, status, title_vi').eq('author_id', user.id)
    .in('status', ['draft', 'rejected', 'pending_review', 'published']).order('updated_at', { ascending: false }).limit(30)
  const recipes = (data ?? []) as { id: string; slug: string; status: string; title_vi: string }[]
  const q = request.nextUrl.searchParams
  const r = pickJourney(recipes, await loadJourneys(supabase, user.id, recipes), q.get('slug') ?? '', q.get('last') ?? '')
  if (!r) return reply(null)
  // Đọc kỹ riêng công thức được chọn: lỗi kiểm tra tự động, mục hồ sơ còn thiếu
  const journey = (await loadJourneys(supabase, user.id, [r], true)).get(r.id)
  return reply(journey ? { slug: r.slug, title: r.title_vi, journey } : null)
}
