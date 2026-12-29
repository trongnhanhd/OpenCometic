import type { SupabaseClient } from '@supabase/supabase-js'
import type { LegalRegion } from './legal'
import {
  analyzeFormula,
  buildIndex,
  catalogKeys,
  matchName,
  type AnalysisResult,
  type AnalyzeIngredient,
  type AnalyzeLimit,
  type CatalogEntry,
  type CatalogGuide,
  type Coverage,
  type EffectRange,
  type EuRule,
  type IngredientGuide,
  type ParsedLine,
} from './analyze'
import { readAll } from './read-all'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'

type Reply = { data: unknown; error: { message: string } | null }

/** Thiếu giới hạn hay phụ lục thì báo cáo sẽ nói nhầm là an toàn, nên đọc lỗi phải dừng lại chứ không coi như không có dữ liệu */
function rowsOf<T>({ data, error }: Reply): T[] {
  if (error) throw new Error(`Không đọc được dữ liệu phân tích: ${error.message}`)
  return (data ?? []) as T[]
}

// Phần chung cho mọi nhãn và mọi người xem (ai cũng đọc được theo RLS) thì lưu đệm 1 giờ (sửa nguyên liệu thì đọc lại ngay), để mỗi lần phân tích không đọc lại cả thư viện.
// ingredient_guides, ingredient_effect_ranges và inci_catalog_guides chỉ dành cho gói Pro: không bao giờ được lưu đệm chung.
const SHARED = {
  ingredients: ['id, name_vi, name_en, inci_name, is_blend, functions, phase_hint, typical_use_min, typical_use_max, allergens, synonyms, is_one_percent_marker', 'id'],
  regulatory_limits: ['ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, note', 'id'],
  preservative_coverage: ['*', 'ingredient_id'],
} as const

const cachedPage = sharedCache(async (table: keyof typeof SHARED, from: number, to: number): Promise<unknown[]> => {
  const [columns, order] = SHARED[table]
  const rows = createPublicClient().from(table).select(columns)
  return rowsOf(await (table === 'ingredients' ? rows.eq('status', 'approved') : rows).order(order).range(from, to))
}, ['analysis-shared'], { revalidate: 3600, tags: ['ingredients'] })

/** Thư viện có hơn 1000 dòng: phải đọc theo trang, nếu không chất ở cuối bảng bị bỏ sót. Mỗi trang là một mục đệm (tối đa 2 MB) */
export const loadShared = async <T>(table: keyof typeof SHARED) => (await readAll<T>(async (a, b) => ({ data: await cachedPage(table, a, b), error: null }))).data

/** Nạp dữ liệu (thư viện, giới hạn, danh mục INCI, phụ lục EU) và phân tích một danh sách dòng INCI. */
export async function loadAnalysis(
  supabase: SupabaseClient,
  lines: ParsedLine[],
  regions: LegalRegion[],
  productType: 'leave_on' | 'rinse_off',
  ph: number | null,
): Promise<{ result: AnalysisResult; ingredients: AnalyzeIngredient[] }> {
  const keys = catalogKeys(lines)
  const [[ingredients, guides, effects], limits, coverage, cat, euLinks, catGuides] = await Promise.all([
    loadShared<AnalyzeIngredient>('ingredients').then(async (all) => {
      // Phần hướng dẫn riêng của gói Pro chỉ đọc cho các chất có trên nhãn, không đọc cả bảng
      const idx = buildIndex(all)
      const ids = [...new Set(lines.flatMap((l) => matchName(idx, l.name) ?? []))]
      const [g, e] = await Promise.all([
        supabase.from('ingredient_guides').select('*').in('ingredient_id', ids),
        supabase.from('ingredient_effect_ranges').select('*').in('ingredient_id', ids),
      ])
      return [all, rowsOf<IngredientGuide>(g), rowsOf<EffectRange>(e)] as const
    }),
    loadShared<AnalyzeLimit>('regulatory_limits'),
    loadShared<Coverage>('preservative_coverage'),
    supabase
      .from('inci_catalog')
      .select('inci_key, inci_name, cas, functions, eu_annex_refs, is_fragrance_allergen, popularity_rank')
      .in('inci_key', keys),
    supabase.from('inci_catalog_eu_links').select('inci_key, annex, ref').in('inci_key', keys),
    supabase.from('inci_catalog_guides').select('*').in('inci_key', keys),
  ])
  const links = rowsOf<{ inci_key: string; annex: string; ref: string }>(euLinks)
  const refs = [...new Set(links.map((l) => l.ref))]
  const entries = refs.length ? rowsOf<EuRule>(await supabase.from('inci_eu_annex_entries').select('*').in('ref', refs)) : []
  const catalog = rowsOf<CatalogEntry>(cat).map((c) => ({
    ...c,
    eu: links
      .filter((l) => l.inci_key === c.inci_key)
      .flatMap((l) => entries.filter((e) => e.annex === l.annex && e.ref === l.ref))
      .map((e) => ({ ...e, max_pct: e.max_pct === null ? null : Number(e.max_pct) })),
  }))
  const result = analyzeFormula({
    lines,
    ingredients,
    limits: limits.map((l) => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
    guides,
    effects,
    coverage,
    regions,
    productType,
    ph,
    catalog,
    catalogGuides: rowsOf<CatalogGuide>(catGuides),
  })
  return { result, ingredients }
}
