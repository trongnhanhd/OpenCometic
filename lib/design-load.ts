import type { SupabaseClient } from '@supabase/supabase-js'
import type { Offer } from './costing'
import type { DesignData, Germ, LegalArea, LegalLimit } from './design'
import { FORMULA_TEMPLATES, starterRows } from './formula-templates'
import { scorePct } from './ingredient-match'
import { skinScores } from './lab'
import { loadLabData } from './lab-load'
import { readAll } from './read-all'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'
import { OPEN_TEMPLATES } from './template-list'
import { LISTING_SELECT, PRICE_STAT_SELECT, type Listing, type PriceStat } from './suppliers'

async function readRules(): Promise<{ limits: LegalLimit[]; areas: LegalArea[]; uses: Record<string, number>; covers: Record<string, Germ[]> }> {
  const db = createPublicClient()
  const [limits, areas, usage, cov] = await Promise.all([
    readAll<{ ingredient_id: string; jurisdiction: string; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; ref: string | null; max_pct_body: number | null; max_pct_lip: number | null; no_inhalation: boolean }>((a, b) =>
      db.from('regulatory_limits').select('ingredient_id, jurisdiction, product_type, max_pct, acid_factor, ref, max_pct_body, max_pct_lip, no_inhalation').order('id').range(a, b)),
    db.from('legal_regions').select('code, name_vi, limit_jurisdictions, limits_status').order('position'),
    readAll<{ ingredient_id: string; recipe_count: number }>((a, b) => db.from('ingredient_usage').select('ingredient_id, recipe_count').order('ingredient_id').range(a, b)),
    db.from('preservative_coverage').select('ingredient_id, covers'),
  ])
  // Báo lỗi thay vì trả thiếu, để không lưu đệm danh sách giới hạn bị cụt
  const failed = limits.error ?? areas.error ?? usage.error ?? cov.error
  if (failed) throw new Error((failed as { message?: string }).message ?? 'Không đọc được giới hạn pháp lý')
  return {
    limits: limits.data.map((l) => ({
      id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: Number(l.max_pct), factor: Number(l.acid_factor), ref: l.ref,
      ...(l.max_pct_body !== null && { body: Number(l.max_pct_body) }), ...(l.max_pct_lip !== null && { lip: Number(l.max_pct_lip) }), ...(l.no_inhalation && { dry: true }),
    })),
    areas: (areas.data ?? []).map((r) => ({ code: r.code as string, name: r.name_vi as string, jurisdictions: r.limit_jurisdictions as string[], status: r.limits_status as string })),
    uses: Object.fromEntries(usage.data.map((u) => [u.ingredient_id, Number(u.recipe_count)])),
    covers: Object.fromEntries((cov.data ?? []).map((c) => [c.ingredient_id as string, c.covers as Germ[]])),
  }
}
/** Giới hạn pháp lý, khu vực và phổ của chất bảo quản; giống nhau với mọi người xem */
export const loadRules = sharedCache(readRules, ['design-rules-3'], { revalidate: 300, tags: ['ingredients'] })

export async function loadDesignData(): Promise<DesignData | null> {
  try {
    const [lab, rules] = await Promise.all([loadLabData(), loadRules()])
    if (!lab.ingredients.length) return null
    const uses = new Map(Object.entries(rules.uses))
    for (const t of FORMULA_TEMPLATES) {
      if (t.notRecommended) continue
      for (const id of new Set(starterRows(t).map((r) => r.id))) uses.set(id, (uses.get(id) ?? 0) + 1)
    }
    // Ai cũng tải được dữ liệu này nên chỉ gồm mẫu mở; công thức khởi điểm của mẫu Pro chỉ thành viên Pro được xem
    const samples: DesignData['samples'] = OPEN_TEMPLATES.filter((t) => !t.notRecommended && t.starter.length)
      .map((t) => [t.name, t.category, t.productType === 'leave_on' ? 1 : 0, t.water ? 1 : 0, t.starter.filter((r) => r.id !== 'ing_aqua').map((r) => [r.id, r.pct])])
    const extra: DesignData['extra'] = {}
    for (const i of lab.ingredients) {
      const scores = skinScores([{ ing: i, pct: scorePct(i) }], lab, 'leave_on', null)
      extra[i.id] = [scores.map((s) => s.score), i.is_vegan ? 1 : 0, uses.get(i.id) ?? 0, i.allergens]
    }
    return { extra, limits: rules.limits, areas: rules.areas, covers: rules.covers, samples }
  } catch (e) {
    console.error(e)
    return null
  }
}

type QuoteRow = { ingredient_id: string; supplier: string | null; price_vnd: number; pack_g: number }

/** Mọi giá người dùng này so sánh được: báo giá đã ghi, giá đang dùng, giá cộng đồng, giá niêm yết. Kèm nguyên liệu đã có trong tủ. */
export async function loadOffers(supabase: SupabaseClient): Promise<{ offers: Offer[]; owned: string[] }> {
  const [quotes, mine, stats, listings, shops, pantry] = await Promise.all([
    readAll<QuoteRow>((a, b) => supabase.from('my_supplier_quotes').select('ingredient_id, supplier, price_vnd, pack_g').order('ingredient_id').order('supplier').range(a, b)),
    readAll<QuoteRow>((a, b) => supabase.from('my_ingredient_prices').select('ingredient_id, supplier, price_vnd, pack_g').order('ingredient_id').range(a, b)),
    readAll<PriceStat>((a, b) => supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).order('supplier_id').order('ingredient_id').range(a, b)),
    readAll<Listing>((a, b) => supabase.from('supplier_listings').select(LISTING_SELECT).eq('status', 'visible').eq('in_stock', true).order('id').range(a, b)),
    readAll<{ id: number; name: string }>((a, b) => supabase.from('suppliers').select('id, name').eq('status', 'visible').order('id').range(a, b)),
    readAll<{ ingredient_id: string }>((a, b) => supabase.from('my_pantry').select('ingredient_id').order('ingredient_id').range(a, b)),
  ])
  for (const r of [quotes, mine, stats, listings, shops, pantry]) if (r.error) console.error(r.error)
  const shopName = new Map(shops.data.map((s) => [s.id, s.name]))
  const own = (r: QuoteRow): Offer => ({ ingredient_id: r.ingredient_id, supplier: r.supplier?.trim() || 'Chưa ghi nơi mua', price_vnd: Number(r.price_vnd), pack_g: Number(r.pack_g), kind: 'mine' })
  const quoted = new Set(quotes.data.map((q) => `${q.ingredient_id}|${q.supplier?.toLowerCase()}`))
  return {
    offers: [
      ...quotes.data.map(own),
      ...mine.data.filter((m) => !quoted.has(`${m.ingredient_id}|${m.supplier?.toLowerCase()}`)).map(own),
      ...stats.data.filter((s) => shopName.has(s.supplier_id)).map((s): Offer => ({
        ingredient_id: s.ingredient_id, supplier: shopName.get(s.supplier_id)!, supplierId: s.supplier_id, price_vnd: Number(s.last_price_vnd), pack_g: Number(s.last_pack_g), kind: 'community',
      })),
      ...listings.data.filter((l) => shopName.has(l.supplier_id)).map((l): Offer => ({
        ingredient_id: l.ingredient_id, supplier: shopName.get(l.supplier_id)!, supplierId: l.supplier_id, price_vnd: Number(l.price_vnd), pack_g: Number(l.pack_g), kind: 'listing',
      })),
    ],
    owned: pantry.data.map((p) => p.ingredient_id),
  }
}
