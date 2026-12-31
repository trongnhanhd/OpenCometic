/**
 * Kiểm thử nút Gợi ý công thức của Phòng pha chế (lib/formula-grow.ts): node scripts/check-formula-grow.mts
 * Dạng sản phẩm, hoạt chất, mùi hương và cách dùng phải theo hồ sơ da; công thức dựng ra phải đủ 100%, đủ bảo quản, không còn lỗi nặng.
 */
import { readFileSync } from 'node:fs'
import type { DesignData, Germ, LegalLimit } from '../lib/design.ts'
import { ESSENTIAL_OILS } from '../lib/essential-oils.ts'
import { develop, growFormula, skinDefaults, type GrowInput, type Grown, type Kind } from '../lib/formula-grow.ts'
import type { LabData } from '../lib/lab.ts'
import { createFixer } from '../lib/lab-fix.ts'
import { legalRules } from '../lib/lab-warnings.ts'
import { ACTIVES, judgeActive, type ProfileInput } from '../lib/skin-research.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}${got === undefined ? '' : `: được ${JSON.stringify(got)}`}`)
}

type Seed = {
  ingredients: { id: string; name_vi: string; name_en: string | null; inci_name: string; functions: string[]; allergens: string[]; is_vegan: boolean; phase_hint: string | null; typical_use_pct: { min: number; max: number } | null }[]
  regulatory_limits: { ingredient_id: string; jurisdiction: string; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; ref: string | null }[]
}
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as Seed
// Đặc tính da chỉ có trong CSDL: lấy vài dòng đủ để điểm hợp da và vấn đề da có tác dụng
const TRAITS: Record<string, string[]> = {
  ing_niacinamide: ['barrier_repair', 'oil_control', 'brightening'], ing_panthenol: ['barrier_repair', 'soothing', 'humectant'], ing_ectoin: ['humectant', 'soothing', 'barrier_repair'],
  ing_salicylic_acid: ['exfoliant_acid', 'acne_active'], ing_lactic_acid: ['exfoliant_acid', 'humectant'], ing_retinol: ['retinoid', 'anti_aging'], ing_rose_water: ['soothing'],
  ing_centella: ['soothing'], ing_beta_glucan: ['humectant', 'soothing'], ing_zinc_pca: ['oil_control'], ing_shea: ['rich_emollient', 'barrier_repair'],
}
const eo = new Set(ESSENTIAL_OILS.map((e) => e.id))
const trait = (code: string) => ({ code, name_vi: code, ref_pct: code === 'humectant' ? 5 : 2, rinse_off_full: false })
const data: LabData = {
  hlb: {},
  traits: ['humectant', 'light_emollient', 'rich_emollient', 'barrier_repair', 'soothing', 'oil_control', 'acne_active', 'exfoliant_acid', 'retinoid', 'anti_aging', 'brightening', 'antioxidant', 'fragrance', 'essential_oil'].map(trait),
  weights: {
    humectant: { dry: 10, oily: 4, combination: 6, normal: 6, sensitive: 5 }, barrier_repair: { dry: 8, oily: 3, combination: 5, normal: 4, sensitive: 9 }, soothing: { dry: 4, oily: 4, combination: 4, normal: 3, sensitive: 10 },
    oil_control: { dry: -4, oily: 10, combination: 7, normal: 1, sensitive: 0 }, rich_emollient: { dry: 12, oily: -10, combination: -4, normal: 3, sensitive: 2 }, light_emollient: { dry: 6, oily: 3, combination: 5, normal: 6, sensitive: 4 },
    exfoliant_acid: { dry: -5, oily: 5, combination: 3, normal: 0, sensitive: -12 }, retinoid: { dry: -6, sensitive: -14 }, essential_oil: { dry: -3, oily: -1, combination: -2, normal: -2, sensitive: -12 },
  },
  concernTraits: { acne: ['acne_active', 'oil_control'], dehydration: ['humectant'], redness: ['soothing'], aging: ['anti_aging', 'retinoid'], dark_spots: ['brightening'] },
  limits: seed.regulatory_limits.filter((l) => l.jurisdiction === 'EU').map(({ ingredient_id, product_type, max_pct, acid_factor, ref }) => ({ ingredient_id, product_type, max_pct, acid_factor, ref })) as LabData['limits'],
  ingredients: seed.ingredients.map((i) => ({
    id: i.id, name_vi: i.name_vi, name_en: i.name_en, inci: i.inci_name, functions: i.functions, allergens: i.allergens ?? [], is_vegan: i.is_vegan !== false, phase_hint: i.phase_hint,
    typical_min: i.typical_use_pct?.min ?? null, typical_max: i.typical_use_pct?.max ?? null, traits: TRAITS[i.id] ?? (eo.has(i.id) ? ['essential_oil'] : null), full_pct: null, comedogenic: ['ing_coconut', 'ing_cocoa_butter'].includes(i.id) ? 4 : 0,
  })),
}
const both: Germ[] = ['bacteria', 'fungi']
const rules = legalRules({
  extra: {},
  limits: seed.regulatory_limits.map((l) => ({ id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: l.max_pct, factor: l.acid_factor, ref: l.ref })),
  areas: [{ code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' }, { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' }],
  covers: { ing_phenoxyethanol: both, ing_sodium_benzoate: both, ing_potassium_sorbate: ['fungi'] },
} satisfies DesignData, ['VN', 'EU'])
const fn = new Map(seed.ingredients.map((i) => [i.id, i.functions]))

