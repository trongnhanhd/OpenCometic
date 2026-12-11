import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { loadRecipe, toExport } from '@/lib/recipes'

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  const r = await loadRecipe(supabase, slug)
  if (!r) return NextResponse.json({ error: 'Không tìm thấy công thức' }, { status: 404 })
  const batch = Number(request.nextUrl.searchParams.get('batch'))
  const body = JSON.stringify(toExport(r, batch > 0 && batch <= 100000 ? batch : undefined), null, 2)
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${r.slug}-v${r.version}.json"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
