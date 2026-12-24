/**
 * Nghiên cứu hồ sơ da: hoạt chất theo vấn đề da và khung công thức gợi ý.
 *
 * Dữ liệu biên tập từ tài liệu tổng quan và giới hạn pháp lý (EU 1223/2009 và các bản sửa đổi, MFDS Hàn Quốc),
 * chỉ dùng nguyên liệu có trong thư viện OpenCosmetic để khung công thức mở được trong trình soạn.
 * Mức bằng chứng: "strong" có nhiều thử nghiệm lâm sàng có đối chứng; "moderate" có thử nghiệm nhỏ hoặc
 * dữ liệu nhà cung cấp nhất quán; "emerging" chủ yếu dữ liệu in vitro, kinh nghiệm pha chế.
 * Đây là thông tin tham khảo để tự làm mỹ phẩm, không phải chẩn đoán hay điều trị bệnh da.
 */

export type Evidence = 'strong' | 'moderate' | 'emerging'
/** water: pha nước (đun được) · cool: pha nguội · oil: pha dầu · solvent: hoà trong dung môi trước · none: không đưa vào khung */
export type ActivePhase = 'water' | 'cool' | 'oil' | 'solvent' | 'none'

export type Active = {
  id: string
  name: string
  inci: string
  min: number
  max: number
  phMin?: number
  phMax?: number
  evidence: Evidence
  how: string
  caution?: string
  /** 0 dịu, 1 có thể châm chích ở da nhạy cảm, 2 dễ kích ứng */
  irritancy: 0 | 1 | 2
  pregnancy?: 'avoid' | 'caution'
  minAge?: number
  /** Làm khô da: thận trọng với da khô */
  drying?: boolean
  /** Có hương / tinh dầu */
  scented?: boolean
  phase: ActivePhase
  limit?: string
}

