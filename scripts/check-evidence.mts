/** Kiểm thử điểm bằng chứng và thẻ công dụng: node scripts/check-evidence.mts */
import { readFileSync } from 'node:fs'
import { BENEFITS, KIND, LEVELS, benefitOfQuery, claimsOf, levelOf, scoreClaim, scoresFor, tagsOf, type Benefit, type Effect } from '../lib/evidence.ts'
import { isChecked } from '../lib/evidence-checked.ts'
import { CLAIMS, STUDIES } from '../lib/evidence-data.ts'
import { FN_SOURCES, fnSources } from '../lib/fn-sources.ts'
import { ING_FUNCTION } from '../lib/ingredients.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}

// Dữ liệu
const ings = new Map((JSON.parse(readFileSync(new URL('../data/json/ingredients.json', import.meta.url), 'utf8')) as { id: string; typical_use_pct: { max?: number | null } | null }[]).map((i) => [i.id, i]))
const refs = CLAIMS.flatMap((c) => c.refs)
eq(CLAIMS.filter((c) => !ings.has(c.ing)).map((c) => c.ing), [], 'nguyên liệu nào cũng có trong thư viện')
eq(CLAIMS.filter((c) => ings.get(c.ing)?.typical_use_pct?.max === 0).map((c) => c.ing), [], 'không chấm điểm chất bị cấm')
eq(CLAIMS.filter((c) => !Object.hasOwn(BENEFITS, c.benefit) || !c.refs.length).map((c) => c.ing), [], 'công dụng hợp lệ và có nghiên cứu')
const pairs = CLAIMS.map((c) => `${c.ing} ${c.benefit}`)
eq(pairs.filter((p, i) => pairs.indexOf(p) !== i), [], 'mỗi chất chỉ có một mục cho một công dụng')
eq(CLAIMS.filter((c) => new Set(c.refs.map((r) => r.pmid)).size !== c.refs.length).map((c) => c.ing), [], 'không tính một nghiên cứu hai lần')
eq(refs.filter((r) => !STUDIES[r.pmid]).map((r) => r.pmid), [], 'nghiên cứu nào cũng có nguồn')
eq(Object.keys(STUDIES).filter((p) => !refs.some((r) => r.pmid === p)), [], 'không có nguồn thừa')
eq(Object.entries(STUDIES).filter(([p, s]) => !/^\d{5,8}$/.test(p) || !s.title || s.year < 1970 || s.year > new Date().getFullYear() || !KIND[s.kind] || (s.doi && !s.doi.startsWith('10.'))).map(([p]) => p), [], 'mã PubMed, năm, loại và DOI hợp lệ')
eq(refs.filter((r) => r.found.length < 15 || !r.found.endsWith('.') || /chữa khỏi|trị dứt|trị tận gốc|cam kết/i.test(r.found)).map((r) => r.found), [], 'kết quả viết đủ câu, không hứa chữa bệnh')
eq((Object.keys(BENEFITS) as Benefit[]).filter((b) => !scoresFor(b).size), [], 'thẻ nào cũng có nguyên liệu')

const scored = new Set(CLAIMS.map((c) => c.ing))
eq([...ings.keys()].filter((id) => scored.has(id) && isChecked(id)), [], 'chất có điểm không nằm trong danh sách chưa có nghiên cứu')
eq([...ings.values()].filter((i) => i.typical_use_pct?.max === 0 && isChecked(i.id)).map((i) => i.id), [], 'chất bị cấm không ghi là đã tra')
// Chất mới thêm sau này chỉ hiện "chưa đối chiếu", không làm hỏng kiểm thử
console.log(`  · chưa tra: ${[...ings.values()].filter((i) => !scored.has(i.id) && !isChecked(i.id) && i.typical_use_pct?.max !== 0).map((i) => i.id).join(', ')}`)

