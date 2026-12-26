/**
 * Kiểm tra bảng hệ nhũ hoá trong lib/emulsifiers.ts:
 * mã phải khớp thư viện, liều và khoảng pH phải hợp lệ,
 * và các cảnh báo phải bắt đúng lỗi làm kem tách lớp.
 */
import { readFileSync } from 'node:fs'
import {
  CATION_IDS, EMULSIFIERS, EMUL_BY_ID, FATTY_IDS, KIND_NOTE, SALT_VI, WO_SALTS,
  emulsifierIssues, isFatty, pickEmulsifiers, solubiliserFor, suggestEmulsifier, type EmulSystem,
} from '../lib/emulsifiers.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng đủ và khớp thư viện ---
ok(EMULSIFIERS.length >= 20, `cần ít nhất 20 hệ nhũ hoá, đang có ${EMULSIFIERS.length}`)
const seen = new Set<string>()
for (const e of EMULSIFIERS) {
  ok(!seen.has(e.id), `mã hệ trùng: ${e.id}`)
  seen.add(e.id)
  ok(e.ids.length > 0, `hệ ${e.id} không có mã nguyên liệu nào`)
  for (const id of e.ids) ok(byId.has(id), `hệ ${e.id} trỏ tới ${id} không có trong thư viện`)
  const main = byId.get(e.ids[0])
  if (main) ok(e.inci.toUpperCase().includes((main.inci_name || '').toUpperCase()), `INCI của hệ ${e.id} không nhắc tới chất chính: "${e.inci}" với "${main.inci_name}"`)
  ok(e.min > 0 && e.max >= e.min && e.max <= 10, `liều sai: ${e.id}`)
  ok(e.phMin < e.phMax && e.phMin >= 3 && e.phMax <= 12, `khoảng pH sai: ${e.id}`)
  ok(e.oilMax > 0 && e.oilMax <= 70, `sức chứa dầu sai: ${e.id}`)
  ok(e.hot === null || (e.hot >= 60 && e.hot <= 85), `nhiệt độ pha sai: ${e.id}`)
  ok(e.how.length > 40, `cách pha quá ngắn: ${e.id}`)
  ok(e.feel.length > 10, `mô tả cảm giác quá ngắn: ${e.id}`)
  ok(EMUL_BY_ID[e.id] === e, `tra theo mã hỏng: ${e.id}`)
  if (e.fatty) ok(e.fatty[0] > 0 && e.fatty[1] >= e.fatty[0] && e.fatty[1] <= 6, `khoảng cồn béo sai: ${e.id}`)
  // hệ pha nóng phải nói nhiệt độ trong phần hướng dẫn
  if (e.hot !== null) ok(/°C/.test(e.how), `hệ pha nóng phải nói nhiệt độ: ${e.id}`)
  // hệ anion phải nhắc chuyện kỵ cation
  if (e.family === 'anion gốc axit béo') ok(/cation/.test(e.caution || ''), `hệ anion phải nhắc chuyện kỵ chất xả cation: ${e.id}`)
  // hệ kỵ muối phải có lưu ý
  if (e.salt === 0) ok(/điện giải|muối/.test(e.caution || ''), `hệ kỵ muối phải nói rõ: ${e.id}`)
}
ok(Object.keys(KIND_NOTE).length === 4, 'phải có bốn loại nhũ tương')
ok(SALT_VI[0] === 'kỵ muối' && SALT_VI[2] === 'chịu muối tốt', 'nhãn chịu muối sai')

// --- 2. Đủ mỗi loại ---
for (const k of ['dầu trong nước', 'nước trong dầu', 'hoà tan tinh dầu', 'xả tóc'] as const) {
  const n = EMULSIFIERS.filter((e) => e.kind === k).length
  ok(n >= 1, `loại ${k} chưa có hệ nào`)
}
ok(EMULSIFIERS.filter((e) => e.kind === 'dầu trong nước').length >= 12, 'cần ít nhất 12 hệ dầu trong nước')
ok(EMULSIFIERS.filter((e) => e.hot === null).length >= 4, 'cần ít nhất 4 hệ pha nguội')
ok(EMULSIFIERS.filter((e) => e.salt === 2).length >= 8, 'cần ít nhất 8 hệ chịu muối tốt')
ok(EMULSIFIERS.filter((e) => e.kind === 'nước trong dầu').every((e) => e.oilMax >= 50), 'hệ nước trong dầu phải kham được pha dầu lớn')

