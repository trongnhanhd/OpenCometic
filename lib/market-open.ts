import { unstable_cache } from 'next/cache'
import type { MarketOpen } from './features'
import { createPublicClient } from './supabase/server'

async function read(): Promise<MarketOpen> {
  const db = createPublicClient()
  const [suppliers, kits, groupBuys] = await Promise.all([
    db.from('suppliers').select('id').eq('status', 'visible').limit(1),
    db.from('recipe_kits').select('id').eq('status', 'open').limit(1),
    db.from('group_buys').select('id').in('status', ['open', 'full']).limit(1),
  ])
  const error = suppliers.error ?? kits.error ?? groupBuys.error
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return { suppliers: suppliers.data!.length > 0, kits: kits.data!.length > 0, group_buys: groupBuys.data!.length > 0 }
}

const cached = unstable_cache(read, ['market-open'], { revalidate: 300 })

/** Phần mua bán nào đã có dữ liệu để hiện trong menu. Đọc lỗi thì coi như chưa có, để đầu trang luôn hiện được. */
export async function loadMarketOpen(): Promise<MarketOpen> {
  try {
    return await cached()
  } catch (error) {
    console.error(error)
    return { suppliers: false, kits: false, group_buys: false }
  }
}
