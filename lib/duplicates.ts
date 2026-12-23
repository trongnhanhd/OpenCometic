/** Công thức trùng do CSDL tìm (hàm recipe_duplicates / recipe_duplicates_all) */
export type Duplicate = {
  id: string; slug: string; title_vi: string; status: string; author_name: string | null
  same_name: boolean; match_pct: number; blocks: boolean
}

/** Từ mức này coi là cùng thành phần, khớp với CSDL */
export const SAME_FORMULA_PCT = 80

export function duplicateReason(d: Pick<Duplicate, 'same_name' | 'match_pct'>): string {
  const formula = d.match_pct >= SAME_FORMULA_PCT ? `giống ${d.match_pct}% thành phần` : null
  if (d.same_name) return formula ? `cùng tên, ${formula}` : 'cùng tên'
  return formula ?? 'gần giống'
}