export const ACTIVES: Record<string, Active> = {
  ing_niacinamide: {
    id: 'ing_niacinamide', name: 'Niacinamide (vitamin B3)', inci: 'Niacinamide', min: 2, max: 5, phMin: 4.5, phMax: 7, evidence: 'strong',
    how: 'Giảm tiết dầu, làm mờ thâm, củng cố hàng rào da; 4–5% cho thâm và lỗ chân lông, 2% đã giảm dầu.',
    caution: 'Trên 5% dễ gây đỏ, châm chích ở da nhạy cảm.', irritancy: 0, phase: 'water',
  },
  ing_salicylic_acid: {
    id: 'ing_salicylic_acid', name: 'Axit salicylic (BHA)', inci: 'Salicylic Acid', min: 0.5, max: 2, phMin: 3.5, phMax: 4.5, evidence: 'strong',
    how: 'Tan trong dầu, làm sạch sâu lỗ chân lông, giảm mụn đầu đen và mụn viêm nhẹ.',
    caution: 'Gây khô, bong nhẹ; dùng cách ngày lúc đầu. Không dùng cho trẻ dưới 3 tuổi.',
    irritancy: 1, pregnancy: 'caution', drying: true, phase: 'solvent',
    limit: 'EU (Phụ lục III/98): tối đa 2% sản phẩm lưu trên da, 3% dầu gội, 0,5% sữa dưỡng thể.',
  },
  ing_gluconolactone: {
    id: 'ing_gluconolactone', name: 'Gluconolactone (PHA)', inci: 'Gluconolactone', min: 2, max: 8, phMin: 3.5, phMax: 5, evidence: 'moderate',
    how: 'Tẩy da chết dịu hơn AHA, đồng thời hút ẩm; hợp da nhạy cảm cần làm mịn bề mặt.', irritancy: 0, phase: 'cool',
  },
  ing_lactic_acid: {
    id: 'ing_lactic_acid', name: 'Axit lactic (AHA)', inci: 'Lactic Acid', min: 3, max: 8, phMin: 3.5, phMax: 4.5, evidence: 'strong',
    how: 'Tẩy tế bào chết, làm sáng và mịn da, tăng ẩm; dịu hơn axit glycolic.',
    caution: 'Tăng nhạy cảm với nắng: bắt buộc chống nắng ban ngày.', irritancy: 1, phase: 'cool',
    limit: 'Khuyến nghị CIR: tối đa 10%, pH thành phẩm từ 3,5.',
  },
  ing_alpha_arbutin: {
    id: 'ing_alpha_arbutin', name: 'Alpha-arbutin', inci: 'Alpha-Arbutin', min: 1, max: 2, phMin: 4.5, phMax: 6.5, evidence: 'moderate',
    how: 'Ức chế tyrosinase, làm mờ thâm và nám; ổn định hơn arbutin thường.', irritancy: 0, phase: 'cool',
    limit: 'EU (Phụ lục III/377): tối đa 2% kem mặt, 0,5% sữa dưỡng thể.',
  },
  ing_ascorbic_acid: {
    id: 'ing_ascorbic_acid', name: 'Vitamin C (axit ascorbic)', inci: 'Ascorbic Acid', min: 10, max: 15, phMin: 3, phMax: 3.5, evidence: 'strong',
    how: 'Chống oxy hoá, kích thích collagen, làm sáng; chỉ hiệu quả ở pH dưới 3,5.',
    caution: 'Rất kém bền trong nước: pha lượng nhỏ, dùng trong 2–4 tuần, bảo quản lạnh. Dễ châm chích.',
    irritancy: 2, phase: 'none',
  },
  ing_retinol: {
    id: 'ing_retinol', name: 'Retinol (vitamin A)', inci: 'Retinol', min: 0.05, max: 0.3, evidence: 'strong',
    how: 'Giảm nếp nhăn, làm đều màu và mịn da; bắt đầu 0,05–0,1%, dùng buổi tối.',
    caution: 'Gây khô, bong, đỏ giai đoạn đầu; cần bao bì kín sáng, có chất chống oxy hoá.',
    irritancy: 2, pregnancy: 'avoid', minAge: 18, drying: true, phase: 'oil',
    limit: 'EU (sửa đổi 2024/996): tối đa 0,3% (tính theo retinol) sản phẩm mặt và tay, 0,05% sữa dưỡng thể.',
  },
  ing_adenosine: {
    id: 'ing_adenosine', name: 'Adenosine', inci: 'Adenosine', min: 0.04, max: 0.1, evidence: 'moderate',
    how: 'Hoạt chất cải thiện nếp nhăn được MFDS Hàn Quốc công nhận ở 0,04%.', irritancy: 0, phase: 'water',
  },
  ing_sodium_hyaluronate: {
    id: 'ing_sodium_hyaluronate', name: 'Natri hyaluronat', inci: 'Sodium Hyaluronate', min: 0.1, max: 0.5, evidence: 'moderate',
    how: 'Giữ nước trên bề mặt da, làm căng mướt.', irritancy: 0, phase: 'water',
  },
  ing_glycerin: {
    id: 'ing_glycerin', name: 'Glycerin', inci: 'Glycerin', min: 3, max: 8, evidence: 'strong',
    how: 'Chất hút ẩm được nghiên cứu nhiều nhất, cải thiện độ ẩm và hàng rào da.', irritancy: 0, phase: 'water',
  },
  ing_sodium_pca: {
    id: 'ing_sodium_pca', name: 'Natri PCA', inci: 'Sodium PCA', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Thành phần của yếu tố giữ ẩm tự nhiên (NMF).', irritancy: 0, phase: 'water',
  },
  ing_urea: {
    id: 'ing_urea', name: 'Urê', inci: 'Urea', min: 2, max: 10, phMin: 5, phMax: 7, evidence: 'strong',
    how: '2–5% dưỡng ẩm, 5–10% làm mềm da sần, dày sừng; hỗ trợ da cơ địa khô.',
    caution: 'Phân huỷ khi đun: cho vào pha nguội; có thể châm chích trên da nứt.', irritancy: 0, phase: 'cool',
  },
  ing_betaine: {
    id: 'ing_betaine', name: 'Betaine', inci: 'Betaine', min: 1, max: 4, evidence: 'moderate',
    how: 'Hút ẩm, giảm kích ứng do chất tẩy rửa.', irritancy: 0, phase: 'water',
  },
  ing_panthenol: {
    id: 'ing_panthenol', name: 'Panthenol (B5)', inci: 'Panthenol', min: 1, max: 5, evidence: 'moderate',
    how: 'Làm dịu, giảm đỏ, hỗ trợ phục hồi hàng rào da.', irritancy: 0, phase: 'cool',
  },
  ing_allantoin: {
    id: 'ing_allantoin', name: 'Allantoin', inci: 'Allantoin', min: 0.1, max: 0.5, evidence: 'moderate',
    how: 'Làm dịu, làm mềm da.', caution: 'Tan kém: hoà trong pha nước ấm, không quá 0,5%.', irritancy: 0, phase: 'water',
  },
  ing_centella: {
    id: 'ing_centella', name: 'Chiết xuất rau má', inci: 'Centella Asiatica Extract', min: 0.2, max: 1, evidence: 'moderate',
    how: 'Làm dịu, hỗ trợ phục hồi da kích ứng và sau mụn.', irritancy: 0, phase: 'cool',
  },
  ing_aloe: {
    id: 'ing_aloe', name: 'Nước ép lá nha đam', inci: 'Aloe Barbadensis Leaf Juice', min: 5, max: 20, evidence: 'emerging',
    how: 'Làm mát, làm dịu, cấp ẩm nhẹ; thay một phần nước.', irritancy: 0, phase: 'water',
  },
  ing_green_tea: {
    id: 'ing_green_tea', name: 'Chiết xuất trà xanh', inci: 'Camellia Sinensis Leaf Extract', min: 0.5, max: 2, evidence: 'moderate',
    how: 'Polyphenol chống oxy hoá, giảm dầu và đỏ.', irritancy: 0, phase: 'cool',
  },
  ing_tocopherol: {
    id: 'ing_tocopherol', name: 'Vitamin E (tocopherol)', inci: 'Tocopherol', min: 0.3, max: 1, evidence: 'moderate',
    how: 'Chống oxy hoá cho da và cho pha dầu; hiệp đồng với vitamin C.', irritancy: 0, phase: 'oil',
  },
  ing_sunflower: {
    id: 'ing_sunflower', name: 'Dầu hướng dương', inci: 'Helianthus Annuus Seed Oil', min: 3, max: 15, evidence: 'moderate',
    how: 'Giàu axit linoleic, hỗ trợ hàng rào da, hợp da cơ địa khô.', irritancy: 0, phase: 'oil',
  },
  ing_squalane: {
    id: 'ing_squalane', name: 'Squalane', inci: 'Squalane', min: 2, max: 10, evidence: 'moderate',
    how: 'Dầu nhẹ giống bã nhờn, ít gây bít tắc.', irritancy: 0, phase: 'oil',
  },
  ing_shea: {
    id: 'ing_shea', name: 'Bơ hạt mỡ (shea)', inci: 'Butyrospermum Parkii Butter', min: 3, max: 10, evidence: 'moderate',
    how: 'Khoá ẩm, giàu dưỡng cho da khô, nứt nẻ.', irritancy: 0, phase: 'oil',
  },
  ing_kaolin: {
    id: 'ing_kaolin', name: 'Đất sét trắng kaolin', inci: 'Kaolin', min: 10, max: 30, evidence: 'emerging',
    how: 'Hút dầu; dùng làm mặt nạ rửa trôi 1–2 lần mỗi tuần.', irritancy: 0, drying: true, phase: 'none',
  },
  ing_witch_hazel: {
    id: 'ing_witch_hazel', name: 'Nước cây phỉ', inci: 'Hamamelis Virginiana Water', min: 5, max: 20, evidence: 'emerging',
    how: 'Se nhẹ, giảm bóng dầu.', caution: 'Loại có cồn làm khô da.', irritancy: 1, drying: true, phase: 'water',
  },
  ing_tea_tree_oil: {
    id: 'ing_tea_tree_oil', name: 'Tinh dầu tràm trà', inci: 'Melaleuca Alternifolia Leaf Oil', min: 0.5, max: 1, evidence: 'moderate',
    how: 'Kháng khuẩn, giảm mụn viêm nhẹ (thử nghiệm gel 5% so với benzoyl peroxide, tác dụng chậm hơn).',
    caution: 'Chứa chất gây dị ứng hương liệu; oxy hoá thành chất gây mẫn cảm khi để lâu.',
    irritancy: 1, scented: true, phase: 'none',
  },
}

