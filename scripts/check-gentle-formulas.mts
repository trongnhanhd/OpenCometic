/**
 * Kiểm thử Công thức dịu nhẹ (lib/gentle-formulas.ts): node scripts/check-gentle-formulas.mts
 * Tổng 100 %, liều trong thư viện, giới hạn Việt Nam và EU, có bảo quản, đúng lời hứa "không hương liệu, không chất từ lúa mì",
 * bản dịu nhẹ của Công thức Pro không lộ ra ngoài, và phần chữ không nhắc tới hồ sơ da của riêng ai.
 */
import { readFileSync } from 'node:fs'
import { checkLegal, indexLimits, productForm, type LegalArea, type LegalLimit } from '../lib/design.ts'
import { TEMPLATE_CATEGORIES, starterRows, templateBySlug } from '../lib/formula-templates.ts'
import { ALREADY_GENTLE, GENTLE_FORMULAS } from '../lib/gentle-formulas.ts'
import { filterGentleLibrary, gentleCategory, mergeSorted } from '../lib/gentle-library.ts'
import { GENTLE_LIST, OPEN_GENTLE, baseTemplate, filterGentle, gentleBySlug, gentleItems, gentleLabHref, gentleOf, gentleRows, gentleShape, isProGentle } from '../lib/gentle-list.ts'
import { CATEGORY } from '../lib/labels.ts'
import type { LabData } from '../lib/lab.ts'
import { parseFilters } from '../lib/library-filters.ts'
import { gentleHref, parseTemplateFilters } from '../lib/template-filters.ts'
import { isProTemplate } from '../lib/template-list.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => { if (!cond) { failed++; console.log(`  ✗ ${msg}`) } }
type Limit = { ingredient_id: string; jurisdiction: string; ref: string | null; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; conditions: string | null }
type Ing = { id: string; inci_name: string; name_vi: string; typical_use_pct: { min: number; max: number } | null; functions: string[]; name_en?: string; allergens?: string[]; is_vegan?: boolean }
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: Ing[]; regulatory_limits: Limit[] }
const ings = new Map(seed.ingredients.map((i) => [i.id, i]))
const sum = (rows: { pct: number }[]) => Math.round(rows.reduce((s, r) => s + r.pct, 0) * 10000) / 10000

