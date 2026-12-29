/** Kiểm thử 5 chất đưa lên đầu khi tìm theo chức năng: node scripts/check-top-picks.mts */
import { CONCERN } from '../lib/labels.ts'
import { fnOfQuery } from '../lib/function-search.ts'
import { ING_FUNCTION } from '../lib/ingredients.ts'
import { FN_CONCERN, SKIN_FNS, hourSeed, pickTop, pinTop } from '../lib/top-picks.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
const list = (...scores: number[]) => scores.map((score, i) => ({ id: `i${i}`, score }))
const scores = (l: { score: number }[]) => l.map((x) => x.score)

eq([scores(pickTop(list(60, 76, 50, 90, 70, 65, 68), 's').top), pickTop(list(60, 90), 's').pool], [[90, 76, 70, 68, 65], 0], 'ít chất trên 80: lấy điểm cao nhất')
eq(scores(pickTop(list(90, 81, 82, 83, 84, 80), 's').top), [90, 84, 83, 82, 81], 'đúng 5 chất trên 80 thì lấy cả 5')
eq(pickTop(list(50, 50, 40), 's').top, [], 'chỉ có điểm trung tính thì không đề cao chất nào')
const many = list(...Array.from({ length: 20 }, (_, i) => 78 + i))
const a = pickTop(many, 'x')
eq([a.top.length, a.pool, a.top.every((x) => x.score > 80), new Set(a.top.map((x) => x.id)).size], [5, 17, true, 5], 'nhiều chất trên 80: bốc 5 chất khác nhau trong số đó')
eq(pickTop(many, 'x'), a, 'cùng mầm thì giữ nguyên')
const seen = new Set(Array.from({ length: 200 }, (_, i) => pickTop(many, `fn:${i}`).top.map((x) => x.id)).flat())
eq(seen.size, 17, 'đổi mầm thì chất nào trên 80 cũng có lượt')
eq([hourSeed('a', 0) === hourSeed('a', 3599999), hourSeed('a', 0) === hourSeed('a', 3600000)], [true, false], 'mầm đổi mỗi giờ')
eq(pinTop([{ id: 'a' }, { id: 'b' }, { id: 'c' }], [{ id: 'c', score: 90 }, { id: 'zz', score: 85 }]).map((x) => x.id).join(''), 'cab', 'đưa lên đầu, không mất và không lặp dòng')
eq([...Object.values(FN_CONCERN), fnOfQuery('trị mụn')?.concern, fnOfQuery('chống lão hoá')?.concern].filter((c) => !c || !(c in CONCERN)), [], 'nhu cầu da đều có thật')
eq([...SKIN_FNS, ...Object.keys(FN_CONCERN)].filter((f) => !(f in ING_FUNCTION)), [], 'mã chức năng đều có thật')
eq([SKIN_FNS.has('uv_filter'), SKIN_FNS.has('preservative')], [false, false], 'không xếp màng lọc UV, chất bảo quản theo điểm hợp da')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
