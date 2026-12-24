import { NextResponse, type NextRequest } from 'next/server'
import { loadReviewDetail } from '@/lib/review-detail'
import { getViewer } from '@/lib/supabase/server'

/** Bảng đối chiếu của một công thức, để trang duyệt tải trước bài kế tiếp */
export async function GET(req: NextRequest) {
  const { supabase, isStaff } = await getViewer()
  if (!isStaff) return NextResponse.json({ error: 'Chỉ dành cho ban điều hành' }, { status: 403 })
  const id = req.nextUrl.searchParams.get('id') ?? ''
  const detail = /^rcp_[a-z0-9_]+$/.test(id) ? await loadReviewDetail(supabase, id) : null
  return detail
    ? NextResponse.json(detail, { headers: { 'Cache-Control': 'private, no-store' } })
    : NextResponse.json({ error: 'Không tìm thấy công thức' }, { status: 404 })
}
