import type { SupabaseClient } from '@supabase/supabase-js'

export type Helpful = { counts: Map<string, number>; mine: Set<string> }

/** Số bình chọn "hữu ích" cho các nhận xét, và những nhận xét người xem đã bình chọn. */
export async function loadHelpful(supabase: SupabaseClient, type: 'rating' | 'ingredient_review', ids: string[], userId: string | null): Promise<Helpful> {
  if (ids.length === 0) return { counts: new Map(), mine: new Set() }
  const [{ data: counts }, { data: mine }] = await Promise.all([
    supabase.rpc('helpful_counts', { p_type: type, p_ids: ids }),
    userId
      ? supabase.from('review_votes').select('entity_id').eq('entity_type', type).in('entity_id', ids)
      : Promise.resolve({ data: [] as { entity_id: string }[] }),
  ])
  return {
    counts: new Map(((counts ?? []) as { entity_id: string; votes: number }[]).map((c) => [c.entity_id, c.votes])),
    mine: new Set(((mine ?? []) as { entity_id: string }[]).map((m) => m.entity_id)),
  }
}
