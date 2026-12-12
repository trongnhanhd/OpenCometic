import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Nhận lỗi phía trình duyệt. Chỉ nhận JSON nhỏ, cùng nguồn; mọi trường bị cắt ngắn và gộp trong cơ sở dữ liệu.
export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if (origin && origin !== new URL(req.url).origin) return new NextResponse(null, { status: 403 })
  const raw = await req.text()
  if (raw.length > 4000) return new NextResponse(null, { status: 413 })
  let body: { message?: unknown; digest?: unknown; path?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  const s = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : null)
  try {
    const supabase = await createClient()
    await supabase.rpc('report_error', {
      p_kind: 'client',
      p_message: s(body.message, 500) ?? '',
      p_path: s(body.path, 300),
      p_digest: s(body.digest, 100),
      p_user_agent: s(req.headers.get('user-agent'), 300),
    })
  } catch {
    // Không để việc ghi lỗi gây thêm lỗi
  }
  return new NextResponse(null, { status: 204 })
}
