/**
 * Kiểm thử chỉ số hợp da chạy trên trình duyệt (Phòng pha chế) và ba màu của huy hiệu, chạy thẳng bằng Node:
 *   node scripts/check-live-skin-match.mts
 */
import type { LabData, LabIngredient, Merged } from '../lib/lab.ts'
import { calculateLiveFormulaSkinMatch, nameInSentence } from '../lib/live-skin-match.ts'
import { matchTier } from '../lib/skin.ts'
import type { ProfileInput } from '../lib/skin-research.ts'

let failed = 0
const ok = (cond: boolean, name: string) => { console.log(`${cond ? '  đạt' : '  LỖI'}  ${name}`); if (!cond) failed++ }

const ing = (id: string, name_vi: string, over: Partial<LabIngredient> = {}): LabIngredient => ({
  id, name_vi, name_en: null, inci: name_vi, functions: [], allergens: [], is_vegan: true, phase_hint: null, typical_min: null, typical_max: null,
  traits: [], full_pct: null, comedogenic: 0, ...over,
})
const water = ing('ing_aqua', 'Nước cất', { functions: ['solvent'] })
const coconut = ing('ing_coconut', 'Dầu dừa', { functions: ['emollient'], comedogenic: 4, clog: 4 })
const niacin = ing('ing_niacinamide', 'Niacinamide (vitamin B3)', { traits: ['oil_control'] })
const lavender = ing('ing_lavender', 'Tinh dầu oải hương', { traits: ['essential_oil'], allergens: ['fragrance'] })
const clay = ing('ing_kaolin', 'Đất sét trắng kaolin', { traits: ['absorb'] })
const data: LabData = {
  traits: [
    { code: 'oil_control', name_vi: 'Kiểm soát dầu', ref_pct: 4, rinse_off_full: false }, { code: 'essential_oil', name_vi: 'Tinh dầu', ref_pct: 1, rinse_off_full: false },
    { code: 'absorb', name_vi: 'Hút dầu (đất sét)', ref_pct: 10, rinse_off_full: true },
  ],
  weights: { oil_control: { oily: 25, dry: -2 }, essential_oil: { sensitive: -15 }, absorb: { dry: -20, oily: 10 } },
  concernTraits: { acne: ['oil_control'] }, ingredients: [], limits: [],
}
const me = (over: Partial<ProfileInput> = {}): ProfileInput => ({
  skin_type: 'oily', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null, ...over,
})
const f = (...x: [LabIngredient, number][]): Merged[] => x.map(([i, pct]) => ({ ing: i, pct }))
const run = (items: Merged[], p = me(), category = 'face_care') => calculateLiveFormulaSkinMatch(items, p, { data, category })

console.log('Điểm chạy theo tỷ lệ')
const at = (pct: number) => run(f([water, 96 - pct], [niacin, 4], [coconut, pct]))
const s = [0.5, 2, 5, 10].map((x) => at(x).score!)
ok(s.every((x, i) => !i || x < s[i - 1]), `tăng dầu dừa thì điểm giảm dần (${s.join(', ')})`)
ok(at(0.5).tier === 'high' && at(10).tier === 'mid', 'đổi màu theo điểm')
ok(at(10).warning === 'Chứa dầu dừa (4/5), dễ gây bít tắc', 'cảnh báo nêu tên chất')
const tip = at(10).tip!
ok(tip.id === 'ing_coconut' && tip.to < 10 && tip.score >= 80, `gợi ý giảm còn ${tip.to}% để lên ${tip.score}%`)
ok(at(tip.to).score === tip.score && at(tip.to + 0.5).score! < 80, 'làm theo gợi ý thì đúng điểm đó, và không bắt giảm quá mức cần')
ok(at(0.5).tip === null, 'đã hợp thì không gợi ý')
ok(run(f([water, 100])).tip === null && run([]).score === null, 'không có gì để giảm, công thức trống')

console.log('Cảnh báo theo làn da')
const oil = f([water, 98], [lavender, 2])
const avoid = run(oil, me({ avoid_ingredients: ['essential_oil'] }))
ok(avoid.tier === 'low' && avoid.score! <= 40 && avoid.warning!.includes('tinh dầu') && avoid.tip === null, 'có chất cần tránh: đỏ, tối đa 40, không gợi ý giảm bớt')
ok(run(oil).warning === null, 'da dầu không tránh gì: không nhắc tinh dầu')
ok(run(oil, me({ skin_type: 'sensitive' })).warning === 'Chứa tinh dầu oải hương, lưu ý cho da nhạy cảm', 'da nhạy cảm: nhắc tinh dầu')
ok(run(f([water, 80], [clay, 20]), me({ skin_type: 'dry' })).warning === 'Bị trừ điểm vì hút dầu (đất sét)', 'dưới 50 điểm luôn có lý do')
ok(run(oil, me(), 'hair_care').score === null && run(oil, me(), 'hair_care').tier === null, 'sản phẩm tóc không chấm điểm')
ok(run(oil, me({ avoid_ingredients: ['essential_oil'] }), 'hair_care').tier === 'low', 'sản phẩm tóc có chất cần tránh vẫn báo đỏ')
ok(nameInSentence('Dầu dừa') === 'dầu dừa' && nameInSentence('Axit salicylic (BHA)') === 'axit salicylic' && nameInSentence('CI 77891') === 'CI 77891', 'tên giữa câu như trong SQL')

console.log('Màu huy hiệu')
ok(matchTier({ score: 80, warning: null }) === 'high' && matchTier({ score: 79, warning: null }) === 'mid' && matchTier({ score: 50, warning: null }) === 'mid' && matchTier({ score: 49, warning: null }) === 'low', 'mốc 80 và 50')
ok(matchTier({ score: null, warning: 'Chứa lanolin, bạn đang tránh lanolin' }) === 'low' && matchTier({ score: null, warning: 'Chưa đối chiếu được tên chất bạn tự ghi' }) === null, 'không có điểm: chỉ đỏ khi có chất cần tránh')

console.log(failed ? `\n${failed} kiểm thử lỗi` : '\nTất cả đạt')
process.exit(failed ? 1 : 0)
