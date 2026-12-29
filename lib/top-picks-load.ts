import type { SupabaseClient } from '@supabase/supabase-js'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { loadFeedbackInsight } from './feedback-insight'
import { judgeRow } from './ingredient-match'
import { loadLabData } from './lab-load'
import { CONCERN, SKIN_TYPE, label } from './labels'
import { rankIngredients } from './skin-rank'
import { hourSeed, pickTop, type Scored } from './top-picks'

export type TopPicks = { top: Scored[]; pool: number; /** chấm cho làn da nào */ who: string }

/**
 * Chấm các chất `ids` cho hồ sơ da mặc định của người xem (chưa có thì da thường) kèm nhu cầu đang tìm, cùng cách với trang Nguyên liệu hợp da.
 * Lỗi thì trả null: danh sách vẫn hiện theo thứ tự thường.
 */
export async function loadTopPicks(supabase: SupabaseClient, o: { fn: string; concern: string | null; ids: string[]; signedIn: boolean; isPremium: boolean; /** điểm bằng chứng: có thì xếp theo điểm này, điểm hợp da chỉ để loại chất không hợp */ evidence?: ReadonlyMap<string, number> }): Promise<TopPicks | null> {
  if (!o.ids.length) return null
  try {
    const [lab, prof] = await Promise.all([
      loadLabData(),
      o.signedIn ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }).limit(1) : null,
    ])
    const saved = ((prof?.data ?? []) as SkinProfile[])[0] ?? null
    const base = saved ?? { skin_type: 'normal', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
    const added = o.concern && !base.concerns.includes(o.concern) ? o.concern : null
    const p = added ? { ...base, concerns: [...base.concerns, added] } : base
    const [rows, fb] = await Promise.all([
      rankIngredients(supabase, p, { ids: o.ids, limit: 500 }),
      saved && o.isPremium ? loadFeedbackInsight(supabase, saved.id, lab.ingredients, lab.traits) : null,
    ])
    if (!rows) return null
    const ings = new Map(lab.ingredients.map((i) => [i.id, i]))
    const signals = fb ? new Map(fb.ingredients.map((x) => [x.id, x])) : undefined
    const scored = rows.flatMap((r) => {
      const ing = ings.get(r.ingredient_id)
      const m = ing && judgeRow(r, ing, p, signals)
      return m && !m.flagged && m.tier !== 'avoid' ? [{ id: r.ingredient_id, score: o.evidence?.get(r.ingredient_id) ?? m.score }] : []
    })
    const who = `${saved ? `hồ sơ “${saved.name}”` : label(SKIN_TYPE, p.skin_type).toLowerCase()}${added ? ` có nhu cầu “${label(CONCERN, added).toLowerCase()}”` : ''}`
    return { ...pickTop(scored, hourSeed(o.fn)), who }
  } catch (e) {
    console.error(e)
    return null
  }
}