for (const id of FATTY_IDS) ok(byId.has(id), `cồn béo ${id} không có trong thư viện`)
for (const id of CATION_IDS) ok(byId.has(id), `chất xả cation ${id} không có trong thư viện`)
for (const id of WO_SALTS) ok(byId.has(id), `muối ${id} không có trong thư viện`)
ok(isFatty('ing_cetearyl_alcohol'), 'cetearyl alcohol phải được tính là cồn béo')
ok(!isFatty('ing_glycerin'), 'glycerin không phải cồn béo')

// Vài con số then chốt
const olivem = EMUL_BY_ID['olivem']
ok(olivem.fatty === null, 'hệ olivat đã có sẵn cồn béo trong nguyên liệu')
eq(EMUL_BY_ID['cetyl_phosphate'].salt, 0, 'kali cetyl phosphat kỵ điện giải')
eq(EMUL_BY_ID['pg4_laurate_nguoi'].hot, null, 'hệ polyglyceryl-4 laurat pha nguội được')
ok(EMUL_BY_ID['pg4_laurate_nguoi'].oilMax <= 15, 'hệ pha nguội chỉ giữ được pha dầu mỏng')
ok(EMUL_BY_ID['btms'].phMax <= 7, 'hệ xả tóc cần pH axit')
ok(/magie sulfat/.test(EMUL_BY_ID['pg2_dphs'].how), 'hệ nước trong dầu phải nhắc muối trong pha nước')

// --- 3. Cảnh báo ---
const noFatty = emulsifierIssues(['ing_glyceryl_stearate', 'ing_peg100_stearate', 'ing_aqua'], { ph: 5.5 })
ok(noFatty.some((i) => i.id === 'fatty-gms_peg100'), 'thiếu cồn béo phải báo')
ok(noFatty.some((i) => /cetearyl alcohol/.test(i.fix)), 'cách sửa phải gọi tên cồn béo')
const withFatty = emulsifierIssues(['ing_glyceryl_stearate', 'ing_peg100_stearate', 'ing_cetearyl_alcohol'], { ph: 5.5 })
ok(!withFatty.some((i) => i.id.startsWith('fatty-')), 'có cồn béo rồi thì thôi')
const selfFatty = emulsifierIssues(['ing_olivate_blend'], { ph: 5.5 })
ok(!selfFatty.some((i) => i.id.startsWith('fatty-')), 'hệ có sẵn cồn béo thì không đòi thêm')

const phBad = emulsifierIssues(['ing_potassium_cetyl_phosphate', 'ing_cetearyl_alcohol'], { ph: 4 })
ok(phBad.some((i) => i.id === 'ph-cetyl_phosphate'), 'kali cetyl phosphat ở pH 4 phải báo')
ok(phBad.some((i) => /Nâng pH/.test(i.fix)), 'pH thấp thì bảo nâng')
const phOk = emulsifierIssues(['ing_pg3_methylglucose_distearate', 'ing_cetearyl_alcohol'], { ph: 3.5 })
ok(!phOk.some((i) => i.id.startsWith('ph-')), 'hệ không ion chịu được pH 3,5')

const salty = emulsifierIssues(['ing_potassium_cetyl_phosphate', 'ing_cetearyl_alcohol'], { ph: 6.5, salts: ['ing_sodium_chloride'] })
ok(salty.some((i) => i.id === 'salt-cetyl_phosphate'), 'hệ kỵ muối gặp muối phải báo')
const saltFine = emulsifierIssues(['ing_montanov68_blend'], { ph: 6.5, salts: ['ing_sodium_chloride'] })
ok(!saltFine.some((i) => i.id.startsWith('salt-')), 'hệ chịu muối thì không báo')

const tooOily = emulsifierIssues(['ing_polyglyceryl_4_laurate'], { ph: 5.5, oilPct: 25 })
ok(tooOily.some((i) => i.id === 'oil-pg4_laurate_nguoi'), 'pha dầu 25% vượt sức hệ pha nguội')
ok(tooOily.some((i) => /nước trong dầu/.test(i.fix)), 'cách sửa nhắc chuyển sang hệ nặng hơn')
const oilFine = emulsifierIssues(['ing_olivate_blend'], { ph: 5.5, oilPct: 25 })
ok(!oilFine.some((i) => i.id.startsWith('oil-')), 'hệ olivat kham được 25% dầu')

const anionCation = emulsifierIssues(['ing_sodium_stearoyl_glutamate', 'ing_cetearyl_alcohol', 'ing_btms50_blend'], { ph: 5.5 })
ok(anionCation.some((i) => i.id === 'cation-stearoyl_glutamate'), 'hệ anion gặp chất xả cation phải báo')
eq(emulsifierIssues(['ing_glycerin'], { ph: 5.5 }).length, 0, 'công thức không có hệ nhũ hoá thì không báo gì')

