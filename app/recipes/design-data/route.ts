import { NextResponse } from 'next/server'
import { loadDesignData } from '@/lib/design-load'

export const dynamic = 'force-dynamic'

/** Dữ liệu so sánh nguyên liệu cho trình tạo công thức: điểm hợp da, giới hạn pháp lý, mức phổ biến. Dữ liệu công khai, giống nhau với mọi người. */
export async function GET() {
  const data = await loadDesignData()
  if (!data) return NextResponse.json({ error: 'Không đọc được dữ liệu nguyên liệu' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  return NextResponse.json(data, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' } })
}