// Mức riêng cho dưỡng thể, môi và dạng bay: như scripts/check-formula-templates.mts
const limits = indexLimits(seed.regulatory_limits.map((l) => ({
  id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: l.max_pct, factor: l.acid_factor, ref: l.ref,
  ...((['ing_salicylic_acid', 'ing_zinc_oxide', 'ing_titanium_dioxide'].includes(l.ingredient_id) || /hít/.test(l.conditions ?? '')) && { dry: true as const }),
})))
const areas: LegalArea[] = [
  { code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' },
  { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' },
]
const FORM: Record<string, string> = { 'duong-the': 'body_care', moi: 'lip_care', toc: 'hair_care' }
/** Dầu một chất: dùng thẳng một, hai giọt nên vượt liều tính cho kem */
const NEAT = new Set(['dau-squalane-mot-chat', 'dau-duong-astaxanthin'])
/** Trang hứa: không hương liệu, không chất từ lúa mì, lúa mạch, yến mạch; và chỉ dùng dạng êm của hoạt chất */
const SCENT = /parfum|fragrance|limonene|linalool|menthol\b|mentha|lavandula|rosa damascena|vanilla|witch|hamamelis/i
const GLUTEN = /wheat|triticum|hordeum|avena|oat\b/i
const HARSH = /^(retinol|retinal|retinyl|salicylic acid|glycolic acid|ascorbic acid|hydroquinone)/i

const slugs = new Set<string>()
for (const g of GENTLE_FORMULAS) {
  ok(!slugs.has(g.slug) && /^[a-z0-9-]+$/.test(g.slug), `${g.slug}: slug hợp lệ, không trùng`)
  slugs.add(g.slug)
  ok(g.category in TEMPLATE_CATEGORIES, `${g.slug}: loại sản phẩm có thật`)
  if ('template' in g.from) ok(!!templateBySlug(g.from.template), `${g.slug}: mẫu gốc ${g.from.template} có thật`)
  const items = gentleItems(g), rows = gentleRows(g)
  ok(new Set(items.map((x) => x[0])).size === items.length, `${g.slug}: không chất nào ghi hai lần`)
  ok(sum(items.map((x) => ({ pct: x[1] }))) === 100, `${g.slug}: bảng cân tổng 100 %`)
  ok(sum(rows) === 100, `${g.slug}: tỷ lệ mở trong phòng pha chế tổng 100 %`)
  ok(items.every((x) => Math.round(x[1] * g.batch) >= 3), `${g.slug}: chất nào cũng từ 0,03 g, cân 0,01 g cân được`)
  for (const r of rows) {
    const i = ings.get(r.id)
    ok(!!i, `${g.slug}: ${r.id} có trong thư viện`)
    if (!i || r.id === 'ing_aqua') continue
    const u = i.typical_use_pct
    if (u && !NEAT.has(g.slug)) ok(r.pct >= u.min - 1e-9 && r.pct <= u.max + 1e-9, `${g.slug}: ${r.id} ${r.pct} % trong liều ${u.min}–${u.max} %`)
    const who = `${i.inci_name} ${i.functions.join(' ')}`
    for (const [re, what] of [[SCENT, 'chất thơm'], [GLUTEN, 'chất có thể chứa gluten'], [HARSH, 'hoạt chất gắt']] as const) ok(!re.test(re === HARSH ? i.inci_name : who), `${g.slug}: ${i.inci_name} là ${what}`)
    for (const h of checkLegal({ id: r.id, functions: i.functions }, r.pct, g.productType, areas, limits, productForm(FORM[g.category] ?? 'face_care', g.productType, g.name)))
      ok(h.status !== 'exceeds' && h.status !== 'not_listed' && h.status !== 'condition', `${g.slug}: ${r.id} ${r.pct} % (${h.status}, ${h.area})`)
  }
  const wet = rows.some((r) => r.id === 'ing_aqua')
  ok(wet === !!g.ph, `${g.slug}: có nước thì có khoảng pH, không nước thì không`)
  if (wet) ok(rows.some((r) => ings.get(r.id)?.functions.includes('preservative')), `${g.slug}: có nước phải có chất bảo quản`)
  const text = [g.name, g.summary, g.change, g.use, g.caution ?? '', ...g.steps].join(' ')
  ok(!/của bạn|cho bạn|hồ sơ|dưới 18|công thức số|số \d+[ .,;)]|tập \d|video|bếp/i.test(text), `${g.slug}: phần chữ còn lời viết riêng cho một người`)
  ok(!/đặc trị|\btrị\b|chữa|khỏi hẳn/i.test(text), `${g.slug}: phần chữ nói như thuốc`)
  ok(g.steps.length >= 2 && g.summary.length <= 95, `${g.slug}: có các bước, tóm tắt một dòng (${g.summary.length})`)
  if (isProGentle(g)) ok(!/\d+(,\d+)?%/.test(g.summary), `${g.slug}: bản Pro không ghi tỷ lệ ở tóm tắt ai cũng thấy`)
  const lab = new URLSearchParams(gentleLabHref(g).split('?')[1])
  ok(lab.get('f')!.split(',').length === rows.length && !lab.get('f')!.includes('ing_'), `${g.slug}: liên kết phòng pha chế đủ chất`)
}
// Bản dịu nhẹ phải khác mẫu gốc; mẫu đã dịu sẵn thì nối thẳng, không chép lại
for (const g of GENTLE_FORMULAS) {
  const t = baseTemplate(g)
  if (t) ok(starterRows(t).some((r) => gentleRows(g).find((x) => x.id === r.id)?.pct !== r.pct), `${g.slug}: giống hệt mẫu ${t.slug}`)
}
for (const s of ALREADY_GENTLE) ok(!!templateBySlug(s) && !templateBySlug(s)!.notRecommended && !slugs.has(s), `${s}: mẫu dịu sẵn có thật`)

ok(OPEN_GENTLE.every((g) => { const t = baseTemplate(g); return !t || !isProTemplate(t) }), 'danh sách mở không lẫn bản dịu nhẹ của Công thức Pro')
ok(GENTLE_LIST.length === GENTLE_FORMULAS.length + ALREADY_GENTLE.length, 'danh sách đủ món')
ok(GENTLE_LIST.findIndex((x) => x.pro) === GENTLE_LIST.filter((x) => !x.pro).length, 'công thức mở đứng trước công thức Pro')
ok(gentleHref({ loai: 'toc', muc: 'de', xem: 'canh-bao' }) === '/mau-cong-thuc/ban-diu?loai=toc', 'địa chỉ chỉ giữ ô tìm và loại sản phẩm')
ok(filterGentle(parseTemplateFilters({ q: 'son duong' })).some((x) => x.slug === 'son-duong-khong-bo-ca-cao'), 'tìm không dấu vẫn ra')
ok(filterGentle(parseTemplateFilters({ loai: 'toc' })).every((x) => x.category === 'toc'), 'lọc theo loại')
ok(gentleOf('kem-duong-am').length === 1 && gentleBySlug('kem-duong-am-mong-nhe') !== null, 'trang mẫu dẫn được sang bản dịu nhẹ')
ok(gentleShape(gentleBySlug('phan-phu-mau-it-hut-kho')!) === 'tin' && gentleShape(gentleBySlug('serum-peptide-dong')!) === 'dropper', 'kiểu lọ')

// Trong thư viện ở trang chủ: tìm và lọc chung với công thức cũ
const lab: LabData = {
  traits: [{ code: 'humectant', name_vi: 'Hút ẩm', ref_pct: 5, rinse_off_full: false }], weights: { humectant: { dry: 20, oily: -30 } }, concernTraits: {}, limits: [],
  ingredients: seed.ingredients.map((i) => ({
    id: i.id, name_vi: i.name_vi, name_en: i.name_en ?? null, inci: i.inci_name, functions: i.functions, allergens: i.allergens ?? [], is_vegan: i.is_vegan !== false,
    phase_hint: null, typical_min: null, typical_max: null, traits: null, full_pct: null, comedogenic: 0,
  })),
}
const find = (p: Record<string, string>, data = lab) => filterGentleLibrary(parseFilters(p), data).map((x) => x.gentle)
const all = find({})
ok(all.length === OPEN_GENTLE.length, 'thư viện có đủ công thức dịu nhẹ mở, không có bản Pro')
ok(OPEN_GENTLE.every((g) => gentleCategory(g) in CATEGORY), 'bản dịu nhẹ nào cũng thuộc một nhóm của thư viện')
ok(find({ tag: 'fragrance_free' }).length === all.length, 'mọi bản dịu nhẹ đều không hương liệu')
ok(find({ tag: 'anhydrous' }).every((g) => !g.ph) && find({ tag: 'contains_water' }).every((g) => g.ph), 'lọc có nước, không nước')
ok(find({ tag: 'cold_process' }).some((g) => g.slug === 'gel-duong-am-khong-dau') && !find({ tag: 'cold_process' }).some((g) => g.slug === 'kem-mat-nhe'), 'lọc không cần đun')
ok(find({ q: 'ascorbyl' }).some((g) => g.slug === 'serum-vitamin-c-dang-diu') && find({ q: 'dau goi' }).length > 0, 'tìm theo tên chất và tìm không dấu')
ok(find({ q: 'serum', category: 'hair_care' }).every((g) => g.category === 'toc'), 'lọc theo nhóm')
ok(find({ kv: 'VN' }).length === 0, 'lọc khu vực pháp lý không hiện món chưa soát quy định')
ok(find({ da: 'dry' }).every((g) => !['toc', 'moi'].includes(g.category)) && find({ da: 'oily' }).length < find({ da: 'dry' }).length, 'lọc loại da theo điểm, bỏ tóc và môi')
ok(find({}, { ...lab, ingredients: [] }).length === all.length && find({ tag: 'vegan' }, { ...lab, ingredients: [] }).length === 0, 'thiếu dữ liệu nguyên liệu thì không đoán tính chất')
ok(mergeSorted([1, 4, 6], ['2', '5', '9'], (b, a) => Number(b) < a).join('') === '124569', 'trộn hai danh sách giữ thứ tự')

if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log(`Đạt: ${GENTLE_FORMULAS.length} công thức dịu nhẹ, ${OPEN_GENTLE.length} mở, ${GENTLE_FORMULAS.length - OPEN_GENTLE.length} Pro, ${ALREADY_GENTLE.length} mẫu dịu sẵn`)