// --- 4. Chọn hệ ---
const cold = pickEmulsifiers({ cold: true })
ok(cold.length >= 4 && cold.every((e) => e.hot === null), 'lọc hệ pha nguội sai')
const saltyPick = pickEmulsifiers({ salty: true, kind: 'dầu trong nước' })
ok(saltyPick.length >= 5 && saltyPick.every((e) => e.salt === 2), 'lọc hệ chịu muối sai')
ok(pickEmulsifiers({ ph: 4 }).every((e) => e.phMin <= 4), 'lọc theo pH sai')
ok(pickEmulsifiers({ oil: 40 }).every((e) => e.oilMax >= 40), 'lọc theo pha dầu sai')
ok(pickEmulsifiers({ oil: 40, kind: 'dầu trong nước' }).length === 0, 'không hệ dầu trong nước nào kham 40% dầu')
eq(pickEmulsifiers({ limit: 2 }).length, 2, 'giới hạn số hệ trả về')

const s1 = suggestEmulsifier({ kind: 'dầu trong nước', ph: 5.5, oil: 20 })
ok(/Thử/.test(s1) && /%/.test(s1), `gợi ý hệ phải nêu tên và liều: ${s1}`)
ok(/20%/.test(s1), 'gợi ý nhắc lại lượng pha dầu')
const s2 = suggestEmulsifier({ kind: 'dầu trong nước', ph: 2 })
ok(/Chưa có hệ nào/.test(s2), 'điều kiện vô lý thì nói thẳng')

const sol = solubiliserFor(0.3)
eq(sol.min, 0.9, 'tinh dầu 0,3% cần ít nhất 0,9% chất hoà tan')
eq(sol.max, 1.5, 'tinh dầu 0,3% cần nhiều nhất 1,5% chất hoà tan')

// --- 5. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = [], phase?: string) =>
  ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[], phase_hint: phase ?? null })
const run = (ph: number | null, rows: { pct: number; id: string; name: string; fn?: string[]; phase?: string }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? [], r.phase) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph, profile: {} as never, fit: null, scores: [],
  })

const thinCream = run(5.5, [
  { pct: 74, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 20, id: 'ing_cct', name: 'Caprylic/capric triglyceride', fn: ['emollient'], phase: 'oil' },
  { pct: 5, id: 'ing_glyceryl_stearate', name: 'Glyceryl stearat', fn: ['emulsifier'], phase: 'oil' },
  { pct: 1, id: 'ing_peg100_stearate', name: 'PEG-100 stearat', fn: ['emulsifier'], phase: 'oil' },
])
ok(thinCream.some((x) => /cần cồn béo đi kèm/.test(x.title)), 'Phòng pha chế báo kem thiếu cồn béo')

const saltyCream = run(6.5, [
  { pct: 70, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 20, id: 'ing_cct', name: 'Caprylic/capric triglyceride', fn: ['emollient'], phase: 'oil' },
  { pct: 3, id: 'ing_cetearyl_alcohol', name: 'Cetearyl alcohol', fn: ['co_emulsifier'], phase: 'oil' },
  { pct: 2, id: 'ing_potassium_cetyl_phosphate', name: 'Kali cetyl phosphat', fn: ['emulsifier'], phase: 'oil' },
  { pct: 0.5, id: 'ing_sodium_chloride', name: 'Muối ăn', fn: [] },
])
ok(saltyCream.some((x) => /kỵ muối và chất mang điện giải/.test(x.title)), 'Phòng pha chế báo hệ kỵ muối gặp muối')

const goodCream = run(5.5, [
  { pct: 70, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 20, id: 'ing_cct', name: 'Caprylic/capric triglyceride', fn: ['emollient'], phase: 'oil' },
  { pct: 5, id: 'ing_olivate_blend', name: 'Olivat', fn: ['emulsifier'], phase: 'oil' },
  { pct: 2, id: 'ing_cetearyl_alcohol', name: 'Cetearyl alcohol', fn: ['co_emulsifier'], phase: 'oil' },
])
ok(!goodCream.some((x) => /cồn béo|kỵ muối|vượt sức|không làm việc ở pH/.test(x.title)), `kem olivat đúng bài thì không bị chê: ${goodCream.map((x) => x.title).join(' | ')}`)

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK hệ nhũ hoá: ${EMULSIFIERS.length} hệ, mã khớp thư viện, cảnh báo cồn béo, pH, muối và pha dầu chạy đúng`)
