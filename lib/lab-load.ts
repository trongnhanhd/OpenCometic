import type { LabData, LabIngredient, LabLimit } from './lab'
import type { HlbInfo, HlbKind } from './hlb'
import { loadApproved } from './approved-ingredients'
import { GENTLE_FORMULAS } from './gentle-formulas'
import { gentleRows } from './gentle-list'
import { loadLibraryStats } from './library-load'
import { readAll } from './read-all'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'

const num = (x: unknown) => (x == null ? null : Number(x))
/** Dòng ingredient_hlb thành HlbInfo */
export function toHlbInfo(h: { hlb: unknown; required_hlb: unknown; kind: unknown; partition_k: unknown; source_url: unknown; note_vi: unknown }): HlbInfo {
  return { hlb: num(h.hlb), required_hlb: num(h.required_hlb), kind: h.kind as HlbKind, partition_k: num(h.partition_k), source_url: (h.source_url as string) ?? null, note: (h.note_vi as string) ?? null }
}

/**
 * Dữ liệu cho phòng pha chế và gợi ý nguyên liệu: đặc tính, trọng số theo loại da, nguyên liệu đã duyệt, giới hạn EU.
 * Toàn bộ là dữ liệu công khai, giống nhau với mọi người xem, nên lưu đệm chung 1 giờ (sửa nguyên liệu thì đọc lại ngay nhờ refreshTag).
 */
export async function loadLabData(): Promise<LabData> {
  try {
    const [base, ings, { used }] = await Promise.all([cachedLabBase(), loadApproved(), loadLibraryStats()])
    if (ings.error) throw ings.error
    const { ingTraits, ...rest } = base
    const uses = new Map(used.map((u) => [u.ingredient_id, u.recipe_count]))
    return {
      ...rest,
      ingredients: ings.data.map((i): LabIngredient => {
        const t = ingTraits[i.id]
        return {
          id: i.id,
          name_vi: i.name_vi,
          name_en: i.name_en,
          inci: i.inci_name,
          functions: i.functions ?? [],
          allergens: i.allergens ?? [],
          is_vegan: i.is_vegan !== false,
          phase_hint: i.phase_hint,
          typical_min: num(i.typical_use_min),
          typical_max: num(i.typical_use_max),
          traits: t ? t.traits : null,
          full_pct: t?.full_pct ?? null,
          comedogenic: t?.comedogenic ?? 0,
          ...((i.comedogenic_rating ?? 0) >= 3 && i.comedogenic_basis !== 'estimate' && { clog: Number(i.comedogenic_rating) }),
          ...((i.irritation_risk ?? 0) >= 4 && { harsh: true }),
          ...(uses.has(i.id) && { used: uses.get(i.id) }),
        }
      }),
    }
  } catch (e) {
    // Trang vẫn mở được, chỉ thiếu phần chấm điểm
    console.error(e)
    return { traits: [], weights: {}, concernTraits: {}, ingredients: [], limits: [], hlb: {} }
  }
}

/** Chỉ những nguyên liệu có trong công thức dịu nhẹ, đủ để thư viện ở trang chủ lọc và chấm hợp da: nhẹ hơn cả thư viện nhiều lần, vì trang chủ đọc ở mỗi lượt xem */
const cachedGentle = sharedCache(async (): Promise<LabData> => {
  const { traits, weights, concernTraits, ingredients } = await loadLabData()
  if (!ingredients.length) throw new Error('Chưa đọc được nguyên liệu') // lỗi thì không được lưu đệm
  const ids = new Set(GENTLE_FORMULAS.flatMap(gentleRows).map((r) => r.id))
  return { traits, weights, concernTraits, limits: [], ingredients: ingredients.filter((i) => ids.has(i.id)) }
}, ['gentle-library'], { revalidate: 3600, tags: ['ingredients'] })

export async function loadGentleLab(): Promise<LabData> {
  try {
    return await cachedGentle()
  } catch (e) {
    // Thư viện vẫn mở được, chỉ thiếu điểm hợp da của bản dịu nhẹ
    console.error(e)
    return { traits: [], weights: {}, concernTraits: {}, ingredients: [], limits: [] }
  }
}

type IngTraits = { ingredient_id: string; traits: string[] | null; full_pct: number | null; comedogenic: number | null }
type LabBase = Omit<LabData, 'ingredients'> & { ingTraits: Record<string, { traits: string[]; full_pct: number | null; comedogenic: number }> }

// Danh sách nguyên liệu lưu đệm riêng (loadApproved) vì mỗi mục đệm tối đa 2 MB
const cachedLabBase = sharedCache(readLabBase, ['lab-base'], { revalidate: 3600, tags: ['ingredients'] })

async function readLabBase(): Promise<LabBase> {
  const supabase = createPublicClient()
  const [traits, weights, concernTraits, ingTraits, limits, hlb] = await Promise.all([
    supabase.from('skin_traits').select('code, name_vi, ref_pct, rinse_off_full'),
    supabase.from('skin_trait_weights').select('trait, skin_type, weight'),
    supabase.from('skin_concern_traits').select('concern, trait'),
    readAll<IngTraits>((a, b) => supabase.from('ingredient_skin_traits').select('ingredient_id, traits, full_pct, comedogenic').order('ingredient_id').range(a, b)),
    readAll<LabLimit>((a, b) => supabase.from('regulatory_limits').select('ingredient_id, product_type, max_pct, acid_factor, ref').eq('jurisdiction', 'EU').order('id').range(a, b)),
    supabase.from('ingredient_hlb').select('ingredient_id, hlb, required_hlb, kind, partition_k, source_url, note_vi'),
  ])
  // Báo lỗi thay vì trả danh sách rỗng, để không lưu đệm kết quả thiếu
  const failed = [traits, weights, concernTraits, ingTraits, limits, hlb].find((r) => r.error)
  if (failed) throw new Error(`Không đọc được dữ liệu phòng pha chế: ${(failed.error as { message?: string }).message}`)

  const w: LabData['weights'] = {}
  for (const x of weights.data ?? []) (w[x.trait as string] ??= {})[x.skin_type as string] = Number(x.weight)
  const ct: LabData['concernTraits'] = {}
  for (const x of concernTraits.data ?? []) (ct[x.concern as string] ??= []).push(x.trait as string)

  return {
    traits: (traits.data ?? []).map((t) => ({ code: t.code, name_vi: t.name_vi, ref_pct: Number(t.ref_pct), rinse_off_full: !!t.rinse_off_full })),
    weights: w,
    concernTraits: ct,
    ingTraits: Object.fromEntries(ingTraits.data.map((t) => [t.ingredient_id, { traits: t.traits ?? [], full_pct: num(t.full_pct), comedogenic: num(t.comedogenic) ?? 0 }])),
    limits: limits.data.map((l): LabLimit => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
    hlb: Object.fromEntries((hlb.data ?? []).map((h) => [h.ingredient_id as string, toHlbInfo(h)])),
  }
}