export const EVIDENCE: Record<Evidence, string> = { strong: 'Bằng chứng mạnh', moderate: 'Bằng chứng vừa', emerging: 'Bằng chứng còn ít' }

/** Hoạt chất theo vấn đề da, xếp theo mức ưu tiên khi chọn cho khung công thức. */
export const CONCERN_ACTIVES: Record<string, { intro: string; ids: string[] }> = {
  acne: {
    intro: 'Giảm dầu, thông thoáng lỗ chân lông và làm dịu viêm. Mụn viêm nặng, mụn nang cần bác sĩ da liễu.',
    ids: ['ing_salicylic_acid', 'ing_niacinamide', 'ing_gluconolactone', 'ing_green_tea', 'ing_tea_tree_oil'],
  },
  blackheads: {
    intro: 'Hoạt chất tan trong dầu làm sạch sâu lỗ chân lông; kết hợp mặt nạ đất sét định kỳ.',
    ids: ['ing_salicylic_acid', 'ing_niacinamide', 'ing_gluconolactone', 'ing_kaolin'],
  },
  oiliness: {
    intro: 'Điều tiết bã nhờn và giữ đủ ẩm; da thiếu nước thường tiết dầu nhiều hơn.',
    ids: ['ing_niacinamide', 'ing_green_tea', 'ing_witch_hazel', 'ing_kaolin'],
  },
  pores: {
    intro: 'Lỗ chân lông trông nhỏ hơn khi bớt dầu và bớt tắc nghẽn; không có hoạt chất thu nhỏ vĩnh viễn.',
    ids: ['ing_niacinamide', 'ing_salicylic_acid', 'ing_kaolin'],
  },
  dark_spots: {
    intro: 'Kết hợp hoạt chất ức chế sắc tố với chống nắng hằng ngày; thâm sau mụn mờ trong 6–12 tuần.',
    ids: ['ing_niacinamide', 'ing_alpha_arbutin', 'ing_ascorbic_acid', 'ing_lactic_acid'],
  },
  sun_damage: {
    intro: 'Chống oxy hoá, làm dịu và làm đều màu; chống nắng phổ rộng là bước quan trọng nhất.',
    ids: ['ing_niacinamide', 'ing_green_tea', 'ing_tocopherol', 'ing_ascorbic_acid', 'ing_panthenol'],
  },
  aging: {
    intro: 'Retinoid có bằng chứng mạnh nhất; kết hợp chống oxy hoá, dưỡng ẩm và chống nắng.',
    ids: ['ing_retinol', 'ing_niacinamide', 'ing_adenosine', 'ing_ascorbic_acid', 'ing_sodium_hyaluronate'],
  },
  dehydration: {
    intro: 'Bổ sung chất hút ẩm nhiều kích thước phân tử, khoá lại bằng dầu nhẹ.',
    ids: ['ing_glycerin', 'ing_sodium_hyaluronate', 'ing_urea', 'ing_sodium_pca', 'ing_betaine', 'ing_panthenol'],
  },
  redness: {
    intro: 'Làm dịu, phục hồi hàng rào da; tránh hương liệu, tinh dầu, cồn khô và axit nồng độ cao.',
    ids: ['ing_panthenol', 'ing_centella', 'ing_allantoin', 'ing_green_tea', 'ing_aloe'],
  },
  dullness: {
    intro: 'Tẩy da chết nhẹ và làm sáng giúp da đều màu, bắt sáng hơn.',
    ids: ['ing_gluconolactone', 'ing_lactic_acid', 'ing_niacinamide', 'ing_ascorbic_acid'],
  },
  uneven_texture: {
    intro: 'Làm mềm và tẩy lớp sừng dày; tăng dần nồng độ để da thích nghi.',
    ids: ['ing_gluconolactone', 'ing_lactic_acid', 'ing_urea', 'ing_salicylic_acid'],
  },
  eczema_prone: {
    intro: 'Phục hồi lipid hàng rào, dưỡng ẩm dày, không hương liệu. Đợt viêm cấp cần bác sĩ.',
    ids: ['ing_urea', 'ing_panthenol', 'ing_sunflower', 'ing_shea', 'ing_squalane', 'ing_glycerin'],
  },
  scalp_dandruff: {
    intro: 'Làm bong vảy và giảm dầu ở da đầu; dùng trong dầu gội rửa trôi.',
    ids: ['ing_salicylic_acid', 'ing_panthenol'],
  },
}

