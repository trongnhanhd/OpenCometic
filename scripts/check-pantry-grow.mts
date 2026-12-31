/**
 * Kiểm thử gợi ý sản phẩm từ tủ nguyên liệu (lib/pantry-grow.ts): node scripts/check-pantry-grow.mts
 * Chỉ dùng chất trong tủ và nước cất, đủ 100%, đủ bảo quản, đúng dị ứng; thiếu chất tạo khung thì nói rõ thiếu gì.
 */
import { readFileSync } from 'node:fs'
import type { DesignData, Germ, LegalLimit } from '../lib/design.ts'
import { ESSENTIAL_OILS } from '../lib/essential-oils.ts'
import { decodeRows, type LabData } from '../lib/lab.ts'
import { createFixer } from '../lib/lab-fix.ts'
import { legalRules } from '../lib/lab-warnings.ts'
import { pantryIdeas, type PantryIdeas } from '../lib/pantry-grow.ts'
import type { ProfileInput } from '../lib/skin-research.ts'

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

const SKIN: ProfileInput = { skin_type: 'dry', sensitivity: 'low', concerns: ['dehydration'], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
const ideas = (names: string, skin: Partial<ProfileInput> = {}, g: Record<string, number> = {}): PantryIdeas =>
  pantryIdeas({ profile: { ...SKIN, ...skin }, data, rules, stock: names.split(' ').filter(Boolean).map((n) => ({ id: `ing_${n}`, g: g[n] ?? null })) })
const ids = (x: PantryIdeas) => x.products.flatMap((p) => p.rows.map((r) => r.id))
const brief = (x: PantryIdeas) => x.products.map((p) => [p.name, p.score, p.rows.map((r) => `${r.id.slice(4)} ${r.pct}`).join(', '), p.notes])

const FULL = 'glycerin xanthan olivate_blend cetearyl_alcohol jojoba squalane sunflower shea phenoxyethanol ehg tocopherol panthenol niacinamide citric_acid sodium_citrate coco_glucoside capb sodium_benzoate potassium_sorbate lavender_oil betaine sodium_phytate'
const WATERY = 'glycerin xanthan phenoxyethanol ehg niacinamide panthenol'

console.log('Tủ đủ đồ')
{
  const t = Date.now(), x = ideas(FULL)
  console.log(`    ${Date.now() - t} ms`)
  ok(x.products.length === 3 && new Set(x.products.map((p) => p.form)).size === 3, 'ba sản phẩm khác dạng', brief(x))
  ok(x.products.every((p) => p.usage.length === 5 && p.maxG === null), 'có cách dùng; chưa ghi lượng thì không đoán làm được bao nhiêu')
  ok(x.products.some((p) => p.helps.length > 0) && !x.wants.length, 'có hoạt chất cho vấn đề da thì không mời mua thêm', x.wants)
  const back = decodeRows(new URLSearchParams(x.products[0].query).get('f'))
  ok(back.length === x.products[0].rows.length && Math.abs(back.reduce((s, r) => s + r.pct, 0) - 100) < 0.01, 'liên kết sang Phòng pha chế mang đủ công thức')
}

if (process.argv.includes('-v')) for (const c of [['dehydration'], ['acne', 'dark_spots'], []]) { const x = ideas(FULL, { concerns: c, skin_type: c[0] === 'acne' ? 'oily' : 'dry' }); console.log(c, JSON.stringify(brief(x), null, 1), x.lacks, x.wants) }
console.log('Tủ thiếu đồ')
{
  const x = ideas(WATERY)
  ok(x.products.length > 0 && x.products.every((p) => ['nuoc', 'gel', 'serum'].includes(p.form)), 'không có dầu, nhũ hoá: chỉ ra dạng nước', brief(x))
  ok(x.lacks.some((l) => l.name === 'chất nhũ hoá' && l.forms.length >= 3), 'nói thiếu chất nhũ hoá để làm kem', x.lacks)
  const dry = ideas('jojoba squalane tocopherol glycerin')
  ok(dry.products.length === 1 && dry.products[0].form === 'dau' && dry.lacks.some((l) => l.fn === 'preservative'), 'không có bảo quản: chỉ ra dầu khan', [brief(dry), dry.lacks])
  const one = ideas('sunflower')
  ok(one.products.every((p) => p.form === 'dau'), 'chỉ có một loại dầu: không lỗi', brief(one))
  const none = ideas('')
  ok(!none.products.length && none.lacks.length > 0 && none.used === 0, 'tủ trống: không có sản phẩm, có danh sách thiếu')
  const w = ideas(WATERY, { concerns: ['uneven_texture'] })
  ok(w.wants.length === 1 && !!w.wants[0].name, 'vấn đề da chưa có hoạt chất trong tủ: gợi ý một chất để mua', w.wants)
}

console.log('Chất thay thế cùng việc')
{
  const x = ideas('glycerin hec glyceryl_stearate_citrate cetyl_alcohol almond phenoxyethanol ehg tocopherol')
  ok(x.products.some((p) => p.rows.some((r) => fn.get(r.id)?.includes('emulsifier'))), 'nhũ hoá, làm đặc, dầu khác loại quen dùng: vẫn ra kem', brief(x))
  const y = ideas('glycerin hpmc phenoxyethanol ehg')
  ok(y.products.length > 0, 'chất làm đặc ngoài danh sách quen dùng', brief(y))
}

console.log('Lượng còn lại')
{
  const x = ideas(WATERY, {}, { glycerin: 2 })
  ok(x.products.every((p) => p.maxG !== null && p.maxG >= 1 && p.maxG < 100 && p.short !== null && new URLSearchParams(p.query).get('g') === String(p.maxG)), 'glycerin còn 2 g: nói làm được mấy gam và mở mẻ đúng cỡ', x.products.map((p) => [p.maxG, p.short]))
  ok(!ids(ideas(WATERY, {}, { niacinamide: 0 })).includes('ing_niacinamide'), 'chất đã hết thì không dùng')
}

console.log('Mọi làn da, nhiều kiểu tủ')
{
  const wrong: string[] = []
  let n = 0, made = 0
  for (const pantry of [FULL, WATERY, 'glycerin hec glyceryl_stearate_citrate cetyl_alcohol almond phenoxyethanol ehg tocopherol salicylic_acid propanediol', 'coco_glucoside glycerin sodium_benzoate potassium_sorbate xanthan citric_acid jojoba polysorbate80'])
    for (const skin_type of ['dry', 'oily', 'sensitive'])
      for (const concerns of [[], ['acne', 'dark_spots'], ['aging', 'redness'], ['scalp_dandruff']]) {
        const k = n++
        const profile: ProfileInput = { ...SKIN, skin_type, concerns, sensitivity: ['low', 'medium', 'high'][k % 3], pregnant_or_nursing: k % 4 === 0, preferences: k % 5 === 0 ? ['vegan', 'no_nut_oils'] : [], allergies: k % 7 === 0 ? 'xanthan' : null }
        const own = new Set(['ing_aqua', ...pantry.split(' ').map((x) => `ing_${x}`)])
        for (const p of ideas(pantry, profile).products) {
          made++
          const bad = (what: string) => wrong.push(`${skin_type}/${concerns.join('+')}/${p.name}: ${what}`)
          const sum = p.rows.reduce((s, r) => s + r.pct, 0), q = new URLSearchParams(p.query)
          if (Math.abs(sum - 100) > 0.002 || p.rows.some((r) => !(r.pct > 0))) bad(`tổng ${sum}`)
          if (p.rows.some((r) => !own.has(r.id))) bad('có chất ngoài tủ')
          if (p.rows.some((r) => r.id === 'ing_aqua') && !p.rows.some((r) => fn.get(r.id)?.includes('preservative'))) bad('thiếu bảo quản')
          if (profile.allergies && p.rows.some((r) => r.id.includes('xanthan'))) bad('có chất dị ứng')
          const f = createFixer({ rows: p.rows, ph: q.has('ph') ? Number(q.get('ph')) : null, pt: q.get('pt') as 'leave_on', category: q.get('cat') ?? 'face_care', airborne: false, profile, data, rules })
          const heavy = [...f.warnings, ...f.tech].filter((w) => !w.advice && (w.severity === 'critical' || w.severity === 'serious'))
          if (heavy.length) bad(heavy.map((w) => w.key).join())
        }
      }
  ok(made > n && !wrong.length, `${n} hồ sơ và tủ, ${made} sản phẩm: chỉ dùng chất trong tủ, đủ 100%, đủ bảo quản, không còn lỗi nặng`, wrong.slice(0, 5))
}

console.log(failed ? `\n${failed} phép kiểm sai` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
