import { NextResponse, type NextRequest } from 'next/server'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe, toExport } from '@/lib/recipes'
import { viewerMark } from '@/lib/protect'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, profile, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) return NextResponse.json({ error: 'Không tìm thấy công thức' }, { status: 404 })
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return NextResponse.json({ error: 'Công thức Pro chỉ tải về được khi có gói Pro còn hạn' }, { status: 403 })
  }
  const batch = Number(request.nextUrl.searchParams.get('batch'))
  const data = toExport(r, batch > 0 && batch <= 100000 ? batch : undefined)
  // Bản tải công thức Pro/độc quyền ghi tên người tải để truy vết khi bị chia sẻ lại
  const body = JSON.stringify(
    r.visibility !== 'public' && r.author_id !== user?.id ? { ...data, licensed_to: viewerMark(user, profile), redistribution: 'forbidden' } : data,
    null,
    2,
  )
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${r.slug}-v${r.version}.json"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
