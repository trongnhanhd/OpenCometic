/**
 * Kiểm tra bảng chất làm đặc trong lib/thickeners.ts:
 * mã và INCI phải khớp thư viện, khoảng pH và liều phải hợp lệ,
 * và các hàm chọn chất làm đặc phải nói đúng chuyện muối với pH.
 */
import { readFileSync } from 'node:fs'
import {
  ELECTROLYTES, SALT_VI, THICKENERS, THICKENER_BY_ID, isElectrolyte, pickThickeners, suggestThickener, thickenerIssues,
} from '../lib/thickeners.ts'
import { buildWarnings } from '../lib/lab.ts'

let fail = 0
const ok = (cond: unknown, msg: string) => { if (!cond) { console.error('FAIL ' + msg); fail++ } }

type Ing = { id: string; inci_name: string | null; functions: string[] | null }
const lib: Ing[] = JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8'))
const byId = new Map(lib.map((i) => [i.id, i]))

// --- 1. Bảng đủ và khớp thư viện ---
ok(THICKENERS.length >= 25, `cần ít nhất 25 chất làm đặc, đang có ${THICKENERS.length}`)
const ids = new Set<string>()
for (const t of THICKENERS) {
  ok(!ids.has(t.id), `mã trùng: ${t.id}`)
  ids.add(t.id)
  const ing = byId.get(t.id)
  ok(!!ing, `không có ${t.id} trong thư viện nguyên liệu`)
  if (ing) ok((ing.inci_name || '').toUpperCase() === t.inci.toUpperCase(), `INCI lệch: ${t.id} ghi "${t.inci}", thư viện ghi "${ing.inci_name}"`)
  ok(t.min > 0 && t.max >= t.min && t.max <= 10, `liều dùng sai: ${t.id}`)
  ok(t.phMin < t.phMax && t.phMin >= 2 && t.phMax <= 12, `khoảng pH sai: ${t.id}`)
  ok(t.how.length > 30, `cách dùng quá ngắn: ${t.id}`)
  ok(t.feel.length > 10, `thiếu mô tả cảm giác: ${t.id}`)
  ok([0, 1, 2].includes(t.salt), `mức chịu muối sai: ${t.id}`)
  if (t.salt === 0) ok(!!t.caution, `chất hỏng vì muối phải có cảnh báo: ${t.id}`)
  if (t.neutralize) ok(/trung hoà/.test(t.how + (t.caution ?? '')), `chất cần trung hoà phải nói cách làm: ${t.id}`)
  if (t.heat) ok(/đun|nóng|°C/.test(t.how), `chất cần đun phải nói nhiệt độ: ${t.id}`)
}
ok(THICKENERS.filter((t) => t.phase === 'dầu').length >= 4, 'cần vài chất làm đặc cho pha dầu')
ok(THICKENERS.filter((t) => t.salt === 2).length >= 8, 'cần đủ chất chịu muối để thay thế')
ok(ELECTROLYTES.every((e) => byId.has(e.id)), 'chất mang điện giải nào cũng có trong thư viện')
ok(isElectrolyte('ing_sodium_benzoate') && !isElectrolyte('ing_glycerin'), 'nhận đúng chất mang điện giải')
ok(([0, 1, 2] as const).every((s) => SALT_VI[s].length > 5), 'mỗi mức chịu muối có chú thích')

// --- 2. Vài điều phải đúng về từng chất ---
ok(THICKENER_BY_ID['ing_carbomer'].salt === 0, 'carbomer hỏng khi gặp muối')
ok(THICKENER_BY_ID['ing_carbomer'].neutralize === true, 'carbomer phải trung hoà mới đặc')
ok(THICKENER_BY_ID['ing_xanthan'].salt === 2 && /kéo sợi/.test(THICKENER_BY_ID['ing_xanthan'].feel), 'xanthan chịu muối nhưng kéo sợi')
ok(THICKENER_BY_ID['ing_hec'].phMin <= 2.5 && THICKENER_BY_ID['ing_hec'].phMax >= 11, 'HEC sống trong khoảng pH rất rộng')
ok(THICKENER_BY_ID['ing_polyacrylate_crosspolymer6'].salt === 2, 'polyacrylate crosspolymer-6 là loại chịu điện giải')
ok(THICKENER_BY_ID['ing_sodium_magnesium_silicate'].salt === 0, 'Laponite hỏng khi gặp muối')

// --- 3. Chọn chất làm đặc ---
const salty = pickThickeners({ ph: 5, salty: true })
ok(salty.length > 0 && salty.every((p) => p.t.salt > 0), 'công thức có muối thì không gợi ý chất hỏng vì muối')
ok(salty[0].t.salt === 2, 'chất chịu muối tốt nhất được xếp trước')
ok(!pickThickeners({ ph: 5, salty: true }).some((p) => p.t.id === 'ing_carbomer'), 'công thức có muối thì bỏ carbomer')
ok(pickThickeners({ ph: 4 }).every((p) => p.t.phMin <= 4), 'pH 4 thì chỉ còn chất chịu được pH đó')
ok(!pickThickeners({ ph: 4 }).some((p) => p.t.id === 'ing_carbomer'), 'pH 4: carbomer bị loại vì gel chảy')
ok(pickThickeners({ clear: true }).every((p) => p.t.clear), 'cần gel trong thì chỉ còn chất cho gel trong')
ok(pickThickeners({ natural: true }).every((p) => p.t.kind !== 'polymer tổng hợp'), 'muốn tự nhiên thì bỏ polymer tổng hợp')
ok(pickThickeners({ phase: 'dầu' }).every((p) => p.t.phase === 'dầu'), 'lọc theo pha')
ok(pickThickeners().length === THICKENERS.length, 'không lọc thì trả về cả bảng')

