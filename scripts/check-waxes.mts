/**
 * Kiểm tra bảng sáp và bơ trong lib/waxes.ts: mã và INCI phải khớp thư viện, điểm nóng chảy và lực làm
 * cứng phải hợp lý, phép quy đổi sáp phải giữ nguyên độ cứng, và các cảnh báo phải bắt đúng lỗi,
 * kể cả khi chạy thật trong Phòng pha chế.
 */
import { readFileSync } from 'node:fs'
import {
  BUTTERS, BUTTER_BY_ID, FORMS, GRAIN_VI, SHORT_CHAIN_OILS, WAXES, WAX_BY_ID,
  formFor, hardestMelt, pickWaxes, suggestWax, waxIssues, waxPower, waxSwap,
} from '../lib/waxes.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }
const eq = (got: unknown, want: unknown, msg: string) => ok(got === want, `${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)

type Ing = { id: string; inci_name: string | null; functions: string[] | null; is_vegan: boolean | null; typical_use_pct: { min: number; max: number } | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng khớp thư viện ---
ok(WAXES.length >= 12, `cần ít nhất 12 sáp, đang có ${WAXES.length}`)
ok(BUTTERS.length >= 8, `cần ít nhất 8 bơ, đang có ${BUTTERS.length}`)
const seen = new Set<string>()
for (const w of [...WAXES, ...BUTTERS]) {
  ok(!seen.has(w.id), `mã trùng: ${w.id}`)
  seen.add(w.id)
  const ing = byId.get(w.id)
  ok(!!ing, `không có ${w.id} trong thư viện`)
  if (ing) {
    ok((ing.inci_name || '').toUpperCase() === w.inci.toUpperCase(), `INCI lệch: ${w.id} ghi "${w.inci}", thư viện ghi "${ing.inci_name}"`)
    const t = ing.typical_use_pct
    if (t) ok(w.min >= t.min && w.max <= t.max, `khoảng liều ${w.id} (${w.min}–${w.max}%) phải nằm trong khoảng thư viện ${t.min}–${t.max}%`)
    ok(ing.is_vegan === w.vegan, `cột thuần chay của ${w.id} lệch thư viện: bảng ghi ${w.vegan}, thư viện ghi ${ing.is_vegan}`)
  }
  ok(w.meltMin < w.meltMax && w.meltMin >= 28 && w.meltMax <= 100, `điểm nóng chảy sai: ${w.id}`)
  ok(w.min > 0 && w.max >= w.min, `liều sai: ${w.id}`)
  ok(w.how.length > 30, `cách dùng quá ngắn: ${w.id}`)
  ok(w.feel.length > 15, `mô tả cảm giác quá ngắn: ${w.id}`)
}
for (const w of WAXES) {
  ok(WAX_BY_ID[w.id] === w, `tra theo mã hỏng: ${w.id}`)
  ok(w.power > 0 && w.power <= 3, `lực làm cứng sai: ${w.id}`)
  // sáp không thuần chay phải nói rõ
  if (!w.vegan) ok(/thuần chay/.test(w.caution ?? ''), `sáp không thuần chay phải nói rõ: ${w.id}`)
  // sáp chảy dưới 60 °C phải cảnh báo chuyện phải đi kèm sáp cứng, trừ loại không dùng làm khung
  if (w.meltMax < 60 && w.power >= 0.5) ok(/sáp cứng/.test(w.caution ?? ''), `sáp mềm phải dặn phối thêm sáp cứng: ${w.id}`)
}
for (const b of BUTTERS) {
  ok(BUTTER_BY_ID[b.id] === b, `tra theo mã hỏng: ${b.id}`)
  if (b.grain === 2) ok(/kết hạt/.test(b.caution ?? ''), `bơ hay kết hạt phải nói rõ: ${b.id}`)
}
eq(GRAIN_VI[2], 'hay kết hạt', 'nhãn nguy cơ kết hạt sai')
for (const id of SHORT_CHAIN_OILS) ok(byId.has(id), `dầu mạch ngắn ${id} không có trong thư viện`)
ok(FORMS.length >= 4, 'cần ít nhất 4 dạng sản phẩm')
for (const f of FORMS) ok(f.max > f.min && f.note.length > 15, `dòng dạng sản phẩm sai: ${f.name}`)

// --- 2. Vài số liệu phải đúng tài liệu ---
eq(WAX_BY_ID['ing_beeswax'].power, 1, 'sáp ong là mốc 1')
eq(WAX_BY_ID['ing_candelilla_wax'].power, 2, 'sáp candelilla cứng gấp đôi sáp ong')
eq(WAX_BY_ID['ing_beeswax'].meltMax, 65, 'sáp ong chảy tới 65 °C')
eq(WAX_BY_ID['ing_carnauba_wax'].meltMin, 80, 'sáp carnauba chảy từ 80 °C')
eq(WAX_BY_ID['ing_japan_wax'].meltMin, 48, 'sáp quả sơn chảy từ 48 °C')
eq(BUTTER_BY_ID['ing_shea'].grain, 2, 'bơ shea hay kết hạt')
eq(BUTTER_BY_ID['ing_garcinia_indica_seed_butter'].meltMin, 38, 'bơ kokum cứng nhất nhóm bơ')
ok(BUTTERS.every((b) => b.meltMin >= BUTTERS[0].meltMin), 'bơ phải xếp từ mềm đến cứng')

// --- 3. Tính toán ---
eq(waxPower([{ id: 'ing_beeswax', pct: 20 }]), 20, 'sáp ong quy đổi bằng chính nó')
eq(waxPower([{ id: 'ing_candelilla_wax', pct: 10 }]), 20, '10% candelilla bằng 20% sáp ong')
eq(waxPower([{ id: 'ing_carnauba_wax', pct: 5 }, { id: 'ing_beeswax', pct: 5 }]), 20, 'cộng được nhiều loại sáp')
eq(waxPower([{ id: 'ing_shea', pct: 30 }]), 0, 'bơ không tính vào lực làm cứng')
eq(hardestMelt([{ id: 'ing_japan_wax', pct: 10 }, { id: 'ing_carnauba_wax', pct: 2 }]), 86, 'lấy điểm chảy cao nhất')
eq(hardestMelt([{ id: 'ing_shea', pct: 10 }]), null, 'không có sáp thì không có điểm chảy')
const swap = waxSwap('ing_beeswax', 'ing_candelilla_wax', 20)!
eq(swap.pct, 10, 'thay 20% sáp ong bằng 10% candelilla')
eq(swap.fill, 10, 'và bù 10% bằng dầu hoặc bơ')
ok(/bù 10% bằng dầu/.test(swap.line), `câu hướng dẫn quy đổi sai: ${swap.line}`)
const swapUp = waxSwap('ing_candelilla_wax', 'ing_beeswax', 10)!
eq(swapUp.pct, 20, 'đổi ngược lại thì cần gấp đôi')
ok(/bớt 10%/.test(swapUp.line), `câu hướng dẫn khi cần thêm sáp sai: ${swapUp.line}`)
eq(waxSwap('ing_shea', 'ing_beeswax', 10), null, 'bơ không nằm trong phép quy đổi sáp')
ok(formFor(22).includes(FORMS[0].name), 'lực 22% hợp với son thỏi')
ok(formFor(10).includes(FORMS[1].name), 'lực 10% hợp với balm hũ')

// --- 4. Cảnh báo ---
const tooHard = waxIssues([{ id: 'ing_candelilla_wax', pct: 20 }, { id: 'ing_shea', pct: 80 }])
ok(tooHard.some((i) => i.id === 'cung-qua'), '20% candelilla là quá cứng')
ok(tooHard.some((i) => /gấp đôi/.test(i.fix)), 'cách sửa phải nhắc hệ số quy đổi')
const tooSoft = waxIssues([{ id: 'ing_beeswax', pct: 2 }, { id: 'ing_shea', pct: 98 }])
ok(tooSoft.some((i) => i.id === 'mem-qua'), '2% sáp ong thì không đứng thành thỏi')
eq(waxIssues([{ id: 'ing_beeswax', pct: 20 }, { id: 'ing_shea', pct: 30 }]).filter((i) => i.id === 'cung-qua' || i.id === 'mem-qua').length, 0, '20% sáp ong là vừa')

const pocket = waxIssues([{ id: 'ing_japan_wax', pct: 25 }, { id: 'ing_shea', pct: 5 }])
ok(pocket.some((i) => i.id === 'chay-trong-tui'), 'sáp chảy dưới 60 °C phải báo chảy trong túi')
ok(pocket.some((i) => /carnauba|cám gạo/.test(i.fix)), 'cách sửa phải chỉ sáp chịu nhiệt')
eq(waxIssues([{ id: 'ing_beeswax', pct: 20 }, { id: 'ing_carnauba_wax', pct: 2 }]).filter((i) => i.id === 'chay-trong-tui').length, 0, 'có carnauba thì không lo')

const grain = waxIssues([{ id: 'ing_shea', pct: 40 }, { id: 'ing_coconut', pct: 30 }, { id: 'ing_beeswax', pct: 20 }])
ok(grain.some((i) => i.id === 'bo-ket-hat'), 'bơ shea 40% phải báo kết hạt')
ok(grain.some((i) => /dầu mạch ngắn/.test(i.why)), 'lý do phải nhắc dầu dừa làm tăng nguy cơ')
ok(grain.some((i) => /75 °C/.test(i.fix)), 'cách sửa phải nêu nhiệt độ đun tan')
eq(waxIssues([{ id: 'ing_shea', pct: 5 }, { id: 'ing_beeswax', pct: 20 }]).filter((i) => i.id === 'bo-ket-hat').length, 0, 'shea 5% thì không sao')

ok(waxIssues([{ id: 'ing_cocoa_butter', pct: 30 }, { id: 'ing_beeswax', pct: 15 }]).some((i) => i.id === 'ca-cao-gion'), 'bơ ca cao 30% phải báo giòn')
const wetBalm = waxIssues([{ id: 'ing_beeswax', pct: 20 }, { id: 'ing_shea', pct: 30 }, { id: 'ing_aloe', pct: 10 }], { waterPct: 10 })
ok(wetBalm.some((i) => i.id === 'nuoc-trong-khan'), 'balm có nước mà không có chất nhũ hoá phải báo')
eq(waxIssues([{ id: 'ing_beeswax', pct: 20 }, { id: 'ing_shea', pct: 30 }], { waterPct: 10, hasEmulsifier: true }).filter((i) => i.id === 'nuoc-trong-khan').length, 0, 'có chất nhũ hoá thì thôi')
ok(waxIssues([{ id: 'ing_carnauba_wax', pct: 2 }, { id: 'ing_beeswax', pct: 18 }]).some((i) => i.id === 'dun-du-nong'), 'sáp chảy trên 80 °C phải nhắc đun đủ nóng')
eq(waxIssues([{ id: 'ing_glycerin', pct: 5 }]).length, 0, 'công thức không có sáp hay bơ thì không báo')

// --- 5. Chọn sáp ---
eq(pickWaxes({ limit: 1 })[0].id, 'ing_beeswax', 'sáp ong là lựa chọn mặc định')
ok(pickWaxes({ vegan: true }).every((w) => w.vegan), 'lọc thuần chay sai')
eq(pickWaxes({ vegan: true, limit: 1 })[0].id, 'ing_candelilla_wax', 'candelilla là lựa chọn thuần chay đầu tiên')
ok(pickWaxes({ minMelt: 75 }).every((w) => w.meltMax >= 75), 'lọc theo nhiệt độ chảy sai')
const line = suggestWax(FORMS[0].name)
ok(/%/.test(line) && /sáp ong/i.test(line), `gợi ý cho son thỏi sai: ${line}`)
const veganLine = suggestWax(FORMS[0].name, true)
ok(/candelilla/i.test(veganLine), `gợi ý thuần chay phải nêu candelilla: ${veganLine}`)

// --- 6. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = [], phase?: string) =>
  ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[], phase_hint: phase ?? null })
const run = (rows: { pct: number; id: string; name: string; fn?: string[]; phase?: string }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? [], r.phase) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph: null, profile: {} as never, fit: null, scores: [],
  })

const stiffStick = run([
  { pct: 20, id: 'ing_candelilla_wax', name: 'Sáp candelilla', fn: ['wax'], phase: 'oil' },
  { pct: 50, id: 'ing_shea', name: 'Bơ hạt mỡ (shea)', fn: ['butter'], phase: 'oil' },
  { pct: 30, id: 'ing_cct', name: 'CCT', fn: ['emollient'], phase: 'oil' },
])
ok(stiffStick.some((x) => /quá cứng/.test(x.title)), 'Phòng pha chế báo son quá cứng')
ok(stiffStick.some((x) => /kết hạt/.test(x.title)), 'Phòng pha chế báo bơ shea sẽ kết hạt')

const softStick = run([
  { pct: 25, id: 'ing_japan_wax', name: 'Sáp quả sơn', fn: ['wax'], phase: 'oil' },
  { pct: 75, id: 'ing_cct', name: 'CCT', fn: ['emollient'], phase: 'oil' },
])
ok(softStick.some((x) => /nắng Việt Nam/.test(x.title)), 'Phòng pha chế báo sáp mềm chảy trong túi')

const goodBalm = run([
  { pct: 20, id: 'ing_beeswax', name: 'Sáp ong', fn: ['wax'], phase: 'oil' },
  { pct: 20, id: 'ing_garcinia_indica_seed_butter', name: 'Bơ kokum', fn: ['butter'], phase: 'oil' },
  { pct: 60, id: 'ing_cct', name: 'CCT', fn: ['emollient'], phase: 'oil' },
])
ok(!goodBalm.some((x) => /cứng|mềm|kết hạt|nắng/.test(x.title)), `balm cân đối thì không báo gì: ${goodBalm.map((x) => x.title).join(' | ')}`)

if (fail) { console.error(`\n${fail} lỗi`); process.exit(1) }
console.log(`OK sáp và bơ: ${WAXES.length} sáp, ${BUTTERS.length} bơ, quy đổi độ cứng và cảnh báo kết hạt chạy đúng`)
