import { createClient } from '@supabase/supabase-js'
import { after, NextResponse } from 'next/server'
import { sendPendingEmails } from '@/lib/email'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase/env'

// Webhook SePay: mỗi giao dịch tiền vào tài khoản nhận tiền được gửi tới đây (POST JSON). Hai cách chứng thực:
//   * HMAC-SHA256 (nên dùng): X-SePay-Signature và X-SePay-Timestamp, kiểm trong sepay_ingest_signed.
//   * API Key: "Authorization: Apikey <khoá>", kiểm trong sepay_ingest.
// Cả hai kiểm trong cơ sở dữ liệu nên máy chủ web không giữ khoá nào, kể cả service role.
// Trả {"success": true} để SePay không gửi lại. Lỗi tạm thời trả 500 để SePay tự gửi lại; giao dịch đã ghi được bỏ qua.
export const dynamic = 'force-dynamic'

const ok = () => NextResponse.json({ success: true }, { status: 200 })

export async function POST(req: Request) {
  const signature = req.headers.get('x-sepay-signature')
  const key = /^apikey\s+(.+)$/i.exec((req.headers.get('authorization') ?? '').trim())?.[1]
  if (!signature && !key) return NextResponse.json({ success: false, message: 'Thiếu chữ ký hoặc khoá API' }, { status: 401 })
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
  const { data, error } = signature
    // Gửi nguyên văn nội dung: chữ ký tính trên từng ký tự SePay gửi
    ? await supabase.rpc('sepay_ingest_signed', { p_body: raw, p_signature: signature, p_timestamp: req.headers.get('x-sepay-timestamp') ?? '' })
    : await supabase.rpc('sepay_ingest', { p_key: key!.trim(), p_tx: tx })
  if (error) {
    if (/forbidden/.test(error.message)) return NextResponse.json({ success: false, message: 'Sai chữ ký hoặc khoá API' }, { status: 401 })
    // Hai lần gửi trùng cùng lúc: lần kia đã ghi
    if (/duplicate/.test(error.message)) return ok()
    console.error('sepay webhook', error.message)
    return NextResponse.json({ success: false }, { status: 500 })
  }
  if (data === 'applied') after(sendPendingEmails)
  return NextResponse.json({ success: true, result: data }, { status: 200 })
}
