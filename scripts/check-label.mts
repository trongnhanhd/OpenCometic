/**
 * Kiểm thử giải mã nhãn và kiểm tra lời quảng cáo, chạy thẳng bằng Node (không cần cài thêm):
 *   node scripts/check-label.mts
 * 1. Giải mã nhãn của 8 công thức mẫu (data/json): ít nhất 90% tỷ lệ thật phải nằm trong khoảng ước lượng.
 * 2. Tách nhãn: giữ dấu phẩy trong 1,2-Hexanediol và trong ngoặc.
 * 3. Bộ máy kiểm tra lời quảng cáo; mọi mẫu trong migration biên dịch được bằng JavaScript.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { decodeLabel, pavaDesc, splitLabel, type DecodeInput } from '../lib/decode.ts'
import { analyzeFormula, parseFormula, type AnalyzeIngredient } from '../lib/analyze.ts'
import { cleanLabel } from '../lib/clean-label.ts'
import { labelFlags, pairRows, safetyScore } from '../lib/label-report.ts'
import { SAMPLES, findSample } from '../lib/label-sample.ts'
import { checkClaims, claimBlocks, type ClaimRule } from '../lib/claims.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (cond) console.log(`  ✓ ${msg}`)
  else {
    failed++
    console.log(`  ✗ ${msg}`)
  }
}

// ---------------------------------------------------------------------------
console.log('Giải mã 8 công thức mẫu')
type Ing = { id: string; inci_name: string; functions: string[]; typical_use_pct: { min: number; max: number } | null; is_one_percent_marker?: boolean }
type Rec = { slug: string; phases: { items: { ingredient_id: string; percentage: number }[] }[] }
const ings = new Map((JSON.parse(readFileSync('data/json/ingredients.json', 'utf8')) as Ing[]).map((i) => [i.id, i]))
const recipes = JSON.parse(readFileSync('data/json/recipes.json', 'utf8')) as Rec[]
let inside = 0
let total = 0
let absErr = 0
for (const r of recipes) {
  const items = r.phases.flatMap((p) => p.items).map((it) => ({ pct: Number(it.percentage), ing: ings.get(it.ingredient_id)! }))
  // thứ tự trên nhãn: giảm dần theo % (cùng % giữ thứ tự trong công thức)
  items.sort((a, b) => b.pct - a.pct)
  const input: DecodeInput[] = items.map(({ ing }) => ({
    name: ing.inci_name,
    min: ing.typical_use_pct?.min ?? null,
    max: ing.typical_use_pct?.max ?? null,
    solvent: ing.functions.includes('solvent') && !ing.typical_use_pct,
    phAdjuster: ing.functions.includes('ph_adjuster'),
    marker: ing.is_one_percent_marker,
  }))
  const res = decodeLabel(input)
  const sum = res.rows.reduce((a, b) => a + (b.est ?? 0), 0)
  ok(Math.abs(sum - 100) < 0.6, `${r.slug}: tổng ước lượng ${sum.toFixed(2)}%`)
  let monotone = true
  for (let i = 1; i < res.oneLine; i++) if ((res.rows[i].est ?? 0) > (res.rows[i - 1].est ?? 0) + 0.011) monotone = false
  ok(monotone, `${r.slug}: ước lượng giảm dần trước vạch 1%`)
  res.rows.forEach((row, i) => {
    total++
    const real = items[i].pct
    absErr += Math.abs(real - (row.est ?? 0))
    if (real >= row.lo - 0.01 && real <= row.hi + 0.01) inside++
    else console.log(`    ngoài khoảng: ${row.name} thật ${real}%, khoảng ${row.lo}–${row.hi}%`)
  })
}
const share = inside / total
ok(share >= 0.9, `${inside}/${total} tỷ lệ thật nằm trong khoảng (${(share * 100).toFixed(0)}%, cần ≥ 90%)`)
console.log(`  sai số trung bình của ước lượng điểm: ${(absErr / total).toFixed(2)} điểm %`)

ok(JSON.stringify(pavaDesc([5, 7, 3, 4, 1])) === JSON.stringify([6, 6, 3.5, 3.5, 1]), 'PAVA gộp các cặp vi phạm')

// Nhãn khan, không biết liều: vẫn ra tổng 100% và giảm dần
const anhydrous = decodeLabel([
  { name: 'Oil A', min: null, max: null }, { name: 'Wax', min: 2, max: 30 }, { name: 'Oil B', min: null, max: null }, { name: 'Tocopherol', min: 0.1, max: 1 },
])
ok(Math.abs(anhydrous.rows.reduce((a, b) => a + (b.est ?? 0), 0) - 100) < 0.6, 'nhãn khan có dòng chưa biết: tổng 100%')
ok(anhydrous.oneLine === 3 && anhydrous.basis === 'typical' && anhydrous.rows[3].hi <= 1, 'vạch 1% đặt trước Tocopherol')

// Chất đánh dấu được ưu tiên hơn liều thường dùng; chất màu ghi sau vạch thì không ước lượng
const marked = decodeLabel([
  { name: 'Aqua', min: null, max: null, solvent: true }, { name: 'Tocopherol', min: 0.1, max: 1 }, { name: 'Panthenol', min: 0.5, max: 5 },
  { name: 'Xanthan Gum', min: 0.1, max: 1.5, marker: true }, { name: 'CI 77891', min: 0.1, max: 25, colorant: true }, { name: 'Betaine', min: 0.5, max: 5 },
])
ok(marked.oneLine === 3 && marked.basis === 'marker' && marked.rows[3].hi <= 1, 'vạch 1% đặt ở chất đánh dấu')
ok(marked.rows[4].est === null && marked.rows[5].name === 'Betaine' && marked.rows[5].index === 5 && marked.rows[5].hi <= 1, 'bỏ qua chất màu, các dòng khác giữ đúng vị trí')
ok(Math.abs(marked.rows.reduce((a, b) => a + (b.est ?? 0), 0) - 100) < 0.6, 'tổng vẫn 100% khi bỏ qua chất màu')

// ---------------------------------------------------------------------------
console.log('Tách nhãn INCI')
{
  const parts = splitLabel('Aqua, Glycerin, 1,2-Hexanediol, Parfum (Fragrance, Linalool), Tocopherol.')
  const odd = decodeLabel([{ name: 'Aqua', solvent: true }, { name: 'Allantoin', min: 0.1, max: 0.5, marker: true }, { name: 'Glycerin', min: 2, max: 5 }])
  ok(odd.rows[2].hi <= 1 && odd.rows[2].est! <= 1 && odd.rows[2].conflict, 'chất thường dùng trên 1% mà ghi sau vạch thì vẫn không quá 1%')
  const last = parseFormula('Aqua, Glycerin, Polysorbate 20')
  ok(last.length === 3 && last[2].name === 'Polysorbate 20' && last.every((l) => l.pct === null), 'số ở cuối tên chất không bị đọc thành tỷ lệ')
  ok(parseFormula('Glycerin, 5')[0].pct === 5 && parseFormula('Glycerin 5')[0].pct === 5, 'vẫn đọc được tỷ lệ ghi sau tên')
  ok(parts.length === 5 && parts[2] === '1,2-Hexanediol' && parts[4] === 'Tocopherol', `tách đúng: ${parts.join(' | ')}`)
}

// ---------------------------------------------------------------------------
console.log('Kiểm tra lời quảng cáo')
const rule = (r: Partial<ClaimRule> & Pick<ClaimRule, 'id' | 'kind'>): ClaimRule => ({
  pattern: null, severity: 'warn', message_vi: r.id, fix_vi: null, needs_functions: [], needs_ingredient_ids: [], min_pct: null, ...r,
})
const rules: ClaimRule[] = [
  rule({ id: 'drug', kind: 'drug', pattern: '(điều trị|trị (mụn|nám))', severity: 'error' }),
  rule({ id: 'bright', kind: 'needs_active', pattern: '(làm sáng|sáng da)', needs_ingredient_ids: ['ing_niacinamide'] }),
  rule({ id: 'moist', kind: 'needs_active', pattern: '(dưỡng ẩm)', needs_functions: ['humectant'] }),
  rule({ id: 'nopres', kind: 'free_from', pattern: '(không (chứa )?chất bảo quản)', severity: 'error', needs_functions: ['preservative'] }),
  rule({ id: 'named', kind: 'named_ingredient', min_pct: 0.1 }),
]
const toner = [
  { name: 'Aqua', pct: 81, functions: ['solvent'] },
  { name: 'Niacinamide', pct: 4, functions: ['active'], ingredientId: 'ing_niacinamide', typicalMin: 2 },
  { name: 'Glycerin', pct: 3, functions: ['humectant'] },
  { name: 'Centella Asiatica Extract', aliases: ['Rau má'], pct: 0.05, functions: ['botanical_extract'], typicalMin: 0.5 },
  { name: 'Phenoxyethanol', pct: 0.9, functions: ['preservative'] },
]
let hits = checkClaims('Toner Trị Mụn, làm sáng da, dưỡng ẩm với chiết xuất rau má, không chất bảo quản', rules, toner)
const ids = (lv: string) => hits.filter((h) => h.level === lv).map((h) => h.ruleId).sort().join(',')
ok(ids('error') === 'drug,nopres', `lỗi: ${ids('error')}`)
ok(ids('warn') === 'named', `cảnh báo: ${ids('warn')} (rau má chỉ 0,05%)`)
ok(ids('ok') === 'bright,moist', `đạt: ${ids('ok')}`)
ok(claimBlocks(hits), 'lời chữa bệnh chặn in')
hits = checkClaims('Dưỡng ẩm, làm dịu', rules, toner.filter((t) => t.name !== 'Glycerin'))
ok(hits.length === 1 && hits[0].ruleId === 'moist' && hits[0].level === 'warn', 'thiếu chất hút ẩm thì cảnh báo')
ok(checkClaims('', rules, toner).length === 0, 'không có lời quảng cáo thì không có gì')

// Mọi mẫu trong migration biên dịch được bằng JavaScript
const mig = readdirSync('supabase/migrations').filter((f) => f.endsWith('_label_decode.sql'))[0]
const sql = readFileSync(`supabase/migrations/${mig}`, 'utf8')
const block = sql.slice(sql.indexOf('insert into public.claim_rules'), sql.indexOf('alter table public.recipes add column label_claim_vi'))
const patterns = [...block.matchAll(/^\s*'(\(.*\))',?\s*$/gm)].map((m) => m[1].replace(/''/g, "'"))
let compiled = 0
for (const p of patterns) {
  try {
    new RegExp(p, 'iu')
    compiled++
  } catch (e) {
    console.log(`    mẫu lỗi: ${p} (${(e as Error).message})`)
  }
}
ok(patterns.length >= 15 && compiled === patterns.length, `${compiled}/${patterns.length} mẫu trong migration biên dịch được`)

// ---------------------------------------------------------------------------
console.log('Làm sạch văn bản')
const cleaned: [string, string][] = [
  ['Thành phần: Aqua (Water), Glycerin*, Butylene\nGlycol, Niacinamide™,\nPanthenol, Polysorbate 20.\n*Từ nông nghiệp hữu cơ\nHDSD: thoa đều', 'Aqua (Water), Glycerin, Butylene Glycol, Niacinamide, Panthenol, Polysorbate 20'],
  ['• Aqua\n• Glycerin\n• 1,2-Hexanediol', 'Aqua, Glycerin, 1,2-Hexanediol'],
  ['1. Aqua\n2. Glycerin\n3. CI 77491', 'Aqua, Glycerin, CI 77491'],
  ['Ingredients: Mica, Talc. May contain (+/-): CI 77491, CI 77492', 'Mica, Talc, CI 77491, CI 77492'],
  ['Aqua 80%, Glycerin 5,5%, Niacinamide (4%)', 'Aqua ; 80\nGlycerin ; 5,5\nNiacinamide ; 4'],
  ['Aqua ; 80\nGlycerin ; 4', 'Aqua ; 80\nGlycerin ; 4'],
  ['Aqua; Glycerin; Panthenol', 'Aqua, Glycerin, Panthenol'],
  ['Aqua, Parfum (Linalool, Limonene), and Tocopherol', 'Aqua, Parfum (Linalool, Limonene), Tocopherol'],
  ['  \n ', ''],
]
for (const [from, to] of cleaned) {
  const got = cleanLabel(from)
  ok(got === to, `${JSON.stringify(from.slice(0, 40))} → ${JSON.stringify(got.slice(0, 90))}`)
  ok(cleanLabel(got) === got, '  làm sạch lần nữa không đổi gì')
}
ok(SAMPLES.every((s) => cleanLabel(s.text) === s.text && findSample(` ${s.text}.\n`) === s), 'nhãn mẫu đã sạch sẵn, nên gửi lại vẫn được nhận là nhãn mẫu')
ok(findSample(SAMPLES[0].text.replace('Niacinamide', 'Retinol')) === null && findSample('') === null, 'sửa một chất thì không còn là nhãn mẫu, tính lượt như thường')

// ---------------------------------------------------------------------------
console.log('Điểm an toàn và cảnh báo')
type Res = Parameters<typeof labelFlags>[0]
const lib = (inci_name: string, functions: string[], allergens: string[] = [], status = 'ok') => ({ ing: { id: inci_name, name_vi: inci_name, inci_name, functions, allergens }, limits: [{ status }] })
const res = (x: object) => ({ items: [], catalog: [], unknown: [], hazards: [], hasWater: true, ...x }) as unknown as Res
const score = (r: Res) => safetyScore(r, labelFlags(r, 'Việt Nam'))
const water = lib('Aqua', ['solvent'])
const pres = lib('Phenoxyethanol', ['preservative'])
ok(score(res({ items: [water, pres] })).score === 100, 'nhãn không có gì đáng lưu ý được 100')
ok(score(res({ items: [water, pres, lib('Limonene', ['fragrance'], ['limonene', 'fragrance'])] })).score === 96, 'một chất thơm ghi đích danh trừ 4, không trừ thêm vì hương liệu')
ok(score(res({ items: [water, pres, lib('Parfum', ['fragrance'], ['fragrance'])] })).score === 95, 'hương liệu trừ 5')
ok(score(res({ items: [water] })).score === 90, 'có nước mà không thấy chất bảo quản trừ 10')
const ban = { id: 'x', level: 'fail', title: 'Chất cấm', text: '', names: ['Hydroquinone'], basis: '' }
ok(score(res({ items: [water, pres], hazards: [ban] })).score! <= 30 && score(res({ items: [water, pres], hazards: [ban] })).verdict === 'Có chất bị cấm', 'có chất cấm thì điểm không quá 30')
const vague = { items: [water], unknown: [{ name: 'A' }, { name: 'B' }] }
ok(score(res(vague)).score === null, 'nhận ra dưới 60% tên thì không chấm')
ok(score(res({ ...vague, hazards: [ban] })).score !== null, 'nhưng có chất cấm thì vẫn báo')
ok(labelFlags(res({ items: [lib('X', []), lib('Y', [], ['soy'], 'exceeds')], hazards: [ban] }), 'Việt Nam').map((f) => f.kind).join() === 'banned,limit,group', 'cảnh báo đỏ xếp trước')

// ---------------------------------------------------------------------------
console.log('Ghép hai nhãn')
const side = (names: string) => names.split(' ').map((n) => ({ key: n, name: n, nameVi: null, pct: null, stated: false }))
const paired = pairRows(side('a b c d'), side('d x b y b'))
ok(paired.common.map((r) => `${r.key}${r.a!.pos}${r.b!.pos}`).join() === 'b23,d41', 'chất chung theo thứ tự nhãn A, chất ghi hai lần lấy vị trí đầu')
ok(paired.onlyA.map((r) => r.key).join('') === 'ac' && paired.onlyB.map((r) => r.key).join('') === 'xy', 'chất riêng của từng bên')

// ---------------------------------------------------------------------------
const mid = decodeLabel([{ name: 'Aqua', solvent: true }, { name: 'Carbomer', min: 0.1, max: 0.5, marker: true }, { name: 'Niacinamide', min: 5, max: 5 }, { name: 'Xanthan Gum', min: 0.1, max: 1, marker: true }], 2)
ok(mid.oneLine === 3, 'chất ghi rõ trên 1% nằm sau chất đánh dấu thì vạch lùi xuống sau nó')

// ---------------------------------------------------------------------------
console.log('Chất cấm trên nhãn')
{
  const ing = (id: string, inci_name: string, max: number): AnalyzeIngredient => ({ id, inci_name, name_vi: inci_name, name_en: null, is_blend: false, functions: [], phase_hint: null, typical_use_min: 0, typical_use_max: max, allergens: [] })
  const rule = (ref: string, substance: string) => ({ annex: 'II', ref, part: '', substance, product_types: null, max_text: null, max_pct: null, scope: 'prohibited', basis: null, other_text: null, warnings: null, labelling_allergen: false })
  const entry = (inci_key: string, inci_name: string, r: ReturnType<typeof rule>) => ({ inci_key, inci_name, cas: null, functions: [], eu_annex_refs: null, is_fragrance_allergen: false, popularity_rank: null, eu: [r] })
  const hazards = (text: string, jurisdiction = 'ASEAN') =>
    analyzeFormula({
      lines: parseFormula(text), guides: [], effects: [], coverage: [], limits: [], regions: [{ code: jurisdiction, limit_jurisdictions: [jurisdiction] }] as unknown as Parameters<typeof analyzeFormula>[0]['regions'], productType: 'leave_on', ph: null,
      ingredients: [ing('ing_aqua', 'Aqua', 100), ing('ing_cyclotetrasiloxane', 'Cyclotetrasiloxane', 0), ing('ing_hydroquinone', 'Hydroquinone', 0), ing('ing_zinc_pyrithione', 'Zinc Pyrithione', 0), ing('ing_fig', 'Ficus Carica Leaf Extract', 0)],
      catalog: [entry('zincpyrithione', 'ZINC PYRITHIONE', rule('1670', 'Pyrithione zinc'))] as unknown as Parameters<typeof analyzeFormula>[0]['catalog'],
    }).hazards.map((h) => `${h.id}:${h.level}`).join(' ')
  ok(hazards('Aqua, Clotrimazole') === 'antifungal_drug:fail', 'clotrimazole: thuốc trị nấm, bị cấm')
  ok(hazards('Aqua, Miconazole Nitrate, Bifonazol') === 'antifungal_drug:fail', 'nhận cả cách viết không có chữ e')
  ok(hazards('Aqua, Cyclotetrasiloxane') === 'library-ing_cyclotetrasiloxane:fail', 'D4: cấm ở cả ASEAN và EU')
  ok(hazards('Aqua, Zinc Pyrithione') === 'library-ing_zinc_pyrithione:warn', 'chỉ EU cấm mà đang xét Việt Nam: nhắc đối chiếu')
  ok(hazards('Aqua, Zinc Pyrithione', 'EU') === 'library-ing_zinc_pyrithione:fail', 'cùng chất đó khi xét EU: bị cấm')
  ok(hazards('Aqua, Ficus Carica Leaf Extract') === 'library-ing_fig:warn', 'chất chỉ cấm trong một số trường hợp: nhắc xem lại, không kết luận cấm')
  ok(hazards('Aqua, Hydroquinone') === 'hydroquinone_direct:fail', 'hydroquinon chỉ báo một lần')
  ok(hazards('Aqua') === '', 'không có chất cấm thì không báo')
}

if (failed) {
  console.log(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử đạt')
