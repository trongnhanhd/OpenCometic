import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { loadRecipe, toExport } from '@/lib/recipes'
import { LICENSE_URL } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'

// Toàn bộ công thức đã xuất bản trong một file, để ai cũng có thể sao lưu hoặc phái sinh theo CC BY-SA.
export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase.from('recipes').select('slug').eq('status', 'published').order('slug')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const recipes = []
  for (const { slug } of data ?? []) {
    const r = await loadRecipe(supabase, slug)
    if (r) recipes.push(toExport(r))
  }
  const body = JSON.stringify(
    { format: 'opencosmetic.bundle', format_version: 1, source: SITE_URL, license: { spdx: 'CC-BY-SA-4.0', url: LICENSE_URL }, exported_at: new Date().toISOString(), recipes },
    null,
    2,
  )
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="opencosmetic-recipes.json"',
      'Cache-Control': 'public, s-maxage=300',
    },
  })
}
