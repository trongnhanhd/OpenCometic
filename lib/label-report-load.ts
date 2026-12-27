import type { SupabaseClient } from '@supabase/supabase-js'
import { CLAIM_RULE_SELECT, type ClaimRule } from './claims'
import type { LabIngredient } from './lab'
import { loadLabData } from './lab-load'
import { SAMPLES } from './label-sample'
import { buildView, type LabelView, type ProductKind } from './label-view'
import type { LegalRegion } from './legal'
import type { OptItem } from './optimize'
import { sharedCache } from './shared-cache'
import type { SimilarRecipe } from './similar-recipes'
import { createPublicClient } from './supabase/server'

export type LabelInput = { text: string; productType: ProductKind; ph: number | null; kv: string; claim: string }
/** Toàn bộ báo cáo của một nhãn, dạng JSON để lưu đệm được */
export type LabelData = { view: LabelView; regions: LegalRegion[]; similar: SimilarRecipe[]; catalog: Omit<OptItem, 'pct'>[] }

const catalogRow = (i: LabIngredient) => ({ id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_min: i.typical_min, typical_max: i.typical_max })

/** Đọc dữ liệu và dựng báo cáo theo quyền của `db`: gói Pro thấy thêm hướng dẫn dùng và công thức Pro tương tự. */
export async function readLabel(db: SupabaseClient, { text, productType, ph, kv, claim }: LabelInput): Promise<LabelData> {
  const [regionRes, ruleRes, lab] = await Promise.all([
    db.from('legal_regions').select('*').eq('code', kv),
    db.from('claim_rules').select(CLAIM_RULE_SELECT).eq('active', true).order('position'),
    loadLabData(),
  ])
  const failed = regionRes.error ?? ruleRes.error
  if (failed) throw new Error(`Không đọc được quy định để phân tích nhãn: ${failed.message}`)
  const regions = regionRes.data as LegalRegion[]
  const rules = (ruleRes.data as ClaimRule[]).map((r) => ({ ...r, min_pct: r.min_pct === null ? null : Number(r.min_pct) }))
  const view = await buildView(db, lab, { text, productType, ph, regions, claim, rules })

  // Lỗi ở đây thì chỉ ẩn khung công thức tương tự, phần phân tích vẫn hiện
  const { data: similar, error } = view.keyIds.length
    ? await db.rpc('match_similar_recipes', { p_ingredient_ids: view.keyIds, p_product_type: productType })
    : { data: [], error: null }
  if (error) console.error(error)
  return { view, regions, similar: (similar ?? []) as SimilarRecipe[], catalog: lab.ingredients.map(catalogRow) }
}

/**
 * Báo cáo nhãn mẫu cho khách và gói Miễn phí: ai xem cũng như nhau nên lưu đệm một giờ. Hết hạn thì vẫn trả bản cũ ngay rồi đọc lại ở phía sau,
 * vì vậy cố ý không gắn nhãn 'ingredients' (sửa một nguyên liệu sẽ bắt người xem kế tiếp phải chờ). lib/warm-caches.ts đọc sẵn sau mỗi lần cập nhật trang.
 */
export const loadSampleLabel = sharedCache(async (key: string): Promise<LabelData> => {
  const s = SAMPLES.find((x) => x.key === key)
  if (!s) throw new Error(`Không có nhãn mẫu ${key}`)
  const data = await readLabel(createPublicClient(), { text: s.text, productType: s.productType, ph: null, kv: 'VN', claim: s.claim })
  // loadLabData đọc lỗi thì trả danh sách rỗng: không lưu báo cáo thiếu điểm da
  if (!data.catalog.length) throw new Error('Chưa đọc được dữ liệu phòng pha chế cho nhãn mẫu')
  return data
}, ['label-sample'], { revalidate: 3600 })
