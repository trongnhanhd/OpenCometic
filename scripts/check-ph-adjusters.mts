/**
 * Kiểm tra bảng chỉnh pH trong lib/ph-adjusters.ts: mã và INCI phải khớp thư viện,
 * khoảng đệm phải đúng pKa ± 1, giới hạn pháp lý phải được nhắc đúng chỗ,
 * danh sách gel hỏng khi gặp muối phải lấy từ bảng chất làm đặc,
 * và các cảnh báo phải bắt đúng lỗi, kể cả khi chạy thật trong Phòng pha chế.
 */
import { readFileSync } from 'node:fs'
import {
  ACIDS, ADJUSTERS, ADJ_BY_ID, BASES, BUFFERS, BUFFER_BY_ID, DRIFT_IDS, SALT_SENSITIVE, TARGET_PH,
  bufferFor, bufferRange, phIssues, pickAdjusters, suggestPh,
} from '../lib/ph-adjusters.ts'
import { THICKENERS } from '../lib/thickeners.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null; typical_use_pct: { min: number; max: number } | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng khớp thư viện ---
ok(ACIDS.length >= 7, `cần ít nhất 7 acid, đang có ${ACIDS.length}`)
ok(BASES.length >= 8, `cần ít nhất 8 kiềm, đang có ${BASES.length}`)
const seen = new Set<string>()
for (const a of ADJUSTERS) {
  ok(!seen.has(a.id), `mã trùng: ${a.id}`)
  seen.add(a.id)
  const ing = byId.get(a.id)
  ok(!!ing, `không có ${a.id} trong thư viện`)
  if (ing) {
    ok((ing.inci_name || '').toUpperCase() === a.inci.toUpperCase(), `INCI lệch: ${a.id} ghi "${a.inci}", thư viện ghi "${ing.inci_name}"`)
    ok((ing.functions || []).includes('ph_adjuster'), `${a.id} phải được thư viện xếp vào nhóm chỉnh pH`)
    const t = ing.typical_use_pct
    if (t) ok(a.min >= t.min && a.max <= t.max, `khoảng liều ${a.id} (${a.min}–${a.max}%) phải nằm trong khoảng thư viện ${t.min}–${t.max}%`)
  }
  ok(a.min > 0 && a.max >= a.min && a.max <= 5, `liều sai: ${a.id}`)
  ok(a.how.length > 30, `cách dùng quá ngắn: ${a.id}`)
  ok(ADJ_BY_ID[a.id] === a, `tra theo mã hỏng: ${a.id}`)
  // chất ăn da phải nói rõ trong phần thận trọng
  if (a.care === 'mạnh') ok(/ăn da/i.test(a.caution ?? ''), `chất ăn da phải nói rõ: ${a.id}`)
}
// giới hạn pháp lý phải được ghi đúng chỗ
for (const id of ['ing_sodium_hydroxide', 'ing_potassium_hydroxide', 'ing_triethanolamine'])
  ok(/Annex III/.test(ADJ_BY_ID[id].legal ?? ''), `${id} phải dẫn giới hạn Annex III`)
ok(/2,5%/.test(ADJ_BY_ID['ing_triethanolamine'].legal ?? ''), 'TEA phải ghi giới hạn 2,5%')
ok(/pH dưới 11/.test(ADJ_BY_ID['ing_sodium_hydroxide'].legal ?? ''), 'xút phải ghi mức pH dưới 11')
ok(ADJUSTERS.filter((a) => a.care === 'nhẹ').length >= 3, 'cần ít nhất 3 lựa chọn êm cho người tự làm')

