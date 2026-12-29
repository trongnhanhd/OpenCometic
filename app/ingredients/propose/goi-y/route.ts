import { NextResponse } from 'next/server'
import { loadApproved } from '@/lib/approved-ingredients'
import { haveByFunction } from '@/lib/propose-suggest'
import { readAll } from '@/lib/read-all'
import { sharedCache } from '@/lib/shared-cache'
import { createPublicClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type Row = { inci_key: string; functions: string[]; popularity_rank: number }
const cachedCatalog = sharedCache(async (from: number, to: number): Promise<Row[]> => {
  const { data, error } = await createPublicClient().from('inci_catalog').select('inci_key, functions, popularity_rank').order('inci_key').range(from, to)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return data as Row[]
}, ['catalog-functions'], { revalidate: 86400, tags: ['ingredients'] })

/** Với mỗi chức năng, những chất thư viện đã có, để người đề xuất khỏi gửi trùng. Dữ liệu công khai. */
export async function GET() {
  try {
    const [lib, catalog] = await Promise.all([loadApproved(), readAll<Row>(async (a, b) => ({ data: await cachedCatalog(a, b), error: null }))])
    if (lib.error) throw lib.error
    return NextResponse.json(haveByFunction(lib.data, catalog.data), { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600' } })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Không đọc được danh sách nguyên liệu' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