export type ProfileInput = {
  skin_type: string
  sensitivity: string
  concerns: string[]
  preferences: string[]
  /** Mã chất cần tránh (AVOID trong lib/labels) */
  avoid_ingredients?: string[]
  allergies: string | null
  pregnant_or_nursing: boolean
  age_group: string | null
  climate_zone: string | null
  sun_exposure: string | null
}

export type PlanItem = { active: Active; concern: string; status: 'ok' | 'caution'; note?: string }
export type Excluded = { active: Active; concern: string; reason: string }
export type ActivePlan = { items: PlanItem[]; excluded: Excluded[] }

const allergyTerms = (s: string | null) =>
  (s ?? '').toLowerCase().split(/[,;\n]+/).map((t) => t.trim()).filter((t) => t.length >= 3)

/** Xét một hoạt chất với hồ sơ: loại bỏ (kèm lý do), thận trọng hoặc phù hợp. */
export function judgeActive(a: Active, p: ProfileInput): { status: 'ok' | 'caution' | 'excluded'; reason?: string } {
  const terms = allergyTerms(p.allergies)
  if (terms.some((t) => a.name.toLowerCase().includes(t) || a.inci.toLowerCase().includes(t)))
    return { status: 'excluded', reason: 'Trùng với dị ứng bạn đã ghi' }
  if (a.pregnancy === 'avoid' && p.pregnant_or_nursing) return { status: 'excluded', reason: 'Không dùng khi mang thai hoặc cho con bú' }
  if (a.minAge && p.age_group === 'under_18') return { status: 'excluded', reason: `Không khuyến nghị dưới ${a.minAge} tuổi khi tự pha` }
  const avoid = p.avoid_ingredients ?? []
  if ((avoid.includes('retinoid') && a.id === 'ing_retinol') || (avoid.includes('exfoliant_acid') && (a.id === 'ing_salicylic_acid' || a.id === 'ing_lactic_acid')))
    return { status: 'excluded', reason: 'Thuộc nhóm chất bạn cần tránh' }
  if (a.scented && (p.preferences.includes('fragrance_free') || p.preferences.includes('essential_oil_free')))
    return { status: 'excluded', reason: 'Có tinh dầu, trái với ưu tiên của bạn' }
  if (a.scented && p.sensitivity === 'high') return { status: 'excluded', reason: 'Tinh dầu dễ gây kích ứng da rất nhạy cảm' }
  if (a.irritancy === 2 && (p.sensitivity === 'high' || p.skin_type === 'sensitive'))
    return { status: 'excluded', reason: 'Dễ kích ứng với da nhạy cảm' }
  const notes: string[] = []
  if (a.irritancy === 2 || (a.irritancy === 1 && p.sensitivity !== 'low')) notes.push('bắt đầu ở nồng độ thấp nhất, thử trên vùng da nhỏ')
  if (a.drying && p.skin_type === 'dry') notes.push('dễ làm khô da khô, dùng cách ngày')
  if (a.pregnancy === 'caution' && p.pregnant_or_nursing) notes.push('mang thai hoặc cho con bú: dùng nồng độ thấp, hỏi bác sĩ nếu dùng diện rộng')
  if (a.irritancy >= 1 && p.age_group === 'under_18') notes.push('dưới 18 tuổi: dùng nồng độ thấp')
  return notes.length ? { status: 'caution', reason: notes.join('; ') } : { status: 'ok' }
}

