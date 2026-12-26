/**
 * Kiểm tra bảng chất chống oxy hoá và chất chelat trong lib/antioxidants.ts:
 * mã và INCI phải khớp thư viện, liều phải hợp lệ, danh sách dầu mau ôi phải lấy đúng từ bảng dầu nền,
 * và các cảnh báo phải bắt đúng lỗi.
 */
import { readFileSync } from 'node:fs'
import {
  ANTIOXIDANTS, AO_BY_ID, CHELATORS, CHELATOR_BY_ID, FAST_OILS, NEEDS_CHELATOR, PROTECTS_VI,
  oxidationIssues, pickAntioxidants, pickChelators, suggestProtection,
} from '../lib/antioxidants.ts'
import { OILS } from '../lib/carrier-oils.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng khớp thư viện ---
ok(ANTIOXIDANTS.length >= 8, `cần ít nhất 8 chất chống oxy hoá, đang có ${ANTIOXIDANTS.length}`)
ok(CHELATORS.length >= 8, `cần ít nhất 8 chất chelat, đang có ${CHELATORS.length}`)
const seen = new Set<string>()
for (const a of ANTIOXIDANTS) {
  ok(!seen.has(a.id), `mã trùng: ${a.id}`)
  seen.add(a.id)
  const ing = byId.get(a.id)
  ok(!!ing, `không có ${a.id} trong thư viện`)
  if (ing) ok((ing.inci_name || '').toUpperCase() === a.inci.toUpperCase(), `INCI lệch: ${a.id} ghi "${a.inci}", thư viện ghi "${ing.inci_name}"`)
  ok(a.min > 0 && a.max >= a.min && a.max <= 5, `liều sai: ${a.id}`)
  ok(a.how.length > 30, `cách dùng quá ngắn: ${a.id}`)
  ok(AO_BY_ID[a.id] === a, `tra theo mã hỏng: ${a.id}`)
  if (a.protects === 'không') ok(/hiểu nhầm|không cắt được/.test(a.caution || ''), `chất không bảo vệ công thức phải nói rõ: ${a.id}`)
}
for (const c of CHELATORS) {
  ok(!seen.has(c.id), `mã trùng: ${c.id}`)
  seen.add(c.id)
  const ing = byId.get(c.id)
  ok(!!ing, `không có ${c.id} trong thư viện`)
  if (ing) ok((ing.inci_name || '').toUpperCase() === c.inci.toUpperCase(), `INCI lệch: ${c.id} ghi "${c.inci}", thư viện ghi "${ing.inci_name}"`)
  ok(c.min > 0 && c.max >= c.min && c.max <= 3, `liều sai: ${c.id}`)
  ok(c.phMin < c.phMax && c.phMin >= 3 && c.phMax <= 11, `khoảng pH sai: ${c.id}`)
  ok(c.how.length > 30, `cách dùng quá ngắn: ${c.id}`)
  ok(CHELATOR_BY_ID[c.id] === c, `tra theo mã hỏng: ${c.id}`)
}
for (const id of NEEDS_CHELATOR) ok(byId.has(id), `hoạt chất dễ đổi màu ${id} không có trong thư viện`)
ok(ANTIOXIDANTS.filter((a) => a.protects === 'dầu').length >= 4, 'cần ít nhất 4 chất giữ pha dầu')
ok(ANTIOXIDANTS.filter((a) => a.natural).length >= 4, 'cần ít nhất 4 chất thiên nhiên')
ok(CHELATORS.filter((c) => c.natural).length >= 3, 'cần ít nhất 3 chất chelat thiên nhiên')
ok(CHELATORS.filter((c) => c.boost).length >= 6, 'phần lớn chất chelat phải được đánh dấu làm chất bảo quản mạnh lên')
eq(PROTECTS_VI['không'], 'không bảo vệ công thức', 'nhãn nhóm bảo vệ sai')

// --- 2. Danh sách dầu mau ôi lấy đúng từ bảng dầu nền ---
ok(FAST_OILS.length >= 5, `bảng dầu nền phải cho ít nhất 5 dầu mau ôi, đang có ${FAST_OILS.length}`)
for (const id of FAST_OILS) {
  const oil = OILS.find((o) => o.id === id)
  ok(!!oil && oil.keep === 'mau ôi', `${id} không phải dầu mau ôi`)
  ok(byId.has(id), `${id} không có trong thư viện`)
}
ok(!FAST_OILS.includes('ing_jojoba'), 'jojoba là dầu bền, không được nằm trong danh sách mau ôi')

// --- 3. Cảnh báo ---
const noGuard = oxidationIssues([{ id: FAST_OILS[0], pct: 10 }, { id: 'ing_aqua', pct: 90 }])
ok(noGuard.some((i) => i.id === 'thieu-chong-oxy-hoa'), 'dầu mau ôi mà không có chất chống oxy hoá phải báo')
ok(noGuard.some((i) => /tocopherol/.test(i.fix)), 'cách sửa phải gọi tên tocopherol')
const guarded = oxidationIssues([{ id: FAST_OILS[0], pct: 10 }, { id: 'ing_tocopherol', pct: 0.2 }])
ok(!guarded.some((i) => i.id === 'thieu-chong-oxy-hoa'), 'có tocopherol rồi thì thôi')
const acetateOnly = oxidationIssues([{ id: FAST_OILS[0], pct: 10 }, { id: 'ing_tocopheryl_acetate', pct: 0.5 }], { oilPct: 10 })
ok(acetateOnly.some((i) => i.id === 'nham-acetat'), 'tocopheryl acetat không được tính là chất giữ dầu')
ok(acetateOnly.some((i) => i.id === 'thieu-chong-oxy-hoa'), 'và công thức vẫn bị coi là thiếu chất chống oxy hoá')

