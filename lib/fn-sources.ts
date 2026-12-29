/** Tài liệu gợi ý theo chức năng của nguyên liệu, lấy từ kho nguồn của các bài nguyên liệu (ARTICLE_SOURCES) */
import { ARTICLE_SOURCES } from './ingredient-articles.ts'
import { fnLabel } from './ingredients.ts'

type Key = keyof typeof ARTICLE_SOURCES
export const FN_SOURCES: Record<string, Key[]> = {
  active: ['overview', 'bioactive'],
  antioxidant: ['bioactive', 'vitE'],
  exfoliant: ['aha', 'pha'],
  humectant: ['moisturizer'],
  emollient: ['oils', 'emollient'],
  butter: ['butters'],
  wax: ['waxSafety'],
  conditioning: ['hair'],
  botanical_extract: ['botanicalAging', 'naturalPigment'],
  brightening: ['pigment', 'melasma'],
  soothing: ['moisturizer'],
  skin_protecting: ['barrier'],
  antidandruff: ['dandruff'],
  deodorant: ['deodorant'],
  cooling: ['mentholReview'],
  astringent: ['hamamelis'],
  emulsifier: ['emulsifier'],
  co_emulsifier: ['emulsifier'],
  emulsion_stabiliser: ['emulsifier'],
  surfactant: ['surfactant', 'cleansing'],
  foam_booster: ['surfactant'],
  thickener: ['gel'],
  film_former: ['gel'],
  solvent: ['vehicle', 'excipient'],
  solubiliser: ['vehicle'],
  preservative: ['preservative'],
  preservative_booster: ['preservative'],
  antimicrobial: ['preservative'],
  fragrance: ['fragrance'],
  absorbent: ['clay'],
}

export function fnSources(functions: string[]): { fn: string; title: string; url: string }[] {
  const seen = new Set<string>()
  return functions.flatMap((f) => (FN_SOURCES[f] ?? []).flatMap((k) => {
    const [title, url] = ARTICLE_SOURCES[k]
    if (seen.has(url)) return []
    seen.add(url)
    return [{ fn: fnLabel(f), title, url }]
  })).slice(0, 6)
}
