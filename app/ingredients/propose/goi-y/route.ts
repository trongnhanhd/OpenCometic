import { NextResponse } from 'next/server'
import { loadApproved } from '@/lib/approved-ingredients'
import { loadCatalogFunctions } from '@/lib/catalog-functions'
import { haveByFunction } from '@/lib/propose-suggest'

export const dynamic = 'force-dynamic'

/** Với mỗi chức năng, những chất thư viện đã có, để người đề xuất khỏi gửi trùng. Dữ liệu công khai. */
export async function GET() {
  try {
    const [lib, catalog] = await Promise.all([loadApproved(), loadCatalogFunctions()])
    if (lib.error) throw lib.error
    return NextResponse.json(haveByFunction(lib.data, catalog), { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' } })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Không đọc được danh sách nguyên liệu' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
