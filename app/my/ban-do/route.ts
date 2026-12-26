import { NextResponse, type NextRequest } from 'next/server'
import { pickJourney, startJourney } from '@/lib/journey'
import { loadJourneys } from '@/lib/journey-load'
import { getAuth, getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/** Bản đồ cho thanh ở mọi trang. slug: công thức của trang đang mở; last: công thức của lần làm việc này. Cả hai có thể là công thức của người khác. Không có gì đang làm dở thì trả bản đồ mời tạo công thức mới. */
export async function GET(request: NextRequest) {
  const { supabase, userId } = await getAuth()
  const reply = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } })
  if (!userId) return reply(null)
  const [{ user }, { data }] = await Promise.all([
    getViewer(),
    supabase.from('recipes').select('id, slug, status, title_vi').eq('author_id', userId)
      .in('status', ['draft', 'rejected', 'pending_review', 'published']).order('updated_at', { ascending: false }).limit(30),
  ])
  if (!user) return reply(null)
  const recipes = (data ?? []) as { id: string; slug: string; status: string; title_vi: string }[]
  const q = request.nextUrl.searchParams
  const want = q.get('slug') || q.get('last') || ''
  if (want && !recipes.some((r) => r.slug === want)) {
    const { data: other } = await supabase.from('recipes').select('id, slug, status, title_vi').eq('slug', want).eq('status', 'published').maybeSingle()
    const journey = other && (await loadJourneys(supabase, user.id, [{ ...other, foreign: true }], true)).get(other.id)
    if (journey) return reply({ slug: want, title: other.title_vi, foreign: true, journey })
  }
  const { follow, resume } = pickJourney(recipes, await loadJourneys(supabase, user.id, recipes), q.get('slug') ?? '', q.get('last') ?? '')
  if (!follow) {
    // Chưa có công thức nào, hoặc công thức vừa làm đã xong
    return reply({ journey: startJourney({ rest: recipes.length > 0, resume: resume ? { slug: resume.slug, title: resume.title_vi } : undefined }) })
  }
  // Đọc kỹ riêng công thức được chọn: lỗi kiểm tra tự động, mục hồ sơ còn thiếu
  const journey = (await loadJourneys(supabase, user.id, [follow], true)).get(follow.id)
  return reply(journey ? { slug: follow.slug, title: follow.title_vi, journey } : null)
}