/** Kế hoạch hoạt chất cho một hồ sơ: mỗi vấn đề da lấy các hoạt chất phù hợp, kèm danh sách bị loại. */
export function planActives(p: ProfileInput): ActivePlan {
  const items: PlanItem[] = []
  const excluded: Excluded[] = []
  const seen = new Set<string>()
  for (const c of p.concerns) {
    const group = CONCERN_ACTIVES[c]
    if (!group) continue
    for (const id of group.ids) {
      const a = ACTIVES[id]
      if (!a || seen.has(id)) continue
      seen.add(id)
      const j = judgeActive(a, p)
      if (j.status === 'excluded') excluded.push({ active: a, concern: c, reason: j.reason! })
      else items.push({ active: a, concern: c, status: j.status, note: j.reason })
    }
  }
  return { items, excluded }
}

// ---------------------------------------------------------------------------
// Khung công thức
// ---------------------------------------------------------------------------
export type Base = 'gel' | 'lotion' | 'cream'
export type SkeletonItem = { id: string; name: string; pct: number | 'qs'; note?: string }
export type SkeletonPhase = { code: string; name: string; items: SkeletonItem[] }
export type Skeleton = {
  base: Base
  baseName: string
  why: string[]
  phases: SkeletonPhase[]
  ph: [number, number]
  actives: string[]
  notes: string[]
}

const BASE_NAME: Record<Base, string> = {
  gel: 'Gel dưỡng không dầu',
  lotion: 'Lotion (nhũ tương mỏng)',
  cream: 'Kem dưỡng giàu dầu',
}

const NAMES: Record<string, string> = {
  ing_aqua: 'Nước cất', ing_xanthan: 'Gôm xanthan', ing_sodium_phytate: 'Natri phytat', ing_propanediol: 'Propanediol',
  ing_olivate_blend: 'Chất nhũ hoá gốc ô liu', ing_cetyl_alcohol: 'Cồn béo cetyl', ing_cetearyl_alcohol: 'Cồn béo cetearyl',
  ing_cct: 'Triglyceride caprylic/capric', ing_coco_caprylate: 'Coco-caprylate/caprate', ing_dimethicone: 'Dimethicone',
  ing_phenoxyethanol: 'Phenoxyethanol', ing_ehg: 'Ethylhexylglycerin', ing_citric_acid: 'Axit citric', ing_sodium_hydroxide: 'Natri hydroxit (dung dịch 10%)',
}
const nameOf = (id: string) => ACTIVES[id]?.name ?? NAMES[id] ?? id

