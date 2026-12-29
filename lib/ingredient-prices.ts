import type { SupabaseClient } from '@supabase/supabase-js'
import { cache } from 'react'
import { PRICE_STAT_SELECT, type PriceStat } from './suppliers'

type Shop = { id: number; name: string; city: string | null; status: string }
export type IngredientPrices = {
  id: string
  /** Giá riêng, báo giá riêng và tủ nguyên liệu: RLS chỉ cho thấy của chính người xem */
  my_ingredient_prices: { price_vnd: number; pack_g: number }[]
  my_supplier_quotes: unknown[]
  my_pantry: unknown[]
  /** Hàng đang bán ở cửa hàng đối tác */
  supplier_listings: unknown[]
  supplier_price_stats: (PriceStat & { shop: Shop | null })[]
}

const read = cache(async (supabase: SupabaseClient, key: string): Promise<IngredientPrices[]> => {
  const { data, error } = await supabase.from('ingredients')
    .select(`id, my_ingredient_prices(price_vnd, pack_g), my_supplier_quotes(ingredient_id), my_pantry(ingredient_id), supplier_listings(ingredient_id),
      supplier_price_stats(${PRICE_STAT_SELECT}, shop:suppliers(id, name, city, status))`)
    .in('id', key.split(','))
    .eq('supplier_listings.status', 'visible').eq('supplier_listings.in_stock', true)
  if (error) console.error('ingredients', error.message)
  return (data ?? []) as unknown as IngredientPrices[]
})

/** Mọi nguồn giá của các nguyên liệu, trong một lượt đọc bằng quyền của người xem. Gọi lại với cùng danh sách trong một lần dựng trang thì không đọc lại. */
export async function loadIngredientPrices(supabase: SupabaseClient, ids: string[]): Promise<IngredientPrices[]> {
  const key = [...new Set(ids)].sort().join(',')
  return key ? read(supabase, key) : []
}
