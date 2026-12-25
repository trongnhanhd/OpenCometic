import type { SupabaseClient } from '@supabase/supabase-js'
import { starterRows, templateBySlug } from './formula-templates'
import { LEVEL_KEY, type MadeQuote, type MadeSource } from './made'

/** Công thức cần làm viết thành tham số của made_quote() và create_made_order(). Tỷ lệ của mẫu Pro chỉ đi từ máy chủ tới CSDL. */
export function madeArgs(s: MadeSource) {
  const none = { p_recipe_id: null, p_formula: null, p_type: null, p_title: null, p_level: null }
  if ('recipeId' in s) return { ...none, p_recipe_id: s.recipeId }
  if ('formula' in s) return { ...none, p_formula: s.formula, p_type: s.type }
  const t = templateBySlug(s.template)
  return { ...none, p_formula: t && !t.notRecommended ? starterRows(t) : [], p_type: t?.productType ?? null, p_title: t?.name ?? null, p_level: t ? LEVEL_KEY[t.level] : null }
}

export async function loadMadeQuote(db: SupabaseClient, source: MadeSource): Promise<{ quote: MadeQuote | null; error: string | null }> {
  const { data, error } = await db.rpc('made_quote', madeArgs(source))
  return { quote: (data as MadeQuote | null) ?? null, error: error?.message ?? null }
}