/** Chọn nền theo loại da, khí hậu, tuổi và ưu tiên kết cấu. */
export function chooseBase(p: ProfileInput): { base: Base; why: string[] } {
  let score = 0
  const why: string[] = []
  const add = (n: number, text: string) => { score += n; why.push(text) }
  if (p.skin_type === 'dry') add(2, 'da khô cần nhiều dầu và lớp khoá ẩm')
  if (p.skin_type === 'oily') add(-2, 'da dầu hợp nền không dầu hoặc ít dầu')
  if (p.skin_type === 'combination') add(-1, 'da hỗn hợp nên dùng nền mỏng nhẹ')
  if (p.climate_zone === 'hot_humid') add(-1, 'khí hậu nóng ẩm nên chọn kết cấu nhẹ')
  if (p.climate_zone === 'cold_dry') add(1, 'khí hậu lạnh khô cần dưỡng dày hơn')
  if (p.climate_zone === 'air_conditioned') add(1, 'phòng máy lạnh làm da mất nước nhanh')
  if (p.age_group === '45_59' || p.age_group === '60_plus') add(1, 'da lớn tuổi tiết ít bã nhờn hơn')
  if (p.concerns.includes('eczema_prone')) add(1, 'da cơ địa cần phục hồi lipid')
  if (p.concerns.includes('oiliness') || p.concerns.includes('acne')) add(-1, 'tránh nền giàu dầu khi da nhiều dầu hoặc mụn')
  if (p.preferences.includes('light_texture')) add(-1, 'bạn thích kết cấu mỏng nhẹ')
  if (p.preferences.includes('rich_texture')) add(1, 'bạn thích kết cấu đặc, giàu dưỡng')
  const base: Base = score <= -2 ? 'gel' : score >= 2 ? 'cream' : 'lotion'
  return { base, why }
}

const round2 = (x: number) => Math.round(x * 100) / 100

/** Cặp không đặt chung một sản phẩm: arbutin cùng AHA/BHA có thể giải phóng hydroquinon; retinoid cùng axit dễ kích ứng. */
export const CONFLICTS: [string, string][] = [
  ['ing_alpha_arbutin', 'ing_salicylic_acid'], ['ing_alpha_arbutin', 'ing_lactic_acid'],
  ['ing_retinol', 'ing_salicylic_acid'], ['ing_retinol', 'ing_lactic_acid'], ['ing_retinol', 'ing_gluconolactone'],
  ['ing_salicylic_acid', 'ing_lactic_acid'],
]
/** Vì sao một cặp trong CONFLICTS không nên chung một sản phẩm, và cách xử lý */
export const conflictWhy = (a: string) => (a === 'ing_alpha_arbutin'
  ? 'Arbutin trong môi trường axit tẩy da chết có thể thuỷ phân thành hydroquinon.'
  : 'Cộng dồn hai hoạt chất mạnh làm tăng kích ứng, bong tróc; mỗi chất cần pH riêng.')
export const CONFLICT_FIX = 'Tách thành hai sản phẩm, dùng vào buổi khác nhau.'

/**
 * Xung đột hoạt chất theo hồ sơ da: cặp không nên pha chung (bỏ cặp có chất đã bị loại),
 * chất nên loại và chất cần thận trọng với làn da này. `mine`: có trong nhóm hoạt chất hợp mục tiêu của hồ sơ.
 */
export function skinConflicts(p: ProfileInput) {
  const planned = new Set(planActives(p).items.map((i) => i.active.id))
  const judged = Object.values(ACTIVES).map((a) => ({ a, j: judgeActive(a, p) }))
  const out = new Set(judged.filter((x) => x.j.status === 'excluded').map((x) => x.a.id))
  return {
    pairs: CONFLICTS.filter(([a, b]) => !out.has(a) && !out.has(b))
      .map(([a, b]) => ({ a: ACTIVES[a], b: ACTIVES[b], why: conflictWhy(a), mine: planned.has(a) || planned.has(b) }))
      .sort((x, y) => Number(y.mine) - Number(x.mine)),
    excluded: judged.filter((x) => x.j.status === 'excluded').map((x) => ({ active: x.a, reason: x.j.reason! })),
    caution: judged.filter((x) => x.j.status === 'caution').map((x) => ({ active: x.a, reason: x.j.reason! })),
  }
}

const conflicts = (a: string, b: string) => CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

