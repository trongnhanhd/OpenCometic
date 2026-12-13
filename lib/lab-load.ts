import type { SupabaseClient } from '@supabase/supabase-js'
import type { LabData, LabIngredient, LabLimit } from './lab'

/** Dữ liệu cho phòng pha chế và gợi ý nguyên liệu: đặc tính, trọng số theo loại da, nguyên liệu đã duyệt, giới hạn EU */
export async function loadLabData(supabase: SupabaseClient): Promise<LabData> {
  const [traits, weights, concernTraits, ingTraits, ings, limits] = await Promise.all([
    supabase.from('skin_traits').select('code, name_vi, ref_pct, rinse_off_full'),
    supabase.from('skin_trait_weights').select('trait, skin_type, weight'),
    supabase.from('skin_concern_traits').select('concern, trait'),
    supabase.from('ingredient_skin_traits').select('ingredient_id, traits, full_pct, comedogenic'),
    supabase.from('ingredients').select('id, name_vi, name_en, inci_name, functions, allergens, is_vegan, phase_hint, typical_use_min, typical_use_max').eq('status', 'approved'),
    supabase.from('regulatory_limits').select('ingredient_id, product_type, max_pct, acid_factor, ref').eq('jurisdiction', 'EU'),
  ])

  const tmap = new Map((ingTraits.data ?? []).map((t) => [t.ingredient_id as string, t]))
  const w: LabData['weights'] = {}
  for (const x of weights.data ?? []) (w[x.trait as string] ??= {})[x.skin_type as string] = Number(x.weight)
  const ct: LabData['concernTraits'] = {}
  for (const x of concernTraits.data ?? []) (ct[x.concern as string] ??= []).push(x.trait as string)

  return {
    traits: (traits.data ?? []).map((t) => ({ code: t.code, name_vi: t.name_vi, ref_pct: Number(t.ref_pct), rinse_off_full: !!t.rinse_off_full })),
    weights: w,
    concernTraits: ct,
    ingredients: (ings.data ?? []).map((i): LabIngredient => {
      const t = tmap.get(i.id)
      return {
        id: i.id,
        name_vi: i.name_vi,
        name_en: i.name_en,
        inci: i.inci_name,
        functions: i.functions ?? [],
        allergens: i.allergens ?? [],
        is_vegan: i.is_vegan !== false,
        phase_hint: i.phase_hint,
        typical_min: i.typical_use_min == null ? null : Number(i.typical_use_min),
        typical_max: i.typical_use_max == null ? null : Number(i.typical_use_max),
        traits: t ? ((t.traits as string[]) ?? []) : null,
        full_pct: t?.full_pct == null ? null : Number(t.full_pct),
        comedogenic: t?.comedogenic == null ? 0 : Number(t.comedogenic),
      }
    }),
    limits: (limits.data ?? []).map((l): LabLimit => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
  }
}
