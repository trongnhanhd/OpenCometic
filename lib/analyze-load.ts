import type { SupabaseClient } from '@supabase/supabase-js'
import type { LegalRegion } from './legal'
import {
  analyzeFormula,
  catalogKeys,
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

/** Nạp dữ liệu (thư viện, giới hạn, danh mục INCI, phụ lục EU) và phân tích một danh sách dòng INCI. */
export async function loadAnalysis(
  supabase: SupabaseClient,
  lines: ParsedLine[],
  regions: LegalRegion[],
  productType: 'leave_on' | 'rinse_off',
  ph: number | null,
): Promise<{ result: AnalysisResult; ingredients: AnalyzeIngredient[] }> {
  const keys = catalogKeys(lines)
  const [ings, lims, guides, effects, cov, cat, euLinks, catGuides] = await Promise.all([
    // Thư viện và hướng dẫn có hơn 1000 dòng: phải đọc theo trang, nếu không chất ở cuối bảng bị bỏ sót
    readAll((a, b) =>
      supabase
        .from('ingredients')
        .select('id, name_vi, name_en, inci_name, is_blend, functions, phase_hint, typical_use_min, typical_use_max, allergens, synonyms, is_one_percent_marker')
        .eq('status', 'approved')
        .order('id')
        .range(a, b),
    ),
    readAll((a, b) =>
      supabase
        .from('regulatory_limits')
        .select('ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, note')
        .order('id')
        .range(a, b),
    ),
    readAll((a, b) => supabase.from('ingredient_guides').select('*').order('ingredient_id').range(a, b)),
    readAll((a, b) => supabase.from('ingredient_effect_ranges').select('*').order('id').range(a, b)),
    supabase.from('preservative_coverage').select('*'),
    supabase
      .from('inci_catalog')
      .select('inci_key, inci_name, cas, functions, eu_annex_refs, is_fragrance_allergen, popularity_rank')
      .in('inci_key', keys),
    supabase.from('inci_catalog_eu_links').select('inci_key, annex, ref').in('inci_key', keys),
    supabase.from('inci_catalog_guides').select('*').in('inci_key', keys),
  ])
  const [links, catRows] = [euLinks.data ?? [], (cat.data ?? []) as CatalogEntry[]]
  const refs = [...new Set(links.map((l) => l.ref))]
  const entries = refs.length ? (((await supabase.from('inci_eu_annex_entries').select('*').in('ref', refs)).data ?? []) as EuRule[]) : []
  const catalog = catRows.map((c) => ({
    ...c,
    eu: links
      .filter((l) => l.inci_key === c.inci_key)
      .flatMap((l) => entries.filter((e) => e.annex === l.annex && e.ref === l.ref))
      .map((e) => ({ ...e, max_pct: e.max_pct === null ? null : Number(e.max_pct) })),
  }))
  const ingredients = ings.data as AnalyzeIngredient[]
  const result = analyzeFormula({
    lines,
    ingredients,
    limits: (lims.data as AnalyzeLimit[]).map((l) => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
    guides: guides.data as IngredientGuide[],
    effects: effects.data as EffectRange[],
    coverage: (cov.data ?? []) as Coverage[],
    regions,
    productType,
    ph,
    catalog,
    catalogGuides: (catGuides.data ?? []) as CatalogGuide[],
  })
  return { result, ingredients }
}
