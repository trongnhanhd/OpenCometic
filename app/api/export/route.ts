import { NextResponse } from 'next/server'
import { createPublicClient } from '@/lib/supabase/server'
import { loadPublishedRecipes, toExport } from '@/lib/recipes'
import { LICENSE_URL } from '@/lib/labels'
import { SITE_URL } from '@/lib/supabase/env'

// Toàn bộ công thức đã xuất bản trong một file, để ai cũng có thể sao lưu hoặc phái sinh theo CC BY-SA.
// Đọc bằng quyền khách (không dùng cookie đăng nhập) nên mọi người nhận cùng một nội dung và CDN được phép lưu đệm.
export async function GET() {
  let recipes
  try {
    recipes = (await loadPublishedRecipes(createPublicClient())).map((r) => toExport(r))
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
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
