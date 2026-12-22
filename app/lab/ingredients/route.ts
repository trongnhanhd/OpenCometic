import { NextResponse } from 'next/server'
import { loadLabData } from '@/lib/lab-load'

export const dynamic = 'force-dynamic'

/** Toàn bộ nguyên liệu cho phòng pha chế: trang mở nhanh với phần chính, trình duyệt tải nốt danh sách này. Dữ liệu công khai. */
export async function GET() {
  const { ingredients } = await loadLabData()
  if (!ingredients.length) return NextResponse.json({ error: 'Không đọc được danh sách nguyên liệu' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  return NextResponse.json(ingredients, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' } })
}
