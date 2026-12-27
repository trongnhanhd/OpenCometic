import { NextResponse } from 'next/server'
import { clientIp, within } from '@/lib/bot-guard'
import { cleanLabel, MAX_LABEL } from '@/lib/clean-label'
import { cardOf, type LabelPeekData } from '@/lib/label-card'
import { buildView } from '@/lib/label-view'
import { loadLabData } from '@/lib/lab-load'
import type { LegalRegion } from '@/lib/legal'
import { createPublicClient } from '@/lib/supabase/server'

// Báo trước cho khách trên hộp đăng nhập: nhận ra bao nhiêu thành phần, mấy chất đáng chú ý (components/analyze/LabelPeek).
// Chỉ trả về ba con số; tên chất và kết quả đầy đủ vẫn cần đăng nhập. Nhãn gửi lên không được lưu.
export async function POST(req: Request) {
  const from = req.headers.get('sec-fetch-site')
  if (from && from !== 'same-origin') return new NextResponse(null, { status: 403 })
  if (!within(`nhan:${clientIp(req.headers)}`, 12)) return new NextResponse(null, { status: 429 })
  const raw = await req.text()
  if (raw.length > MAX_LABEL * 4) return new NextResponse(null, { status: 413 })
  let text = ''
  let productType: 'leave_on' | 'rinse_off' = 'leave_on'
  try {
    const b = JSON.parse(raw) as { f?: unknown; pt?: unknown }
    if (typeof b.f === 'string') text = cleanLabel(b.f.slice(0, MAX_LABEL))
    if (b.pt === 'rinse_off') productType = 'rinse_off'
  } catch {
    return new NextResponse(null, { status: 400 })
  }
  if (!text) return new NextResponse(null, { status: 400 })
  try {
    const supabase = createPublicClient()
    const [{ data: regions }, lab] = await Promise.all([supabase.from('legal_regions').select('*').eq('code', 'VN'), loadLabData()])
    const { total, known, notable } = cardOf(await buildView(supabase, lab, { text, productType, ph: null, regions: (regions ?? []) as LegalRegion[] }))
    return NextResponse.json({ total, known, notable } satisfies LabelPeekData, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    console.error(e)
    return new NextResponse(null, { status: 500 })
  }
}
