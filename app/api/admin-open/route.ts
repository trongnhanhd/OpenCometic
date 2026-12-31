import { NextResponse } from 'next/server'
import { ADMIN_NAV, adminPage } from '@/lib/admin-nav'
import { clientIp, within } from '@/lib/bot-guard'
import { createClient } from '@/lib/supabase/server'

const PAGES = new Set(ADMIN_NAV.flatMap((g) => g.items.map((i) => adminPage(i.href))))

// Đếm lượt mở một trang quản trị (components/admin/AdminTabs.tsx). Quyền do note_admin_open() kiểm; IP chỉ dùng để giới hạn tần suất, không lưu.
export async function POST(req: Request) {
  const from = req.headers.get('sec-fetch-site')
  if (from && from !== 'same-origin') return new NextResponse(null, { status: 403 })
  if (!within(`admin-open:${clientIp(req.headers)}`, 60)) return new NextResponse(null, { status: 429 })
  const page = (await req.text()).slice(0, 60)
  if (!PAGES.has(page)) return new NextResponse(null, { status: 400 })
  try {
    const supabase = await createClient()
    await supabase.rpc('note_admin_open', { p_page: page })
  } catch {
    // Mất vài số đếm thì thôi, không để việc đo gây lỗi
  }
  return new NextResponse(null, { status: 204 })
}