const vitC = oxidationIssues([{ id: 'ing_ascorbic_acid', pct: 10 }, { id: 'ing_aqua', pct: 90 }])
ok(vitC.some((i) => i.id === 'thieu-chelat'), 'vitamin C mà không có chất chelat phải báo')
ok(vitC.some((i) => /natri phytat|EDTA/.test(i.fix)), 'cách sửa phải gọi tên chất chelat')
const chelated = oxidationIssues([{ id: 'ing_ascorbic_acid', pct: 10 }, { id: 'ing_sodium_phytate', pct: 0.1 }])
ok(!chelated.some((i) => i.id === 'thieu-chelat'), 'có natri phytat rồi thì thôi')

const tooMuch = oxidationIssues([{ id: 'ing_tocopherol', pct: 3 }])
ok(tooMuch.some((i) => i.id === 'lieu-ing_tocopherol'), 'tocopherol 3% phải báo cao hơn khoảng thường dùng')
const tooMuchEdta = oxidationIssues([{ id: 'ing_disodium_edta', pct: 1 }])
ok(tooMuchEdta.some((i) => i.id === 'lieu-ing_disodium_edta'), 'EDTA 1% phải báo')
eq(oxidationIssues([{ id: 'ing_glycerin', pct: 5 }]).length, 0, 'công thức không có gì dễ oxy hoá thì không báo')

// --- 4. Chọn chất ---
eq(pickAntioxidants({ limit: 1 })[0].id, 'ing_tocopherol', 'tocopherol là lựa chọn mặc định')
eq(pickChelators({ limit: 1 })[0].id, 'ing_disodium_edta', 'EDTA là lựa chọn mặc định')
const natural = pickAntioxidants({ natural: true })
ok(natural.length >= 4 && natural.every((a) => a.natural && a.protects !== 'không'), 'lọc chất thiên nhiên sai')
ok(!pickAntioxidants().some((a) => a.protects === 'không'), 'tocopheryl acetat không được gợi ý làm chất chống oxy hoá')
ok(pickAntioxidants({ phase: 'dầu' }).every((a) => a.phase === 'dầu' || a.phase === 'cả hai'), 'lọc theo pha sai')
ok(pickAntioxidants({ protects: 'dầu' }).every((a) => a.protects === 'dầu'), 'lọc theo thứ được bảo vệ sai')
ok(pickChelators({ ph: 3.5 }).every((c) => c.phMin <= 3.5), 'lọc chất chelat theo pH sai')
ok(pickChelators({ natural: true }).every((c) => c.natural), 'lọc chất chelat thiên nhiên sai')
eq(pickChelators({ limit: 2 }).length, 2, 'giới hạn số chất trả về')

const s1 = suggestProtection({ oil: true, ph: 5.5 })
ok(/tocopherol/i.test(s1) && /%/.test(s1), `gợi ý cho công thức có dầu phải nêu tocopherol: ${s1}`)
const s2 = suggestProtection({ fragile: true, ph: 3.5, natural: true })
ok(/phytat|phytic|gluconat|gluconolacton/i.test(s2), `gợi ý thiên nhiên phải nêu chất chelat thiên nhiên: ${s2}`)
ok(/chưa cần/.test(suggestProtection({})), 'công thức không có gì dễ oxy hoá thì nói thẳng')

// --- 5. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = [], phase?: string) =>
  ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[], phase_hint: phase ?? null })
const run = (rows: { pct: number; id: string; name: string; fn?: string[]; phase?: string }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? [], r.phase) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph: 5.5, profile: {} as never, fit: null, scores: [],
  })

const oilNoGuard = run([
  { pct: 70, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 15, id: FAST_OILS[0], name: OILS.find((o) => o.id === FAST_OILS[0])!.name, fn: ['emollient'], phase: 'oil' },
  { pct: 5, id: 'ing_olivate_blend', name: 'Olivat', fn: ['emulsifier'], phase: 'oil' },
])
ok(oilNoGuard.some((x) => /chưa có chất chống oxy hoá/.test(x.title)), 'Phòng pha chế báo thiếu chất chống oxy hoá')

const serum = run([
  { pct: 85, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 15, id: 'ing_ascorbic_acid', name: 'Axit ascorbic', fn: ['active'] },
])
ok(serum.some((x) => /chưa có chất chelat/.test(x.title)), 'Phòng pha chế báo serum vitamin C thiếu chất chelat')

const done = run([
  { pct: 84.8, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 15, id: 'ing_ascorbic_acid', name: 'Axit ascorbic', fn: ['active'] },
  { pct: 0.2, id: 'ing_sodium_phytate', name: 'Natri phytat', fn: ['preservative_booster'] },
])
ok(!done.some((x) => /chưa có chất chelat/.test(x.title)), 'có chất chelat rồi thì không báo nữa')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK chống oxy hoá: ${ANTIOXIDANTS.length} chất chống oxy hoá và ${CHELATORS.length} chất chelat, cảnh báo ôi dầu và đổi màu chạy đúng`)
