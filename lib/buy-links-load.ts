import { unstable_cache } from 'next/cache'
import { shownLinks, type BuyMap, type ItemKind, type StoredLink } from './buy-links'
import { isBanned } from './ingredients'
import { readAll } from './read-all'
import { createPublicClient } from './supabase/server'

export const BUY_LINKS_TAG = 'buy-links'

type Row = { id: string; affiliate_links: StoredLink[]; typical_use_max?: number | null }

const read = unstable_cache(async (kind: ItemKind): Promise<BuyMap> => {
  const supabase = createPublicClient()
  const { data, error } = await readAll<Row>((from, to) =>
    kind === 'equipment'
      ? supabase.from('equipment').select('id, affiliate_links').neq('affiliate_links', '[]').order('id').range(from, to)
      : supabase.from('ingredients').select('id, affiliate_links, typical_use_max').eq('status', 'approved').neq('affiliate_links', '[]').order('id').range(from, to))
  if (error) throw error // lỗi thì không được lưu đệm
  // Không mời mua chất bị cấm hoặc không được tự pha
  const rows = data.filter((r) => !isBanned({ typical_use_max: r.typical_use_max ?? null }))
  return Object.fromEntries(rows.map((r) => [r.id, shownLinks(r.affiliate_links)] as const).filter(([, links]) => links.length))
}, ['buy-links'], { revalidate: 300, tags: [BUY_LINKS_TAG, 'ingredients'] })

/** Link mua đang bật theo mã nguyên liệu hoặc dụng cụ. Đọc lỗi thì trang chỉ thiếu nút mua. */
export const loadBuyLinks = (kind: ItemKind): Promise<BuyMap> =>
  read(kind).catch((e) => {
    console.error(e)
    return {}
  })
