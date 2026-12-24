import { createClient } from '@supabase/supabase-js'
import { after, NextResponse } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'

// Webhook SePay: mỗi giao dịch tiền vào tài khoản nhận tiền được gửi tới đây (POST JSON).
// SePay gửi kèm "Authorization: Apikey <khoá>"; khoá được kiểm tra trong cơ sở dữ liệu (sepay_ingest),
// nên máy chủ web không cần khoá service role. Trả {"success": true} để SePay không gửi lại.
// Lỗi tạm thời trả 500 để SePay tự gửi lại; sepay_ingest bỏ qua giao dịch đã ghi.
export const dynamic = 'force-dynamic'

const ok = () => NextResponse.json({ success: true }, { status: 200 })

export async function POST(req: Request) {
  const auth = req.headers.get('authorization') ?? ''
  const m = /^apikey\s+(.+)$/i.exec(auth.trim())
  if (!m) return NextResponse.json({ success: false, message: 'Thiếu khoá API' }, { status: 401 })
  const raw = await req.text()
  if (raw.length > 20000) return NextResponse.json({ success: false }, { status: 413 })
  let tx: unknown
  try {
    tx = JSON.parse(raw)
  } catch {
    return NextResponse.json({ success: false, message: 'JSON không hợp lệ' }, { status: 400 })
  }
  if (!tx || typeof tx !== 'object' || Array.isArray(tx)) return NextResponse.json({ success: false }, { status: 400 })
  if (!SUPABASE_URL || !SUPABASE_KEY) return NextResponse.json({ success: false }, { status: 503 })

  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await supabase.rpc('sepay_ingest', { p_key: m[1].trim(), p_tx: tx })
  if (error) {
    if (/forbidden/.test(error.message)) return NextResponse.json({ success: false, message: 'Sai khoá API' }, { status: 401 })
    // Hai lần gửi trùng cùng lúc: lần kia đã ghi
    if (/duplicate/.test(error.message)) return ok()
    console.error('sepay webhook', error.message)
    return NextResponse.json({ success: false }, { status: 500 })
  }
  if (data === 'applied') after(sendPendingEmails)
  return NextResponse.json({ success: true, result: data }, { status: 200 })
}
