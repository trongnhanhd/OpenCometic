import { NextResponse } from 'next/server'
import { clientIp, within } from '@/lib/bot-guard'
import { createClient } from '@/lib/supabase/server'
import { cleanUx } from '@/lib/ux-events'

// Nhận số đếm hành vi từ trình duyệt (lib/ux-record.ts). Chỉ nhận JSON nhỏ, cùng nguồn; IP chỉ dùng để giới hạn tần suất, không lưu.
export async function POST(req: Request) {
  // Trình duyệt tự ghi yêu cầu tới từ đâu; không so tên miền vì trang chạy sau máy chủ trung gian
  const from = req.headers.get('sec-fetch-site')
  if (from && from !== 'same-origin') return new NextResponse(null, { status: 403 })
  if (!within(`ux:${clientIp(req.headers)}`, 60)) return new NextResponse(null, { status: 429 })
  const raw = await req.text()
  if (raw.length > 20_000) return new NextResponse(null, { status: 413 })
  let body: ReturnType<typeof cleanUx>
  try {
    body = cleanUx(JSON.parse(raw))
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  if (!body) return new NextResponse(null, { status: 400 })
  try {
    const supabase = await createClient()
    await supabase.rpc('note_ux', { p_device: body.device, p_items: body.items })
  } catch {
    // Mất vài số đếm thì thôi, không để việc đo gây lỗi
  }
  return new NextResponse(null, { status: 204 })
}
