import { NextResponse, type NextRequest } from 'next/server'
import { isPayCode } from '@/lib/payment'
import { createClient } from '@/lib/supabase/server'

const NO_STORE = { 'Cache-Control': 'no-store' }

/** GET /api/payments/status?ma=OCKIT482917: cổng thanh toán hỏi mỗi vài giây. CSDL chỉ trả lời chủ đơn. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('ma')
  if (!isPayCode(code)) return NextResponse.json({ error: 'Mã đơn không hợp lệ' }, { status: 400, headers: NO_STORE })
  const { data, error } = await (await createClient()).rpc('my_payment', { p_code: code })
  if (error) return NextResponse.json({ error: 'Chưa kiểm tra được' }, { status: 503, headers: NO_STORE })
  return data ? NextResponse.json(data, { headers: NO_STORE }) : NextResponse.json({ error: 'Không tìm thấy đơn' }, { status: 404, headers: NO_STORE })
}