/**
 * Khung công thức 100 g cho một hồ sơ: nền + tối đa 3 hoạt chất (mỗi vấn đề da một hoạt chất),
 * hệ bảo quản phenoxyethanol/ethylhexylglycerin, pH chung của các hoạt chất. Không có hương liệu.
 * Là điểm bắt đầu để chỉnh trong trình soạn; phải tự kiểm tra độ ổn định và pH thực tế.
 */
export function buildSkeleton(p: ProfileInput): Skeleton {
  const { base, why } = chooseBase(p)
  const notes: string[] = []
  const terms = allergyTerms(p.allergies)
  const allowed = (id: string) => !terms.some((t) => nameOf(id).toLowerCase().includes(t))

  // 1. Chọn hoạt chất: mỗi vấn đề da lấy hoạt chất đầu tiên đưa được vào khung
  const plan = planActives(p)
  const picked: PlanItem[] = []
  for (const c of p.concerns) {
    if (picked.length >= 3) break
    const cand = plan.items.find((i) => CONCERN_ACTIVES[c]?.ids.includes(i.active.id) && i.active.phase !== 'none'
      && i.active.id !== 'ing_glycerin' && !(i.active.phase === 'oil' && base === 'gel')
      && !picked.some((x) => x.active.id === i.active.id || conflicts(x.active.id, i.active.id)))
    if (cand) picked.push(cand)
  }
  for (const i of plan.items) {
    if (i.active.phase === 'oil' && base === 'gel' && p.concerns.some((c) => CONCERN_ACTIVES[c]?.ids[0] === i.active.id))
      notes.push(`${i.active.name} cần nền nhũ tương nên không đưa vào gel; dùng sản phẩm riêng buổi tối.`)
  }
  const sepActs = plan.items.filter((i) => i.active.phase !== 'none' && !picked.some((x) => x.active.id === i.active.id)
    && picked.some((x) => conflicts(x.active.id, i.active.id)) && p.concerns.some((c) => CONCERN_ACTIVES[c]?.ids[0] === i.active.id))
  for (const i of sepActs) notes.push(`${i.active.name} không đặt chung với hoạt chất đã chọn; nếu cần, dùng sản phẩm riêng vào buổi khác.`)
  if (plan.items.some((i) => i.active.id === 'ing_ascorbic_acid'))
    notes.push('Vitamin C dạng axit kém bền trong nước nên không đưa vào khung; nếu dùng, pha serum riêng lượng nhỏ, pH dưới 3,5, dùng hết trong 2–4 tuần.')

  // 2. pH chung; bỏ hoạt chất cuối nếu không giao nhau
  let ph: [number, number] = [5, 6]
  for (;;) {
    const mins = picked.map((i) => i.active.phMin).filter((x): x is number => x != null)
    const maxs = picked.map((i) => i.active.phMax).filter((x): x is number => x != null)
    const lo = mins.length ? Math.max(...mins) : 5
    const hi = maxs.length ? Math.min(...maxs) : 6.5
    if (lo <= hi || picked.length <= 1) {
      ph = [round2(lo), round2(Math.min(hi, lo + 1, 6.5))]
      break
    }
    const dropped = picked.pop()!
    notes.push(`${dropped.active.name} cần pH khác với hoạt chất chính nên tách sang sản phẩm riêng.`)
  }

  // 3. Liều: thận trọng dùng mức thấp, còn lại dùng giữa khoảng
  const dose = (i: PlanItem) => round2(i.status === 'caution' ? i.active.min : (i.active.min + i.active.max) / 2)

  const water: SkeletonItem[] = [{ id: 'ing_aqua', name: nameOf('ing_aqua'), pct: 'qs' }]
  const oil: SkeletonItem[] = []
  const cool: SkeletonItem[] = []
  const solvent: SkeletonItem[] = []
  const has = (id: string) => [...water, ...oil, ...cool, ...solvent].some((x) => x.id === id)
  const put = (arr: SkeletonItem[], id: string, pct: number, note?: string) => { if (allowed(id) && !has(id)) arr.push({ id, name: nameOf(id), pct, note }) }

  put(water, 'ing_glycerin', base === 'cream' ? 4 : 3)
  if (p.concerns.includes('dehydration') || base === 'gel') put(water, 'ing_sodium_hyaluronate', 0.2, 'rắc vào glycerin trước khi cho nước để không vón')
  put(water, 'ing_sodium_phytate', 0.1, 'tạo phức kim loại, hỗ trợ bảo quản')
  if (base === 'gel') put(water, 'ing_xanthan', 0.5, 'phân tán trong glycerin, khuấy đến khi trong')

  for (const i of picked) {
    const a = i.active
    if (a.phase === 'solvent') {
      const solv = Math.max(3, round2(dose(i) * 4))
      put(solvent, 'ing_propanediol', solv, 'hoà tan axit salicylic, đun ấm 40–50 °C')
      put(solvent, a.id, dose(i))
    } else if (a.phase === 'oil') put(cool, a.id, dose(i), 'tan trong dầu: cho vào khi nhũ tương đã nguội dưới 40 °C; đựng chai tối, kín khí')
    else if (a.phase === 'water') put(water, a.id, dose(i))
    else put(cool, a.id, dose(i))
  }

  if (base !== 'gel') {
    const rich = base === 'cream'
    put(oil, 'ing_olivate_blend', rich ? 5 : 4, 'nhũ hoá, đun 75 °C')
    put(oil, rich ? 'ing_cetearyl_alcohol' : 'ing_cetyl_alcohol', rich ? 2 : 1, 'làm đặc, ổn định')
    const oily = p.skin_type === 'oily' || p.skin_type === 'combination' || p.concerns.includes('acne')
    if (rich) {
      if (!p.preferences.includes('no_nut_oils')) put(oil, 'ing_shea', 5)
      put(oil, 'ing_sunflower', p.preferences.includes('no_nut_oils') ? 8 : 5)
      put(oil, 'ing_squalane', 4)
      put(oil, 'ing_cct', 3)
    } else if (oily) {
      put(oil, 'ing_squalane', 3)
      put(oil, 'ing_coco_caprylate', 4)
    } else {
      put(oil, 'ing_squalane', 3)
      put(oil, 'ing_sunflower', 3)
      put(oil, 'ing_cct', 3)
    }
    put(oil, 'ing_tocopherol', 0.3, 'chống ôi pha dầu')
    if (rich || p.concerns.includes('eczema_prone')) put(cool, 'ing_dimethicone', 1, 'lớp khoá ẩm mỏng')
  }
  if ((p.sensitivity !== 'low' || p.concerns.includes('redness')) && !has('ing_panthenol')) put(cool, 'ing_panthenol', 1, 'làm dịu')
  put(cool, 'ing_phenoxyethanol', 0.9, 'bảo quản phổ rộng, pH 3–8')
  put(cool, 'ing_ehg', 0.1, 'tăng hiệu quả bảo quản')

  const acidic = ph[1] < 5
  const phTxt = ph[0] === ph[1] ? `${ph[0]}`.replace('.', ',') : `${ph[0]}–${ph[1]}`.replace(/\./g, ',')
  const adj: SkeletonItem = acidic
    ? { id: 'ing_sodium_hydroxide', name: nameOf('ing_sodium_hydroxide'), pct: 'qs', note: `nhỏ từng giọt tới pH ${phTxt}` }
    : { id: 'ing_citric_acid', name: nameOf('ing_citric_acid'), pct: 'qs', note: `chỉnh pH về ${phTxt}` }

  const phases: SkeletonPhase[] = [
    { code: 'A', name: base === 'gel' ? 'Pha nước' : 'Pha nước (đun 75 °C)', items: water },
  ]
  if (oil.length) phases.push({ code: 'B', name: 'Pha dầu (đun 75 °C, đổ vào pha A, đánh nhũ hoá)', items: oil })
  if (solvent.length) phases.push({ code: '', name: 'Pha dung môi (hoà tan trước, cho vào pha nguội)', items: solvent })
  phases.push({ code: '', name: 'Pha nguội (dưới 40 °C)', items: [...cool, adj] })
  phases.forEach((x, k) => { x.code = 'ABCD'[k] })

  const fixed = phases.flatMap((x) => x.items).reduce((s, x) => s + (typeof x.pct === 'number' ? x.pct : 0), 0)
  water[0].note = `vừa đủ 100 g (khoảng ${String(round2(100 - fixed)).replace(".", ",")} g)`

  if (p.sun_exposure === 'high' || picked.some((i) => ['ing_retinol', 'ing_lactic_acid', 'ing_salicylic_acid'].includes(i.active.id)))
    notes.push('Dùng kem chống nắng phổ rộng SPF 30+ ban ngày. Không tự pha kem chống nắng: không đo được chỉ số SPF tại nhà.')
  if (p.climate_zone === 'hot_humid') notes.push('Khí hậu nóng ẩm: bảo quản nơi mát, dùng hết trong 3 tháng, chai bơm hoặc tuýp.')
  notes.push('Không thêm hương liệu. Đo pH thực tế sau khi pha và để theo dõi 2–4 tuần (tách lớp, đổi màu, mùi) trước khi dùng thường xuyên.')

  return { base, baseName: BASE_NAME[base], why, phases, ph, actives: picked.map((i) => i.active.id), notes }
}
