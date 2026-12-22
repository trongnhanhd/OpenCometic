import { unstable_cache } from 'next/cache'
import type { LabData, LabIngredient, LabLimit } from './lab'
import type { HlbInfo, HlbKind } from './hlb'
import { createPublicClient } from './supabase/server'

const num = (x: unknown) => (x == null ? null : Number(x))
/** Dòng ingredient_hlb thành HlbInfo */
export function toHlbInfo(h: { hlb: unknown; required_hlb: unknown; kind: unknown; partition_k: unknown; source_url: unknown; note_vi: unknown }): HlbInfo {
  return { hlb: num(h.hlb), required_hlb: num(h.required_hlb), kind: h.kind as HlbKind, partition_k: num(h.partition_k), source_url: (h.source_url as string) ?? null, note: (h.note_vi as string) ?? null }
}

/**
 * Dữ liệu cho phòng pha chế và gợi ý nguyên liệu: đặc tính, trọng số theo loại da, nguyên liệu đã duyệt, giới hạn EU.
 * Toàn bộ là dữ liệu công khai, giống nhau với mọi người xem, nên lưu đệm chung 5 phút.
 */
export async function loadLabData(): Promise<LabData> {
  try {
    return await cachedLabData()
  } catch (e) {
    // Trang vẫn mở được, chỉ thiếu phần chấm điểm
    console.error(e)
    return { traits: [], weights: {}, concernTraits: {}, ingredients: [], limits: [], hlb: {} }
  }
}
const cachedLabData = unstable_cache(readLabData, ['lab-data'], { revalidate: 300, tags: ['ingredients'] })

async function readLabData(): Promise<LabData> {
  const supabase = createPublicClient()
  const [traits, weights, concernTraits, ingTraits, ings, limits, hlb] = await Promise.all([
    supabase.from('skin_traits').select('code, name_vi, ref_pct, rinse_off_full'),
    supabase.from('skin_trait_weights').select('trait, skin_type, weight'),
    supabase.from('skin_concern_traits').select('concern, trait'),
    supabase.from('ingredient_skin_traits').select('ingredient_id, traits, full_pct, comedogenic'),
    supabase.from('ingredients').select('id, name_vi, name_en, inci_name, functions, allergens, is_vegan, phase_hint, typical_use_min, typical_use_max').eq('status', 'approved'),
    supabase.from('regulatory_limits').select('ingredient_id, product_type, max_pct, acid_factor, ref').eq('jurisdiction', 'EU'),
    supabase.from('ingredient_hlb').select('ingredient_id, hlb, required_hlb, kind, partition_k, source_url, note_vi'),
  ])
  // Báo lỗi thay vì trả danh sách rỗng, để không lưu đệm kết quả thiếu
  const failed = [traits, weights, concernTraits, ingTraits, ings, limits, hlb].find((r) => r.error)
  if (failed?.error) throw new Error(`Không đọc được dữ liệu phòng pha chế: ${failed.error.message}`)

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
    hlb: Object.fromEntries((hlb.data ?? []).map((h) => [h.ingredient_id as string, toHlbInfo(h)])),
  }
}