// --- 2. Hệ đệm ---
ok(BUFFERS.length >= 7, `cần ít nhất 7 cặp đệm, đang có ${BUFFERS.length}`)
for (const b of BUFFERS) {
  ok(byId.has(b.acidId), `mã acid ${b.acidId} của cặp ${b.id} không có trong thư viện`)
  ok(byId.has(b.saltId), `mã muối ${b.saltId} của cặp ${b.id} không có trong thư viện`)
  ok(b.pKa > 2 && b.pKa < 11, `pKa sai: ${b.id}`)
  ok(b.min > 0 && b.max > b.min, `tổng liều sai: ${b.id}`)
  ok(b.note.length > 30, `ghi chú quá ngắn: ${b.id}`)
  ok(BUFFER_BY_ID[b.id] === b, `tra theo mã hỏng: ${b.id}`)
  const [lo, hi] = bufferRange(b)
  eq(Math.round((hi - lo) * 100) / 100, 2, `khoảng đệm của ${b.id} phải rộng đúng 2 đơn vị pH`)
}
// các cặp phải xếp theo pKa tăng dần
for (let i = 1; i < BUFFERS.length; i++) ok(BUFFERS[i].pKa >= BUFFERS[i - 1].pKa, `cặp đệm phải xếp theo pKa tăng dần, lỗi ở ${BUFFERS[i].id}`)
eq(BUFFER_BY_ID['citrat'].pKa, 4.76, 'pKa của cặp citrat')
eq(BUFFER_BY_ID['phosphat'].pKa, 7.2, 'pKa của cặp phosphat')
ok(bufferFor(4.5).some((b) => b.id === 'citrat'), 'pH 4,5 phải gợi ý cặp citrat')
ok(bufferFor(7).some((b) => b.id === 'phosphat'), 'pH 7 phải gợi ý cặp phosphat')
eq(bufferFor(4.5).some((b) => b.id === 'phosphat'), false, 'cặp phosphat không đệm được ở pH 4,5')
ok(bufferFor(5.5).length >= 1, 'pH 5,5 phải có ít nhất một cặp đệm')

// --- 3. Dữ liệu mượn từ bảng khác, không chép tay ---
ok(SALT_SENSITIVE.length >= 3, `bảng chất làm đặc phải cho ít nhất 3 gel hỏng khi gặp muối, đang có ${SALT_SENSITIVE.length}`)
for (const id of SALT_SENSITIVE) {
  const t = THICKENERS.find((x) => x.id === id)
  ok(!!t && t.salt === 0, `${id} không phải gel hỏng khi gặp muối`)
}
ok(!SALT_SENSITIVE.includes('ing_xanthan'), 'gôm xanthan chịu được muối, không được nằm trong danh sách')
for (const d of DRIFT_IDS) ok(byId.has(d.id), `nguyên liệu dễ trôi pH ${d.id} không có trong thư viện`)
ok(TARGET_PH.length >= 6, 'bảng pH mục tiêu cần ít nhất 6 dòng')
for (const t of TARGET_PH) ok(t.min < t.max && t.why.length > 20, `dòng pH mục tiêu sai: ${t.what}`)

// --- 4. Cảnh báo ---
const noBuffer = phIssues([{ id: 'ing_urea', pct: 5 }, { id: 'ing_aqua', pct: 95 }], { ph: 5 })
ok(noBuffer.some((i) => i.id === 'thieu-dem'), 'urê mà không có hệ đệm phải báo')
ok(noBuffer.some((i) => /lactat|citrat|succinat/.test(i.fix)), 'cách sửa phải gọi tên một cặp đệm')
eq(phIssues([{ id: 'ing_urea', pct: 5 }, { id: 'ing_sodium_lactate', pct: 1 }], { ph: 4.5 }).filter((i) => i.id === 'thieu-dem').length, 0, 'có cặp lactat rồi thì thôi')

const wrongPair = phIssues([{ id: 'ing_disodium_phosphate', pct: 0.5 }], { ph: 4 })
ok(wrongPair.some((i) => i.id === 'dem-lech-phosphat'), 'cặp phosphat ở pH 4 phải báo không làm việc')
ok(wrongPair.some((i) => /citrat|lactat|gluconat/.test(i.fix)), 'cách sửa phải chỉ cặp đệm đúng khoảng')
eq(phIssues([{ id: 'ing_disodium_phosphate', pct: 0.5 }], { ph: 7 }).filter((i) => i.id.startsWith('dem-lech')).length, 0, 'cặp phosphat ở pH 7 thì đúng chỗ')

const tooMuchTea = phIssues([{ id: 'ing_triethanolamine', pct: 3 }], { ph: 6 })
ok(tooMuchTea.some((i) => i.id === 'tea-qua-lieu'), 'TEA 3% bôi lưu phải báo vượt giới hạn')
ok(tooMuchTea.some((i) => /Annex III/.test(i.why)), 'lý do phải dẫn Annex III')
eq(phIssues([{ id: 'ing_triethanolamine', pct: 3 }], { ph: 6, use: 'rửa trôi' }).filter((i) => i.id === 'tea-qua-lieu').length, 0, 'giới hạn 2,5% chỉ áp cho sản phẩm bôi lưu')

const tooAlkaline = phIssues([{ id: 'ing_sodium_hydroxide', pct: 0.3 }], { ph: 11.5 })
ok(tooAlkaline.some((i) => i.id === 'kiem-qua-cao'), 'pH 11,5 với xút phải báo')
eq(phIssues([{ id: 'ing_sodium_hydroxide', pct: 0.3 }], { ph: 6 }).filter((i) => i.id === 'kiem-qua-cao').length, 0, 'xút ở pH 6 thì không sao')

