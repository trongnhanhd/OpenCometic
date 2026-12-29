/**
 * Kiểm thử gợi ý công thức ở Phòng pha chế, chạy thẳng bằng Node:
 *   node scripts/check-formula-suggest.mts
 */
import { suggestFormulas, type SuggestSource } from '../lib/formula-suggest.ts'
import type { LabData, LabIngredient } from '../lib/lab.ts'
import type { ProfileInput } from '../lib/skin-research.ts'

let failed = 0
const ok = (good: boolean, msg: string, got?: unknown) => {
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: ${JSON.stringify(got)}`)
}
const ing = (id: string, functions: string[], traits: string[], phase = 'water', extra: Partial<LabIngredient> = {}): LabIngredient =>
  ({ id, name_vi: id, name_en: null, inci: id, functions, allergens: [], is_vegan: true, phase_hint: phase, typical_min: 0, typical_max: 100, traits, full_pct: null, comedogenic: 0, ...extra })
const weight = { dry: 10, oily: 10, combination: 10, normal: 10, sensitive: 5 }
const data: LabData = {
  traits: [{ code: 'humectant', name_vi: 'Hút ẩm', ref_pct: 5, rinse_off_full: false }, { code: 'sebum_control', name_vi: 'Kiểm soát dầu', ref_pct: 4, rinse_off_full: false }] as LabData['traits'],
  weights: { humectant: weight, sebum_control: { ...weight, oily: 20, dry: -5 } },
  concernTraits: { acne: ['sebum_control'] },
  ingredients: [
    ing('ing_aqua', ['solvent'], []), ing('ing_glycerin', ['humectant'], ['humectant']), ing('ing_niacinamide', ['active'], ['sebum_control']),
    ing('ing_phenoxyethanol', ['preservative'], [], 'cool_down'), ing('huong', ['fragrance'], ['fragrance'], 'cool_down'),
  ],
  limits: [],
}
const base = [{ id: 'ing_aqua', pct: 92.1 }, { id: 'ing_glycerin', pct: 3 }, { id: 'ing_phenoxyethanol', pct: 0.9 }]
const niacin = [...base, { id: 'ing_niacinamide', pct: 4 }]
const src = (name: string, rows: SuggestSource['rows'], o: Partial<SuggestSource> = {}): SuggestSource => ({ kind: 'open', name, href: `/${name}`, cats: ['face_care'], pt: 'leave_on', ph: 5.5, rows, pro: false, ...o })
const water = (rows: SuggestSource['rows']) => rows.map((r) => (r.id === 'ing_aqua' ? { ...r, pct: 100 - rows.reduce((s, x) => s + (x.id === 'ing_aqua' ? 0 : x.pct), 0) } : r))
const sources = [
  src('nen', water(base)), src('niacin', water(niacin)),
  src('huong', water([...base, { id: 'huong', pct: 1 }])),
  src('khong-bao-quan', water(base).map((r) => (r.id === 'ing_phenoxyethanol' ? { id: 'ing_glycerin', pct: 0.9 } : r))),
  src('thieu-chat', [...water(base), { id: 'khong_co', pct: 1 }]),
  src('rua', water(base), { pt: 'rinse_off' }), src('than', water(base), { cats: ['body_care'] }),
  ...[1, 2, 3].map((n) => src(`pro-${n}`, water(niacin), { kind: 'pro', pro: true })),
]
const profile: ProfileInput = { skin_type: 'oily', sensitivity: 'low', concerns: ['acne'], preferences: ['fragrance_free'], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
const run = (o: Partial<Parameters<typeof suggestFormulas>[1]> = {}) => suggestFormulas(sources, { data, profile, pt: 'leave_on', category: 'face_care', isPro: false, ...o })
const names = (r: ReturnType<typeof run>) => r.map((x) => x.name)

console.log('Gợi ý công thức')
const free = run()
ok(names(free).indexOf('niacin') < names(free).indexOf('nen') && names(free).includes('nen'), 'công thức hỗ trợ đúng vấn đề da đứng trước', names(free))
ok(free.find((x) => x.name === 'niacin')?.helps[0] === 'acne', 'ghi vấn đề da được hỗ trợ')
ok(!names(free).some((n) => ['huong', 'khong-bao-quan', 'thieu-chat', 'rua', 'than'].includes(n)), 'bỏ công thức trái hồ sơ, có cảnh báo nặng, thiếu chất hoặc khác nhóm', names(free))
const lock = free.filter((x) => x.kind === 'pro')
ok(lock.length === 2 && lock.every((x) => x.rows === null && x.ph === null), 'chưa có gói Pro: tối đa hai công thức Pro, không kèm tỷ lệ và pH', lock)
ok(!JSON.stringify(lock).includes('ing_'), 'không lộ nguyên liệu nào của công thức Pro')
const pro = run({ isPro: true })
ok(pro[0].kind === 'pro' && pro.every((x) => x.rows?.length), 'thành viên Pro: công thức Pro đứng trước và dùng được ngay', names(pro))
ok(run({ category: 'hair_care' }).length === 0, 'nhóm chưa có công thức thì để trống')

if (failed) { console.error(`\n${failed} kiểm thử không đạt`); process.exit(1) }
console.log('\nTất cả đạt')