// --- 4. Soi công thức đã có ---
const noIssue = thickenerIssues(['ing_xanthan'], { ph: 5, salts: ['ing_sodium_benzoate'] })
ok(noIssue.length === 0, 'xanthan với natri benzoat thì không có vấn đề gì')

const saltIssue = thickenerIssues(['ing_carbomer'], { ph: 6, salts: ['ing_sodium_benzoate'] })
ok(saltIssue.length === 1 && /loãng/.test(saltIssue[0].title), 'carbomer gặp natri benzoat phải bị cảnh báo')
ok(/Natri benzoat/.test(saltIssue[0].title), 'cảnh báo gọi tên chất gây loãng')
ok(/xanthan|sclerotium|crosspolymer-6/i.test(saltIssue[0].fix), 'cảnh báo gợi ý chất thay thế chịu muối')

const phIssue = thickenerIssues(['ing_carbomer'], { ph: 3.5 })
ok(phIssue.length === 1 && /pH/.test(phIssue[0].title), 'carbomer ở pH 3,5 phải bị cảnh báo')
ok(/5/.test(phIssue[0].why), 'cảnh báo nói rõ khoảng pH giữ được gel')

ok(thickenerIssues(['ing_glycerin'], { ph: 3 }).length === 0, 'chất không phải chất làm đặc thì bỏ qua')
ok(thickenerIssues(['ing_carbomer'], {}).length === 0, 'chưa đo pH và chưa có muối thì không cảnh báo')
ok(thickenerIssues(['ing_carbomer'], { ph: 6, salts: ['ing_glycerin'] }).length === 0, 'glycerin không phải điện giải nên không tính')

// --- 5. Câu gợi ý ---
ok(suggestThickener({ ph: 5, salty: true }).includes('%'), 'câu gợi ý có liều dùng')
ok(suggestThickener({ ph: 5, salty: true }).toLowerCase().includes('xanthan') || suggestThickener({ ph: 5, salty: true }).toLowerCase().includes('sclerotium'),
  'công thức có muối thì gợi ý gôm')
ok(!suggestThickener({ ph: 5, salty: true }).toLowerCase().includes('carbomer'), 'không gợi ý carbomer cho công thức có muối')

// --- 6. Cảnh báo chạy thật trong Phòng pha chế ---
const ing = (id: string, name: string, functions: string[] = []) => ({ id, name_vi: name, inci_name: name, functions, allergens: [] as string[] })
const run = (ph: number | null, rows: { pct: number; id: string; name: string; fn?: string[] }[]) =>
  buildWarnings({
    items: rows.map((r) => ({ pct: r.pct, ing: ing(r.id, r.name, r.fn ?? []) })) as never,
    data: { limits: [], ingredients: [] } as never, pt: 'leave_on' as never, ph, profile: {} as never, fit: null, scores: [],
  })

const gelSalt = run(5.5, [
  { pct: 85, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 0.5, id: 'ing_carbomer', name: 'Carbomer', fn: ['thickener'] },
  { pct: 0.5, id: 'ing_sodium_benzoate', name: 'Natri benzoat', fn: ['preservative'] },
])
ok(gelSalt.some((x) => /Carbomer sẽ loãng/.test(x.title)), 'Phòng pha chế cảnh báo carbomer gặp natri benzoat')
ok(gelSalt.some((x) => /xanthan|sclerotium/i.test(x.fix ?? '')), 'cảnh báo trong Phòng pha chế có gợi ý thay thế')

const gelPh = run(3.5, [
  { pct: 85, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 0.5, id: 'ing_carbomer', name: 'Carbomer', fn: ['thickener'] },
  { pct: 1, id: 'ing_phenoxyethanol', name: 'Phenoxyethanol', fn: ['preservative'] },
])
ok(gelPh.some((x) => /Carbomer không giữ được độ đặc/.test(x.title)), 'Phòng pha chế cảnh báo carbomer ở pH 3,5')

const gelOk = run(5.5, [
  { pct: 85, id: 'ing_water', name: 'Nước cất', fn: ['solvent'] },
  { pct: 0.4, id: 'ing_xanthan', name: 'Gôm xanthan', fn: ['thickener'] },
  { pct: 0.5, id: 'ing_sodium_benzoate', name: 'Natri benzoat', fn: ['preservative'] },
])
ok(!gelOk.some((x) => /loãng|độ đặc/.test(x.title)), 'gôm xanthan với muối thì không bị cảnh báo')

if (fail) { console.error(`\n${fail} kiểm tra hỏng`); process.exit(1) }
console.log(`OK chất làm đặc: ${THICKENERS.length} chất, mã khớp thư viện, cảnh báo pH và muối chạy đúng`)