const SKIN: ProfileInput = { skin_type: 'normal', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
const grow = (skin: Partial<ProfileInput>, o: Partial<GrowInput> = {}): Grown => {
  const it = growFormula({ profile: { ...SKIN, ...skin }, data, rules, within: null, variant: 0, seed: 'a', ...o })
  let r = it.next()
  while (!r.done) r = it.next()
  return r.value
}
const has = (g: Grown, f: string) => g.rows.some((r) => fn.get(r.id)?.includes(f))
const ids = (g: Grown) => g.rows.map((r) => r.id)
const kind = (pt: Kind['pt'], category: string, airborne = false): Kind => ({ pt, category, airborne })

console.log('Loại sản phẩm suy ra từ hồ sơ da')
{
  const d = skinDefaults({ ...SKIN, skin_type: 'dry', sensitivity: 'medium', concerns: ['dehydration'] }, data)
  ok(d.pt === 'leave_on' && d.category === 'face_care' && !d.airborne && d.ph === 5.5, 'da khô, thiếu nước: lưu trên da mặt, pH 5,5', d)
  const h = skinDefaults({ ...SKIN, concerns: ['scalp_dandruff'] }, data)
  ok(h.pt === 'rinse_off' && h.category === 'hair_care', 'chỉ có gàu, ngứa da đầu: dầu gội', h)
  const g = grow({ skin_type: 'dry', concerns: ['dehydration'] })
  const s = skinDefaults({ ...SKIN, skin_type: 'dry', concerns: ['dehydration'] }, data)
  ok(g.pt === s.pt && g.category === s.category && g.ph === s.ph, 'ba ô chọn điền sẵn khớp với công thức dựng ra', [g.pt, g.category, g.ph, s])
}

console.log('Dạng, hoạt chất, mùi hương, cách dùng theo làn da')
{
  const dry = grow({ skin_type: 'dry', concerns: ['dehydration'] }), oily = grow({ skin_type: 'oily', concerns: ['acne'] })
  ok(['kem', 'kem-giau', 'lotion'].includes(dry.form.id) && ['gel', 'nuoc', 'serum', 'gel-kem'].includes(oily.form.id), 'da khô ra kem, da dầu mụn ra dạng nhẹ', [dry.form.id, oily.form.id])
  ok(dry.form.why.length > 0 && !dry.form.why.some((x) => x.includes('bạn chọn')), 'nói được vì sao chọn dạng này', dry.form.why)
  ok(dry.actives.length > 0 && !dry.random && dry.actives[0].why === 'Vấn đề da: thiếu nước, căng khô', 'hoạt chất gắn với vấn đề da', dry.actives)
  ok(dry.usage.length === 5 && dry.usage.every((u) => u.text), 'có đủ năm dòng cách dùng', dry.usage)
  const acid = grow({ skin_type: 'normal', concerns: ['uneven_texture'] })
  ok(/Buổi tối, bắt đầu [23] lần/.test(acid.usage[0].text) && acid.usage.some((u) => u.text.includes('chống nắng từ SPF 30')), 'có axit tẩy da chết: dùng tối, tăng dần, chống nắng ban ngày', [acid.actives, acid.usage])
}
{
  const eoIn = (g: Grown) => ids(g).some((id) => eo.has(id))
  ok(eoIn(grow({ skin_type: 'normal', concerns: ['dehydration'] })), 'da ít kích ứng: có tinh dầu liều thấp')
  const quiet: [string, Partial<ProfileInput>][] = [['không hương liệu', { preferences: ['fragrance_free'] }], ['tránh hương liệu', { avoid_ingredients: ['fragrance'] }], ['da rất dễ kích ứng', { sensitivity: 'high' }], ['ửng đỏ', { concerns: ['redness'] }], ['đang mang thai', { pregnant_or_nursing: true }]]
  for (const [name, p] of quiet) { const g = grow(p); ok(!g.scent && !eoIn(g) && !!g.scentWhy, `${name}: để không mùi và nói lý do`, g.scent) }
  const mild = grow({ sensitivity: 'medium', skin_type: 'dry', concerns: ['dehydration'] })
  ok(!eoIn(mild) && (!mild.scent || /nước cất/i.test(mild.scent.name)), 'thỉnh thoảng kích ứng: chỉ lấy mùi từ nước cất hoa', mild.scent)
}

console.log('Hồ sơ chưa ghi vấn đề da: bốc ngẫu nhiên trong nhóm điểm cao')
{
  const g = grow({}), again = grow({}), other = Array.from({ length: 6 }, (_, k) => grow({}, { seed: `s${k}` }).actives.map((a) => a.id).join())
  ok(g.random && g.actives.length > 0 && /ngẫu nhiên/.test(g.actives[0].why), 'có hoạt chất và nói rõ là chọn ngẫu nhiên', g.actives)
  ok(JSON.stringify(g.rows) === JSON.stringify(again.rows), 'cùng mầm thì cùng công thức')
  ok(new Set(other).size > 1, 'mầm khác thì ra chất khác', other)
  ok(g.actives.every((a) => (ACTIVES[a.id]?.irritancy ?? 0) === 0), 'chỉ bốc chất dịu', g.actives.map((a) => a.id))
  const p = { skin_type: 'dry', concerns: ['dehydration', 'aging'] }
  const v = Array.from({ length: 5 }, (_, k) => ids(grow(p, { variant: k, seed: `v${k}` })).join())
  ok(new Set(v).size >= 3, 'Gợi ý công thức khác thì đổi nguyên liệu', new Set(v).size)
}

console.log('Người dùng tự chọn loại sản phẩm thì ở trong loại ấy')
{
  const cases: [Kind, string[]][] = [
    [kind('rinse_off', 'face_care'), ['rua-troi', 'dau-tay-trang']], [kind('rinse_off', 'hair_care'), ['rua-troi']], [kind('leave_on', 'lip_care'), ['sap']],
    [kind('leave_on', 'body_care'), ['lotion', 'kem', 'kem-giau', 'gel-kem', 'gel', 'dau', 'bo']], [kind('leave_on', 'face_care', true), ['nuoc']],
  ]
  for (const [within, forms] of cases) {
    const g = grow({ skin_type: 'dry', concerns: ['dehydration'] }, { within })
    ok(forms.includes(g.form.id) && g.pt === within.pt && g.category === within.category && g.airborne === within.airborne, `${within.category}, ${within.pt}${within.airborne ? ', dạng xịt' : ''}: ${g.form.name}`, [g.form.id, g.pt, g.category])
  }
  const wash = grow({ skin_type: 'dry' }, { form: 'rua-troi' })
  ok(wash.pt === 'rinse_off' && has(wash, 'surfactant'), 'đổi dạng sang gel rửa mặt: loại sản phẩm đổi theo, có chất làm sạch', wash.pt)
}

console.log('Đánh giá lại và sửa từng vòng')
{
  const p = { ...SKIN, skin_type: 'dry', concerns: ['dehydration'] }
  const bad = { rows: [{ id: 'ing_aqua', pct: 70 }, { id: 'ing_glycerin', pct: 15 }, { id: 'ing_sunflower', pct: 15 }], ph: 5.5, ...kind('leave_on', 'face_care'), profile: p, data, rules }
  const it = develop(bad, { variant: 0, seed: 'a' })
  const rounds = []
  let r = it.next()
  while (!r.done) { rounds.push(r.value); r = it.next() }
  const end = r.value, kept = (f: string) => end.rows.some((x) => fn.get(x.id)?.includes(f))
  ok(rounds.length >= 2 && rounds.length <= 8, 'bảng thiếu bảo quản và nhũ hoá: sửa qua nhiều vòng rồi dừng', rounds.map((x) => x.did))
  ok(kept('preservative') && kept('emulsifier') && !end.left.some((w) => w.severity === 'critical' || w.severity === 'serious'), 'cuối cùng có đủ bảo quản, nhũ hoá, không còn lỗi nặng', end.left.map((w) => w.key))
  ok(rounds.every((x) => x.did && !/undefined|null|NaN/.test(x.did)), 'vòng nào cũng nói đã sửa gì')
}

console.log('Mọi làn da, mọi loại sản phẩm')
{
  const wrong: string[] = []
  let n = 0
  const kinds = [null, kind('rinse_off', 'face_care'), kind('leave_on', 'body_care'), kind('leave_on', 'lip_care'), kind('leave_on', 'hair_care'), kind('rinse_off', 'hair_care')]
  for (const skin_type of ['dry', 'oily', 'combination', 'normal', 'sensitive'])
    for (const concerns of [[], ['acne', 'dark_spots'], ['aging', 'redness']])
      for (const within of kinds) {
        const k = n++
        const profile: ProfileInput = { ...SKIN, skin_type, concerns, sensitivity: ['low', 'medium', 'high'][k % 3], pregnant_or_nursing: k % 4 === 0, preferences: k % 5 === 0 ? ['vegan', 'no_nut_oils'] : [], allergies: k % 7 === 0 ? 'xanthan' : null }
        const g = grow(profile, { within, variant: k % 3, seed: `m${k}` })
        const tag = `${skin_type}/${concerns.join('+')}/${within ? `${within.pt} ${within.category}` : 'tự chọn'}/${k % 3}`
        const bad = (what: string) => wrong.push(`${tag}: ${what}`)
        const sum = g.rows.reduce((s, r) => s + r.pct, 0)
        if (Math.abs(sum - 100) > 0.002 || g.rows.some((r) => !(r.pct > 0))) bad(`tổng ${sum}`)
        if (new Set(ids(g)).size !== g.rows.length) bad('trùng dòng')
        if (ids(g).includes('ing_aqua') && !has(g, 'preservative')) bad('thiếu bảo quản')
        if (g.actives.some((a) => ACTIVES[a.id] && judgeActive(ACTIVES[a.id], profile).status === 'excluded')) bad('hoạt chất bị loại với hồ sơ')
        if (profile.allergies && ids(g).some((id) => id.includes('xanthan'))) bad('có chất dị ứng')
        if (profile.preferences.includes('vegan') && g.rows.some((r) => !seed.ingredients.find((i) => i.id === r.id)!.is_vegan)) bad('có chất không thuần chay')
        const f = createFixer({ rows: g.rows, ph: g.ph, pt: g.pt, category: g.category, airborne: g.airborne, profile, data, rules })
        const heavy = [...f.warnings, ...f.tech].filter((w) => !w.advice && (w.severity === 'critical' || w.severity === 'serious'))
        if (heavy.length) bad(heavy.map((w) => w.key).join())
      }
  ok(!wrong.length, `${n} hồ sơ và loại sản phẩm: đủ 100%, đủ bảo quản, đúng dị ứng và ưu tiên, không còn lỗi nặng`, wrong.slice(0, 5))
}

console.log(failed ? `\n${failed} phép kiểm sai` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