// Cách chấm: dùng nghiên cứu thật theo loại, chỉ đổi kết quả
const of = (kind: string, max = 99) => Object.keys(STUDIES).filter((p) => STUDIES[p].kind === kind && (STUDIES[p].n ?? 0) <= max)
const s = (...r: [string, Effect, boolean?][]) => scoreClaim({ refs: r.map(([pmid, effect, combo]) => ({ pmid, effect, combo, found: '' })) })
const [rct, rct2, rct3, rct4, rct5] = of('rct')
const [open] = of('open')
const [rev] = of('review')
eq([s([rct, 'yes']), s([open, 'yes']), s([rev, 'yes'])], [65, 35, 70], 'điểm gốc theo loại nghiên cứu')
eq(s([rct, 'yes', true]) < s([rct, 'yes']), true, 'thử chung nhiều chất thì điểm thấp hơn')
eq(s([rct, 'yes'], [rct2, 'yes']) > s([rct, 'yes']) && s([rct, 'yes'], [rct2, 'no']) < s([rct, 'yes']), true, 'thêm bài ủng hộ thì tăng, bài không thấy tác dụng thì giảm')
eq([s([rct, 'no']), s([open, 'yes'], [rct, 'no'], [rct2, 'no'], [rct3, 'no'])], [0, 0], 'không thấy tác dụng thì 0, không xuống âm')
eq(s([rev, 'mixed'], [rct, 'yes'], [rct2, 'yes'], [rct3, 'yes'], [rct4, 'yes'], [rct5, 'yes']) < 80, true, 'tổng quan còn nghi ngờ thì không lên mức mạnh')
eq(CLAIMS.map(scoreClaim).every((x) => Number.isInteger(x) && x >= 0 && x <= 95), true, 'điểm trong khoảng 0–95')
eq([95, 80, 79, 60, 35, 1, 0].map((x) => LEVELS.indexOf(levelOf(x))), [0, 0, 1, 1, 2, 3, 4], 'mức điểm')
eq([claimsOf('ing_khong_co'), tagsOf('ing_aqua')], [[], []], 'chất chưa đối chiếu thì không có điểm, không có thẻ')
eq(tagsOf('ing_olea_europaea_fruit_oil').some((t) => t.benefit === 'barrier'), false, 'nghiên cứu không ủng hộ thì không gắn thẻ')

// Tìm theo công dụng
eq(['Chống lão hoá', 'chống lão hóa', 'Chong lao hoa', 'giảm nếp nhăn', 'chất chống lão hoá'].map((q) => benefitOfQuery(q)), Array(5).fill('aging'), 'các cách gọi chống lão hoá')
eq(['trị mụn', 'mờ thâm', 'nám', 'kiềm dầu', 'trị gàu', 'rụng tóc', 'da khô', 'phục hồi da'].map((q) => benefitOfQuery(q)), ['acne', 'dark_spots', 'dark_spots', 'oil_control', 'dandruff', 'hair_loss', 'hydration', 'barrier'], 'công dụng khác')
eq(['Glycerin', 'retinol', 'rau má', 'dầu', 'da', ''].map((q) => benefitOfQuery(q, true)), Array(6).fill(null), 'tên chất không bị coi là công dụng')
eq([benefitOfQuery('chống lão'), benefitOfQuery('chống lão', true)], [null, 'aging'], 'gõ dở chỉ đoán khi được phép')

// Nguồn gợi ý theo chức năng
eq(Object.keys(FN_SOURCES).filter((f) => !Object.hasOwn(ING_FUNCTION, f)), [], 'chức năng nào cũng có thật')
const many = fnSources(Object.keys(FN_SOURCES))
eq([many.length, new Set(many.map((m) => m.url)).size, many.every((m) => /^https:\/\//.test(m.url))], [6, 6, true], 'tối đa 6 nguồn, không trùng')

console.log(`  ${Object.keys(STUDIES).length} nghiên cứu, ${CLAIMS.length} cặp chất và công dụng, ${new Set(CLAIMS.map((c) => c.ing)).size} nguyên liệu`)
if (failed) { console.error(`${failed} lỗi`); process.exit(1) }
