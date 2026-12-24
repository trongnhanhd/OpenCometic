import { unstable_cache } from 'next/cache'
import { MARKET_CLOSED, type MarketOpen } from './features'
import { SUPABASE_KEY, SUPABASE_URL } from './supabase/env'
import { createPublicClient } from './supabase/server'
import { vnToday } from './wanted'

async function read(): Promise<MarketOpen> {
  const db = createPublicClient()
  const [suppliers, kits, kitShop, groupBuys, offers, wanted] = await Promise.all([
    db.from('suppliers').select('id').eq('status', 'visible').limit(1),
    db.from('recipe_kits').select('id').eq('status', 'open').limit(1),
    db.from('ingredients').select('id').not('price_per_gram', 'is', null).limit(1),
    db.from('group_buys').select('id').in('status', ['open', 'full']).limit(1),
    db.from('ingredient_offers').select('id').in('status', ['open', 'reserved']).limit(1),
    db.from('ingredient_wanted').select('id').eq('status', 'open').gte('expires_on', vnToday()).limit(1),
  ])
  const error = suppliers.error ?? kits.error ?? kitShop.error ?? groupBuys.error ?? offers.error ?? wanted.error
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return {
    suppliers: suppliers.data!.length > 0,
    kits: kits.data!.length > 0,
    kit_shop: kitShop.data!.length > 0,
    orders: kits.data!.length + kitShop.data!.length > 0,
    group_buys: groupBuys.data!.length > 0,
    sharing: offers.data!.length + wanted.data!.length > 0,
  }
}

const cached = unstable_cache(read, ['market-open-3'], { revalidate: 300 })

/** Phần mua bán nào đã có dữ liệu để hiện trong menu và các trang. Đọc lỗi thì coi như chưa có, để đầu trang luôn hiện được. */
export async function loadMarketOpen(): Promise<MarketOpen> {
  // Chưa cấu hình Supabase (vd. lần build đầu)
  if (!SUPABASE_URL || !SUPABASE_KEY) return MARKET_CLOSED
  try {
    return await cached()
  } catch (error) {
    console.error(error)
    return MARKET_CLOSED
  }
}