ok(phIssues([{ id: 'ing_hydrochloric_acid', pct: 0.1 }], { ph: 4 }).some((i) => i.id === 'acid-manh'), 'acid clohydric phải bị nhắc')
eq(phIssues([{ id: 'ing_citric_acid', pct: 0.1 }], { ph: 4 }).filter((i) => i.id === 'acid-manh').length, 0, 'axit citric thì không phải nhắc')

const gelSalt = phIssues([{ id: 'ing_sodium_citrate', pct: 0.5 }, { id: SALT_SENSITIVE[0], pct: 0.4 }], { ph: 4.5 })
ok(gelSalt.some((i) => i.id === 'muoi-pha-gel'), 'muối đệm cùng gel kỵ muối phải báo')
eq(phIssues([{ id: 'ing_sodium_citrate', pct: 0.5 }, { id: 'ing_xanthan', pct: 0.4 }], { ph: 4.5 }).filter((i) => i.id === 'muoi-pha-gel').length, 0, 'gôm xanthan chịu được muối thì thôi')

ok(phIssues([{ id: 'ing_sodium_bicarbonate', pct: 1 }], { ph: 8.5 }).some((i) => i.id === 'soda-kiem'), 'baking soda ở pH 8,5 bôi lưu phải báo')
eq(phIssues([{ id: 'ing_glycerin', pct: 5 }], { ph: 5 }).length, 0, 'công thức không liên quan thì không báo')

// --- 5. Chọn chất và câu hướng dẫn ---
eq(pickAdjusters({ kind: 'acid', limit: 1 })[0].id, 'ing_citric_acid', 'axit citric là lựa chọn mặc định')
eq(pickAdjusters({ kind: 'kiềm', limit: 1 })[0].id, 'ing_sodium_hydroxide', 'xút là kiềm mặc định')
ok(pickAdjusters({ care: 'nhẹ' }).every((a) => a.care === 'nhẹ'), 'lọc theo mức cẩn thận sai')
ok(pickAdjusters({ kind: 'kiềm' }).every((a) => a.kind === 'kiềm'), 'lọc theo nhóm sai')
const down = suggestPh(7, 4.5)
ok(/axit citric/i.test(down) && /nhỏ từng giọt/.test(down), `hạ pH phải chỉ dùng axit citric nhỏ từng giọt: ${down}`)
ok(/citrat|lactat/.test(down), `hạ pH phải gợi ý thêm cặp đệm: ${down}`)
const up = suggestPh(4, 7)
ok(/xút|hydroxit|arginine/i.test(up), `nâng pH phải chỉ một kiềm: ${up}`)
ok(/không phải chỉnh/.test(suggestPh(5.5, 5.5)), 'pH đã đúng thì nói thẳng')

// --- 6. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = [], phase?: string) =>
  ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[], phase_hint: phase ?? null })
const run = (rows: { pct: number; id: string; name: string; fn?: string[]; phase?: string }[], ph: number) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? [], r.phase) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph, profile: {} as never, fit: null, scores: [],
  })

const ureaCream = run([
  { pct: 80, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 5, id: 'ing_urea', name: 'Urê', fn: ['humectant'] },
  { pct: 10, id: 'ing_squalane', name: 'Squalane', fn: ['emollient'], phase: 'oil' },
], 5)
ok(ureaCream.some((x) => /hệ đệm/.test(x.title)), 'Phòng pha chế báo kem urê thiếu hệ đệm')

const teaGel = run([
  { pct: 90, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 3, id: 'ing_triethanolamine', name: 'Triethanolamine', fn: ['ph_adjuster'] },
], 6)
ok(teaGel.some((x) => /2,5%/.test(x.title)), 'Phòng pha chế báo TEA vượt giới hạn')

const plain = run([
  { pct: 90, id: 'ing_aqua', name: 'Nước cất', fn: ['solvent'] },
  { pct: 4, id: 'ing_glycerin', name: 'Glycerin', fn: ['humectant'] },
], 5.5)
ok(!plain.some((x) => /đệm|pH 5,5 vượt/.test(x.title)), `công thức thường thì không báo gì về pH: ${plain.map((x) => x.title).join(' | ')}`)

if (fail) { console.error(`\n${fail} lỗi`); process.exit(1) }
console.log(`OK chỉnh pH: ${ACIDS.length} acid, ${BASES.length} kiềm, ${BUFFERS.length} cặp đệm, cảnh báo thiếu đệm và vượt giới hạn chạy đúng`)
